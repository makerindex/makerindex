// 조사용 보안 5가지: 허락 없이는 요청하지 않기, 판단 기준, 찾은 값을 남기지 않기
import { describe, expect, it } from "vitest";
import { ADMIN_PATHS, type DeepItem, FILES, FILE_KINDS, type Hello, clientHello, findKeys, judgeAdmin, ownScripts, readContact, readServerHello, runDeepCheck } from "../src/db/deep-check";
import { deepItems } from "../src/views/v2/deep-say";

const U = "https://a.example.com/";
const serverHello = (v: number) => new Uint8Array([22, 3, 1, 0, 50, 2, 0, 0, 46, v >> 8, v & 255, 0]);
const ALERT = new Uint8Array([21, 3, 1, 0, 2, 2, 70]);
/** 서버가 받아들이는 방식. 물어본 방식은 첫 인사의 9~10번째 바이트 */
const server = (...ok: number[]): Hello => async (_h, b) => { const v = (b[9]! << 8) | b[10]!; return ok.includes(v) ? serverHello(v) : ALERT; };
const modern = server(0x0303);
const HOME = `<html><head><title>My app</title></head><body><h1>My app</h1><script src="/app.js"></script><script src="https://cdn.other.com/x.js"></script></body></html>`;

type Reply = { body?: string; status?: number; type?: string; location?: string; headers?: Record<string, string> };
function site(table: Record<string, Reply>, fallback: Reply = { status: 404 }) {
  const asked: string[] = [];
  const get = async (u: string) => {
    asked.push(u);
    const x = new URL(u);
    const r = table[x.host === "a.example.com" ? x.pathname : u] ?? fallback;
    const body = r.body === undefined ? null : new TextEncoder().encode(r.body);
    return new Response(body, { status: r.status ?? (r.location ? 302 : 200), headers: { "content-type": r.type ?? "text/html", ...(r.location ? { location: r.location } : {}), ...r.headers } });
  };
  return { get, asked };
}
const run = async (table: Record<string, Reply>, o: { fallback?: Reply; allowed?: boolean; hello?: Hello; adminPaths?: string[] } = {}) => {
  const s = site({ "/": { body: HOME }, "/app.js": { body: "console.log(1)", type: "text/javascript" }, ...table }, o.fallback);
  const items = await runDeepCheck(U, { get: s.get, hello: o.hello ?? modern, ua: "test", allowed: o.allowed ?? true, adminPaths: o.adminPaths, now: new Date("2026-12-17") });
  return { items, asked: s.asked, of: (k: string) => items.find((i) => i.key === k)! };
};

describe("허락", () => {
  it("소유자 확인과 동의가 없으면 숨은 주소를 하나도 열지 않는다", async () => {
    const r = await run({ "/.env": { body: "SECRET_KEY=abc" } }, { allowed: false });
    for (const k of ["files", "keys", "admin"]) expect(r.of(k)).toMatchObject({ state: "na", facts: { locked: true } });
    expect(r.asked.every((u) => u.endsWith("security.txt"))).toBe(true);
  });
  it("첫 화면이 다른 사이트로 넘어가면 그 사이트는 점검하지 않는다", async () => {
    const r = await run({ "/": { location: "https://other.example.net/" } });
    expect(r.of("files").facts).toEqual({ notOpened: true });
    expect(r.asked.some((u) => u.includes("other.example.net"))).toBe(false);
  });
  it("요청 수가 적다", async () => {
    const r = await run({});
    expect(r.asked.length).toBeLessThan(25);
  });
});

describe("보안 연락처 파일", () => {
  it("연락처와 기한을 본다", () => {
    const now = new Date("2026-12-17");
    expect(readContact("Contact: mailto:a@example.com\nExpires: 2027-06-01T00:00:00Z", now)).toEqual({ ok: true });
    expect(readContact("Contact: mailto:a@example.com\nExpires: 2025-06-01T00:00:00Z", now)).toEqual({ ok: false, expired: "2025-06-01" });
    expect(readContact("Policy: https://example.com", now)).toEqual({ ok: false, noContact: true });
  });
  it("없는 주소에 첫 화면을 보여 주는 사이트를 파일로 치지 않는다", async () => {
    expect((await run({}, { fallback: { body: HOME } })).of("contact").state).toBe("no");
    expect((await run({ "/.well-known/security.txt": { body: "Contact: https://a.example.com/help", type: "text/plain" } })).of("contact").state).toBe("ok");
    expect((await run({}, { fallback: { status: 503 } })).of("contact").state).toBe("na");
  });
});

describe("오래된 암호화 방식", () => {
  it("첫 인사의 길이가 모두 맞는다", () => {
    for (const v of ["1.0", "1.1", "1.2"] as const) {
      const b = clientHello("a.example.com", v);
      expect((b[3]! << 8) | b[4]!).toBe(b.length - 5);
      expect((b[6]! << 16) | (b[7]! << 8) | b[8]!).toBe(b.length - 9);
      expect(new TextDecoder("latin1").decode(b)).toContain("a.example.com");
    }
  });
  it("서버의 대답을 읽는다", () => {
    expect(readServerHello(serverHello(0x0301))).toBe("1.0");
    expect(readServerHello(serverHello(0x0303))).toBe("1.2");
    expect(readServerHello(ALERT)).toBe("refused");
    expect(readServerHello("reset")).toBe("refused");
    expect(readServerHello(null)).toBeNull();
    expect(readServerHello(new TextEncoder().encode("HTTP/1.1 400 Bad Request"))).toBeNull();
  });
  it("옛 방식을 받으면 고칠 것, 요즘 방식까지 거절하면 모름", async () => {
    expect((await run({}, { hello: modern })).of("tls").state).toBe("ok");
    expect((await run({}, { hello: server(0x0301, 0x0302, 0x0303) })).of("tls")).toMatchObject({ state: "no", facts: { old: ["1.0", "1.1"] } });
    expect((await run({}, { hello: server(0x0302, 0x0303) })).of("tls").facts).toEqual({ old: ["1.1"] });
    expect((await run({}, { hello: server() })).of("tls").state).toBe("na");
    expect((await run({}, { hello: async () => null })).of("tls").state).toBe("na");
  });
});

describe("숨겨야 할 파일", () => {
  it("7종이다", () => expect(FILE_KINDS).toHaveLength(7));
  it("내용의 모양이 맞을 때만 열린 것으로 본다", async () => {
    const r = await run({
      "/.env": { body: "# prod\nDATABASE_URL=postgres://u:hunter2@h/db\n", type: "text/plain" },
      "/.git/HEAD": { body: "ref: refs/heads/main\n", type: "text/plain" },
      "/backup.zip": { body: "PK\x03\x04rest", type: "application/zip", status: 206 },
      "/config.json": { body: '{"apiUrl":"https://api.example.com"}', type: "application/json" },
    });
    expect(r.of("files")).toMatchObject({ state: "no", facts: { found: [{ kind: "env", path: "/.env" }, { kind: "git", path: "/.git/HEAD" }, { kind: "zip", path: "/backup.zip" }] } });
    expect(JSON.stringify(r.items)).not.toContain("hunter2");
  });
  it("비밀 값이 든 설정 파일만 문제로 본다", () => {
    const is = FILES.find((f) => f.kind === "config")!.is;
    expect(is('{"db_password":"correct-horse"}')).toBe(true);
    expect(is('{"theme":"dark"}')).toBe(false);
    expect(is(HOME)).toBe(false);
  });
  it("모든 주소에 첫 화면을 보여 줘도 통과, 일부를 못 읽으면 확인 못 함", async () => {
    expect((await run({}, { fallback: { body: HOME } })).of("files").state).toBe("ok");
    expect((await run({ "/.env": { status: 503 } })).of("files")).toMatchObject({ state: "na", facts: { unread: 1 } });
    expect((await run({}, { fallback: { status: 429 } })).of("files").facts).toEqual({ blocked: true });
  });
});

// 시험용 값은 모두 지어낸 것이다. 저장소의 키 검사에 걸리지 않게 나눠 적는다
const j = (...x: string[]) => x.join("");
const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
const jwt = (role: string) => `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ iss: "supabase", role })}.${"s".repeat(43)}`;

describe("공개된 코드 속 키", () => {
  it("서버용 키만 찾는다", () => {
    expect(findKeys(`a="${j("sk_", "live_", "Ab1".repeat(8))}"`).kinds).toEqual(["stripe"]);
    expect(findKeys(`a="${j("sk-", "proj-", "Ab1_".repeat(8))}"`).kinds).toEqual(["openai"]);
    expect(findKeys(`a="${j("sk-ant-", "api03-", "Ab1_".repeat(8))}"`).kinds).toEqual(["anthropic"]);
    expect(findKeys(`a="${jwt("service_role")}"`).kinds).toEqual(["supabase"]);
    expect(findKeys(`a="${jwt("anon")}"`).kinds).toEqual([]);
    expect(findKeys(`a="${j("pk_", "live_", "Ab1".repeat(8))}"`).kinds).toEqual([]);
    expect(findKeys(j("AKIA", "IOSFODNN7EXAMPLE")).kinds).toEqual([]);
    expect(findKeys(`k="${j("AIza", "Sy", "a".repeat(33))}"`)).toEqual({ kinds: [], google: 1 });
  });
  it("암호화 도구의 머리말만 있으면 세지 않는다", () => {
    expect(findKeys('x="-----BEGIN PRIVATE KEY-----"+b').kinds).toEqual([]);
    expect(findKeys(j('x="-----BEGIN ', "PRIVATE KEY-----\\n", "MIIE".repeat(16), '"')).kinds).toEqual(["private"]);
  });
  it("이 사이트가 내보내는 스크립트만 연다", () => {
    const doc = `<script src="/a.js"></script><script src='https://static.a.example.com/b.js?v=1&amp;x=2'></script><script src="https://cdn.other.com/c.js"></script><link rel="modulepreload" href="/d.mjs"><link rel="stylesheet" href="/e.css"><link rel=preload href=/f.woff2><script>1</script>`;
    expect(ownScripts(doc, U)).toEqual(["https://a.example.com/a.js", "https://static.a.example.com/b.js?v=1&x=2", "https://a.example.com/d.mjs"]);
  });
  it("종류와 파일만 남기고 값은 남기지 않는다", async () => {
    const secret = j("sk_", "live_", "Zq7".repeat(8));
    const r = await run({ "/app.js": { body: `const k="${secret}"`, type: "text/javascript" } });
    expect(r.of("keys")).toMatchObject({ state: "no", facts: { found: [{ kind: "stripe", file: "/app.js" }] } });
    for (const lang of ["ko", "en"] as const) expect(JSON.stringify([r.items, deepItems(lang, U, r.items)])).not.toContain("Zq7Zq7");
    expect((await run({})).of("keys")).toMatchObject({ state: "ok", facts: { files: 2 } });
    expect((await run({ "/app.js": { status: 500 } })).of("keys")).toMatchObject({ state: "na", facts: { unread: 1 } });
  });
});

describe("관리자 페이지", () => {
  const page = (title: string, body = "") => ({ status: 200, location: null, type: "text/html", text: `<html><title>${title}</title><body>${body}</body></html>`, challenge: false });
  it("화면마다 판단한다", () => {
    expect(judgeAdmin({ ...page(""), status: 404 }, "/admin", [])).toBe("closed");
    expect(judgeAdmin({ ...page(""), status: 302, location: "/login" }, "/admin", [])).toBe("closed");
    expect(judgeAdmin(page("Admin", '<input type="password">'), "/admin", [])).toBe("login");
    expect(judgeAdmin(page("Sign in"), "/admin", [])).toBe("login");
    expect(judgeAdmin(page("Admin dashboard", "<h1>Users</h1>"), "/admin", [])).toBe("open");
    expect(judgeAdmin(page("관리자"), "/admin", [])).toBe("open");
    expect(judgeAdmin(page("phpMyAdmin", '<input type="password">'), "/phpmyadmin/", [])).toBe("dbtool");
    expect(judgeAdmin(page("Our company"), "/admin", [])).toBe("look");
    expect(judgeAdmin(null, "/admin", [])).toBe("unread");
  });
  it("브라우저에서 그리는 앱이면 모른다고 한다", async () => {
    const r = await run({}, { fallback: { body: HOME } });
    expect(r.of("admin").state).toBe("na");
    expect((r.of("admin") as DeepItem<"admin">).facts.pages!.every((p) => p.state === "app")).toBe(true);
  });
  it("막혀 있으면 통과, 열려 있으면 고칠 것, 고객이 알려 준 주소도 본다", async () => {
    expect((await run({})).of("admin")).toMatchObject({ state: "ok" });
    expect((await run({ "/admin": { location: "/login" } })).of("admin").state).toBe("ok");
    expect((await run({ "/admin": { location: "/admin/" }, "/admin/": { body: "<title>Admin</title><h1>Orders</h1>" } })).of("admin").state).toBe("no");
    const r = await run({ "/backoffice": { body: "<title>관리 화면</title>" } }, { adminPaths: ["/backoffice"] });
    expect((r.of("admin") as DeepItem<"admin">).facts.pages!.find((p) => p.path === "/backoffice")!.state).toBe("open");
    expect((r.of("admin") as DeepItem<"admin">).facts.pages).toHaveLength(ADMIN_PATHS.length + 1);
  });
});

describe("리포트의 글", () => {
  it("한국어와 영어로 빠짐없이 나오고, 고칠 것에는 할 일이 붙는다", async () => {
    const bad = await run({ "/.env": { body: "API_SECRET=1234", type: "text/plain" }, "/admin": { body: "<title>Admin</title>" }, "/app.js": { body: j("gh", "p_", "a1".repeat(18)) } }, { hello: server(0x0301, 0x0303) });
    for (const lang of ["ko", "en"] as const) {
      const said = deepItems(lang, U, bad.items);
      expect(said.map((s) => [s.key, s.state])).toEqual([["contact", "info"], ...said.slice(1).map((s) => [s.key, "no"])]);
      for (const s of said) {
        expect(s.saw + s.name).not.toMatch(/undefined|\[object/);
        // 보안 연락처 파일은 꼭 있어야 하는 것이 아니라 「참고」다(고칠 문장 없음)
        if (s.state === "info") expect(s.fix).toBeUndefined();
        else expect(s.fix?.ask.length).toBeGreaterThan(30);
        if (lang === "en") expect(JSON.stringify(s)).not.toMatch(/[가-힣]/);
      }
    }
    const locked = deepItems("ko", U, (await run({}, { allowed: false })).items);
    expect(locked.filter((s) => s.saw.includes("동의")).length).toBe(3);
  });
});
