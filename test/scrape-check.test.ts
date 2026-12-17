// 수집 로봇 점검: 무료 5가지의 판단 기준, 조사의 허락·한꺼번에 가져가기, 화면 글
import { describe, expect, it } from "vitest";
import { type ScrapeInput, baseDomain, checkScrape, hintedPaths, internalHosts, mapRef, plainEmails, runScrapeDeep } from "../src/db/scrape-check";
import type { FindCheckResult } from "../src/db/find-check";
import { scrapeDeepItems, scrapeItems } from "../src/views/v2/scrape-say";

type Reply = { body?: string; status?: number; type?: string; headers?: Record<string, string> };
function site(table: Record<string, Reply>, fallback: Reply = { status: 404 }) {
  const asked: string[] = [];
  const get = async (u: string, init?: RequestInit) => {
    asked.push(u);
    const x = new URL(u);
    const r = table[x.host === "a.example.com" ? x.pathname : u] ?? fallback;
    void init;
    const body = r.body === undefined ? null : new TextEncoder().encode(r.body);
    return new Response(body, { status: r.status ?? 200, headers: { "content-type": r.type ?? "text/html", ...r.headers } });
  };
  return { get, asked };
}
const robots = (rules: { allow: boolean; path: string }[], blocked: string[] = []): ScrapeInput["robots"] => ({ rules, allows: (agent) => !blocked.includes(agent) });
const U = "https://a.example.com/";

describe("robots.txt가 알려 주는 주소", () => {
  it("숨기려는 주소만 센다. 누구나 짐작하는 주소와 허용 줄은 세지 않는다", () => {
    const found = hintedPaths([
      { allow: false, path: "/admin" },
      { allow: false, path: "/wp-admin/" },
      { allow: false, path: "/backup/" },
      { allow: false, path: "/admin-old/" },
      { allow: true, path: "/staging/" },
      { allow: false, path: "/blog/" },
      { allow: false, path: "/files/*.sql$" },
      { allow: false, path: "/" },
    ]);
    expect(found).toEqual(["/backup/", "/admin-old/"]);
  });
  it("다섯 개까지만 적는다", () => {
    expect(hintedPaths(["/backup/", "/staging/", "/private/", "/internal/", "/hidden/", "/secret/"].map((path) => ({ allow: false, path })))).toHaveLength(5);
  });
});

describe("흔한 로봇 규칙은 숨길 주소로 보지 않는다", () => {
  it("쇼핑몰·블로그 프로그램이 기본으로 넣는 주소", () => {
    expect(hintedPaths(["/wp-content/uploads/wc-logs/", "/tmp/", "/cart", "/checkout", "/administrator/", "/test/", "/dev/"].map((path) => ({ allow: false, path })))).toEqual([]);
  });
});

describe("이메일", () => {
  it("글자로 적힌 주소만 세고, 스크립트 안·그림 이름·예시 주소는 뺀다", () => {
    const doc = `<p>문의: Hello@Duresem.kr, sales@duresem.kr</p><img src="logo@2x.png"><p>you@example.com</p><script>var a="lib@npm.io"</script>`;
    expect(plainEmails(doc)).toEqual(["hello@duresem.kr", "sales@duresem.kr"]);
  });
});

describe("개발용·내부 주소", () => {
  it("첫 화면의 localhost·사설 주소와 같은 회사의 시험 주소를 찾는다", () => {
    const html = `<a href="http://localhost:3000/x">x</a><img src="http://192.168.0.5/a.png"><a href="https://staging.duresem.kr/">s</a><a href="https://staging.other.com/">o</a>`;
    expect(internalHosts(html, [], "duresem.kr").sort()).toEqual(["192.168.0.5", "localhost", "staging.duresem.kr"]);
  });
  it("스크립트에서는 같은 회사의 시험 주소만 본다(라이브러리의 localhost는 흔함)", () => {
    expect(internalHosts("<p>hi</p>", ['fetch("http://localhost:8080/");const a="https://dev-api.duresem.co.kr/v1"'], "www.duresem.co.kr")).toEqual(["dev-api.duresem.co.kr"]);
  });
  it("회사 도메인 뒷부분", () => {
    expect(baseDomain("a.b.duresem.co.kr")).toBe("duresem.co.kr");
    expect(baseDomain("app.duresem.com")).toBe("duresem.com");
  });
});

describe("원본 코드 지도", () => {
  it("끝의 주석과 헤더를 읽고, 통째로 든 지도는 inline", () => {
    expect(mapRef("x()\n//# sourceMappingURL=app.js.map")).toBe("app.js.map");
    expect(mapRef("x()\n//# sourceMappingURL=data:application/json;base64,eyJ9")).toBe("inline");
    expect(mapRef("x()", new Headers({ SourceMap: "/m/app.map" }))).toBe("/m/app.map");
    expect(mapRef("x()")).toBeNull();
  });
});

describe("무료 5가지", () => {
  const HOME = `<html><body><h1>두레셈</h1><script src="/app.js"></script><script src="https://cdn.other.com/x.js"></script></body></html>`;
  it("지도가 실제로 열리면 고칠 것, 외부 스크립트는 열지 않는다", async () => {
    const s = site({ "/app.js": { body: "x()\n//# sourceMappingURL=app.js.map", type: "text/javascript" }, "/app.js.map": { body: '{"version":3,"sources":["a.ts"],"mappings":"AAAA"}', type: "application/json" } });
    const items = await checkScrape({ get: s.get, ua: "test", page: { url: U, doc: HOME }, robots: robots([{ allow: false, path: "/backup/" }], ["AhrefsBot", "SemrushBot"]), platform: false });
    const of = (k: string) => items.find((i) => i.key === k)!;
    expect(of("sourcemap")).toMatchObject({ state: "no", facts: { maps: ["/app.js.map"] } });
    expect(of("paths")).toMatchObject({ state: "no", facts: { found: ["/backup/"] } });
    expect(of("seobots").state).toBe("ok");
    expect(of("email").state).toBe("ok");
    expect(of("internal").state).toBe("ok");
    expect(s.asked.some((u) => u.includes("cdn.other.com"))).toBe(false);
  });
  it("지도 주소가 있어도 지도가 아니면(404, 다른 글) 통과", async () => {
    const s = site({ "/app.js": { body: "x()\n//# sourceMappingURL=app.js.map", type: "text/javascript" }, "/app.js.map": { body: "<html>not found</html>" } });
    const items = await checkScrape({ get: s.get, ua: "test", page: { url: U, doc: HOME }, robots: robots([]), platform: false });
    expect(items.find((i) => i.key === "sourcemap")!.state).toBe("ok");
    expect(items.find((i) => i.key === "seobots")!.state).toBe("no");
  });
  it("robots.txt가 없으면 숨길 주소는 통과, 분석 도구 로봇은 고칠 것", async () => {
    const items = await checkScrape({ get: site({}).get, ua: "test", page: null, robots: "missing", platform: false });
    expect(items.map((i) => [i.key, i.state])).toEqual([["paths", "ok"], ["sourcemap", "na"], ["email", "na"], ["internal", "na"], ["seobots", "no"]]);
  });
  it("다른 회사가 운영하는 곳(플랫폼)은 보지 않는다", async () => {
    const s = site({});
    const items = await checkScrape({ get: s.get, ua: "test", page: { url: U, doc: HOME }, robots: robots([]), platform: true });
    expect(items.every((i) => i.state === "na")).toBe(true);
    expect(s.asked).toEqual([]);
  });
});

describe("조사: 소유자 확인과 동의 뒤에만", () => {
  const map = (n: number, extra: string[] = []) => `<urlset>${[...Array.from({ length: n }, (_, i) => `https://a.example.com/p${i}`), ...extra].map((u) => `<loc>${u}</loc>`).join("")}</urlset>`;
  it("허락이 없으면 아무것도 요청하지 않는다", async () => {
    const s = site({});
    const items = await runScrapeDeep(U, { get: s.get, ua: "test", allowed: false });
    expect(items.every((i) => i.state === "na" && (i.facts as { locked?: boolean }).locked)).toBe(true);
    expect(s.asked).toEqual([]);
  });
  it("30페이지까지만 다섯 개씩 가져가고, 늦추지 않으면 참고로 알린다", async () => {
    let t = 0;
    const table: Record<string, Reply> = { "/sitemap.xml": { body: map(140, ["https://a.example.com/%EC%9A%94%EA%B8%88", "https://other.com/x"]) } };
    const s = site(table, { body: "<p>page</p>" });
    const items = await runScrapeDeep(U, { get: s.get, ua: "test", allowed: true, now: () => (t += 1_000) });
    const copy = items.find((i) => i.key === "copy")!, gather = items.find((i) => i.key === "gather")!;
    expect(copy).toMatchObject({ state: "info", facts: { pages: 141, tried: 30, got: 30, slowed: 0 } });
    expect(s.asked.filter((u) => /\/p\d+$/.test(u))).toHaveLength(30);
    expect(s.asked.some((u) => u.includes("other.com"))).toBe(false);
    expect(gather).toMatchObject({ state: "info", facts: { kinds: ["pricing"] } });
  });
  it("429나 사람 확인 화면이 오면 늦춘 것으로 센다", async () => {
    const s = site({ "/sitemap.xml": { body: map(10) }, "/p1": { status: 429 }, "/p2": { status: 403, headers: { "cf-mitigated": "challenge" } } }, { body: "<p>ok</p>" });
    const items = await runScrapeDeep(U, { get: s.get, ua: "test", allowed: true });
    expect(items.find((i) => i.key === "copy")).toMatchObject({ state: "ok", facts: { slowed: 2, got: 8 } });
  });
  it("사이트맵이 없으면 확인하지 못함", async () => {
    const items = await runScrapeDeep(U, { get: site({}).get, ua: "test", allowed: true });
    expect(items.every((i) => i.state === "na")).toBe(true);
  });
});

describe("화면 글", () => {
  const r = { url: U, items: [], security: [], contact: false, scrape: [
    { key: "paths", state: "no", facts: { found: ["/backup/"] } },
    { key: "sourcemap", state: "ok", facts: { maps: [], inline: 0, scripts: 1, unread: 0 } },
    { key: "email", state: "no", facts: { count: 2, first: "hello@duresem.kr" } },
    { key: "internal", state: "ok", facts: { hosts: [], scripts: 1 } },
    { key: "seobots", state: "no", facts: { blocked: [], open: ["AhrefsBot", "SemrushBot"] } },
  ] } as unknown as FindCheckResult;
  it("고칠 것은 숨길 주소뿐이고, 나머지는 얻는 것과 잃는 것을 적은 참고다", () => {
    for (const lang of ["ko", "en"] as const) {
      const xs = scrapeItems(lang, r);
      expect(xs).toHaveLength(5);
      expect(xs.filter((i) => i.fix).map((i) => i.key)).toEqual(["paths"]);
      expect(Object.fromEntries(xs.map((i) => [i.key, i.state]))).toEqual({ paths: "no", sourcemap: "ok", email: "info", internal: "ok", seobots: "info" });
      for (const i of xs) expect(i.area).toBe("scrape");
    }
    const of = (key: string) => scrapeItems("ko", r).find((i) => i.key === key)!;
    expect(of("email").note!.short).toBe("그대로 두어도 괜찮아요");
    expect(of("seobots").note!.short).toBe("그대로 두어도 괜찮아요");
    // 줄부터 지우면 열린 페이지가 검색에 나올 수 있다: 확인 → 로그인이나 noindex → 줄 빼기
    expect(of("paths").fix!.ask).toContain("먼저 확인해 줘");
    expect(of("paths").fix!.ask).toContain("내 확인을 받아 줘");
  });
  it("동의 뒤에 본 것: 숨은 파일과 키는 보안 점검 결과를 함께 보인다", () => {
    const xs = scrapeDeepItems("ko", U, [{ key: "copy", state: "info", facts: { pages: 140, tried: 30, got: 30, slowed: 0, ms: 3000, minutes: 1 } }, { key: "gather", state: "ok", facts: { emails: 0, kinds: [], pages: 30 } }], [
      { key: "files", state: "ok", facts: { found: [] } },
      { key: "keys", state: "ok", facts: { files: 3, found: [] } },
      { key: "admin", state: "ok", facts: { open: [] } },
    ] as never);
    expect(xs.map((i) => [i.key, i.owner, i.mirror ?? null])).toEqual([["copy", true, null], ["gather", true, null], ["files", true, "files"], ["keys", true, "keys"]]);
    expect(xs[0]!.saw).toContain("140페이지");
  });
});

describe("우리 robots.txt", () => {
  it("경쟁사 분석 도구 로봇도, AI 검색 로봇과 Google도 막지 않는다(12/17 득실 조사 뒤 다시 엶)", async () => {
    const { startApp } = await import("./helpers");
    const { parseRobots, robotsAllows } = await import("../src/db/find-check");
    const ctx = await startApp();
    const txt = await (await ctx.fetchApp("/robots.txt")).text();
    const r = parseRobots(txt);
    for (const b of ["AhrefsBot", "SemrushBot", "MJ12bot", "DotBot", "DataForSeoBot", "BLEXBot"]) expect(robotsAllows(r, b, "/"), b).toBe(true);
    for (const b of ["Googlebot", "Bingbot", "OAI-SearchBot", "Claude-SearchBot", "PerplexityBot", "GPTBot"]) expect(robotsAllows(r, b, "/tools"), b).toBe(true);
    expect(txt).toContain("Disallow: /ko/audit/order/");
  });
});
