// 무료 점검의 보안 6가지(12/16 확정, 개편안 5-7): 헤더 읽기, http로 열어 보기, 메일 기록, 모아서 판단, 실제 점검 흐름
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runFindCheck } from "../src/db/find-check";
import { type Dns, checkMail, dmarcState, dnsOver, hstsDays, isHosted, isSecurityTxt, judgeSecurity, mailDomain, metaCsp, probeHttp, readCsp, spfState } from "../src/db/security-check";
import { startApp } from "./helpers";

describe("응답 헤더 읽기", () => {
  it("항상 https 설정의 기간", () => {
    expect(hstsDays("max-age=15552000; includeSubDomains")).toBe(180);
    expect(hstsDays('max-age="31536000"')).toBe(365);
    expect(hstsDays("max-age=0")).toBe(0);
    expect(hstsDays("includeSubDomains")).toBeNull();
    expect(hstsDays(null)).toBeNull();
  });
  it("스크립트 제한은 실제로 막을 때만 인정한다", () => {
    const rule = (...v: string[]) => readCsp(v)?.script ?? null;
    expect(rule("default-src 'self'")).toBe("strict");
    expect(rule("script-src 'self' https://cdn.example.com")).toBe("strict");
    expect(rule("script-src 'self' 'unsafe-inline'")).toBe("inline");
    // 이름표(nonce)가 있으면 브라우저가 unsafe-inline을 무시한다
    expect(rule("script-src 'nonce-abc' 'unsafe-inline'")).toBe("strict");
    expect(rule("script-src 'nonce-abc' 'strict-dynamic' https: 'unsafe-inline'")).toBe("strict");
    expect(rule("script-src 'self' https:")).toBe("wide");
    expect(rule("default-src *")).toBe("wide");
    expect(rule("upgrade-insecure-requests")).toBe("none");
    expect(rule("frame-ancestors 'self'")).toBe("none");
    // 규칙이 여럿이면 모두 지켜야 하므로 강한 것을 따른다
    expect(rule("frame-ancestors 'none', script-src 'self'")).toBe("strict");
    expect(rule("script-src *", "script-src 'self'")).toBe("strict");
    expect(rule("")).toBeNull();
    expect(readCsp(["default-src 'self'; frame-ancestors 'none'"])).toEqual({ script: "strict", framed: true });
    expect(readCsp(["default-src 'self'; frame-ancestors *"])?.framed).toBe(false);
  });
  it("페이지 안에 적은 규칙도 읽는다", () => {
    expect(metaCsp(`<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="script-src 'self'">`)).toEqual(["script-src 'self'"]);
    expect(metaCsp(`<meta name="description" content="content-security-policy">`)).toEqual([]);
    expect(metaCsp(`<meta http-equiv="Content-Security-Policy-Report-Only" content="x">`)).toEqual([]);
  });
  it("보안 연락처 파일은 Contact 줄이 있어야 한다", () => {
    expect(isSecurityTxt("text/plain", "# hi\nContact: mailto:a@example.com\n")).toBe(true);
    expect(isSecurityTxt("text/plain", "hello")).toBe(false);
    expect(isSecurityTxt("text/html", "<html>\nContact: us</html>")).toBe(false);
  });
});

describe("http로 열어 보기", () => {
  const go = (table: Record<string, Response | Error>) => probeHttp(async (u) => {
    const r = table[u];
    if (!r) throw new Error("connect failed");
    if (r instanceof Error) throw r;
    return r;
  }, "https://a.example.com/x?y=1", "test");
  const to = (location: string, status = 301) => new Response(null, { status, headers: { location } });
  it("https로 가는지, 그대로 나오는지, 닫혀 있는지", async () => {
    expect(await go({ "http://a.example.com/x?y=1": to("https://a.example.com/x?y=1") })).toEqual({ to: "https" });
    expect(await go({ "http://a.example.com/x?y=1": to("http://www.example.com/"), "http://www.example.com/": to("https://www.example.com/", 308) })).toEqual({ to: "https" });
    expect(await go({ "http://a.example.com/x?y=1": new Response("hi") })).toEqual({ status: 200 });
    expect(await go({ "http://a.example.com/x?y=1": new Response("x", { status: 403 }) })).toEqual({ status: 403 });
    expect(await go({ "http://a.example.com/x?y=1": new Response("x", { status: 521 }) })).toEqual({ closed: true });
    expect(await go({})).toEqual({ closed: true });
    expect(await go({ "http://a.example.com/x?y=1": new DOMException("timed out", "TimeoutError") })).toEqual({ timeout: true });
  });
  it("공개 도메인이 아닌 곳으로는 따라가지 않는다", async () => {
    const seen: string[] = [];
    for (const bad of ["http://127.0.0.1/", "http://localhost/", "http://[::1]/", "http://10.0.0.1/", "http://b.example.com:8080/", "ftp://b.example.com/"]) {
      const r = await probeHttp(async (u) => (seen.push(u), to(bad)), "https://a.example.com/", "test");
      expect(r, bad).toEqual({ status: 301 });
    }
    expect(new Set(seen)).toEqual(new Set(["http://a.example.com/"]));
    expect(await probeHttp(async () => to("http://a.example.com/"), "https://a.example.com/", "test")).toEqual({ status: 310 });
  });
});

describe("메일 사칭 방지", () => {
  const dns = (txt: Record<string, string[]>, zones = ["example.com"]): Dns => async (name, type) =>
    type === "SOA" ? (zones.includes(name) ? [{ name, type: 6, data: "ns" }] : []) : (txt[name] ?? []).map((data) => ({ name, type: 16, data }));
  it("SPF와 DMARC 읽기", () => {
    expect(spfState(["v=spf1 include:_spf.example.com ~all", "google-site-verification=x"])).toBe("ok");
    expect(spfState(["x"])).toBe("missing");
    expect(spfState(["v=spf1 -all", "v=spf1 ~all"])).toBe("many");
    expect(spfState(["v=spf1 +all"])).toBe("open");
    expect(spfState(["v=spf1 all"])).toBe("open");
    expect(dmarcState(["v=DMARC1; p=none; rua=mailto:a@example.com"])).toBe("watch");
    expect(dmarcState(["v=DMARC1;p=reject"])).toBe("ok");
    expect(dmarcState(["v=DMARC1; sp=reject; p=quarantine"])).toBe("ok");
    expect(dmarcState(["v=DMARC1; sp=reject"])).toBe("watch");
    expect(dmarcState([])).toBe("missing");
  });
  it("메일 주소에 쓰는 도메인을 찾고, 나뉜 조각을 잇는다", async () => {
    expect(await mailDomain(dns({}), "www.example.com")).toBe("example.com");
    expect(await mailDomain(dns({}), "app.example.com")).toBe("example.com");
    expect(await mailDomain(dns({}, ["example.co.kr"]), "a.b.example.co.kr")).toBe("example.co.kr");
    expect(await mailDomain(dns({}, []), "app.example.com")).toBeNull();
    const ok = await checkMail(dns({ "example.com": ['"v=spf1 include:_spf.exa" "mple.com ~all"'], "_dmarc.example.com": ['"v=DMARC1; p=quarantine"'] }), "app.example.com");
    expect(ok).toEqual({ key: "mail", state: "ok", facts: { domain: "example.com", spf: "ok", dmarc: "ok" } });
    expect((await checkMail(dns({}), "example.com")).facts).toEqual({ domain: "example.com", spf: "missing", dmarc: "missing" });
  });
  it("따로 관리하는 아래 도메인은 위 도메인의 DMARC를 이어받는다", async () => {
    const r = await checkMail(dns({ "app.example.com": ["v=spf1 -all"], "_dmarc.example.com": ["v=DMARC1; p=reject"] }, ["app.example.com", "example.com"]), "app.example.com");
    expect(r).toEqual({ key: "mail", state: "ok", facts: { domain: "app.example.com", spf: "ok", dmarc: "ok" } });
  });
  it("호스팅 회사가 준 주소와 읽지 못한 기록은 판단하지 않는다", async () => {
    expect(isHosted("my-app.vercel.app")).toBe(true);
    expect(isHosted("notvercel.app")).toBe(false);
    expect((await checkMail(dns({}), "my-app.vercel.app")).state).toBe("na");
    expect((await checkMail(async () => null, "example.com")).state).toBe("na");
    const down = dnsOver(async () => new Response("x", { status: 500 }));
    expect(await down("example.com", "TXT")).toBeNull();
    const none = dnsOver(async () => Response.json({ Status: 3 }));
    expect(await none("example.com", "TXT")).toEqual([]);
    const fail = dnsOver(async () => Response.json({ Status: 2 }));
    expect(await fail("example.com", "TXT")).toBeNull();
  });
});

describe("모아서 판단", () => {
  const mail = { key: "mail", state: "ok", facts: {} } as const;
  const page = (h: Record<string, string>, o: { status?: number; url?: string; challenge?: boolean } = {}) => ({ status: 200, url: "https://a.example.com/", headers: new Headers(h), head: "", challenge: false, ...o });
  const states = (o: Partial<Parameters<typeof judgeSecurity>[0]>) => judgeSecurity({ page: page({}), http: { to: "https" }, mail, platform: false, ...o }).map((i) => `${i.key}:${i.state}`).join(" ");
  it("설정이 없으면 고칠 것, 있으면 통과", () => {
    expect(states({})).toBe("https:ok cert:ok hsts:no csp:no nosniff:no mail:ok");
    expect(states({ page: page({ "strict-transport-security": "max-age=31536000", "content-security-policy": "default-src 'self'", "x-content-type-options": "nosniff" }) })).toBe("https:ok cert:ok hsts:ok csp:ok nosniff:ok mail:ok");
    // .dev 주소는 브라우저가 처음부터 https로만 연다
    expect(states({ page: page({}, { url: "https://a.dev/" }) })).toContain("hsts:ok");
  });
  it("인증서가 잘못되면 그것만 고칠 것, 나머지는 확인 못 함", () => {
    expect(states({ page: page({}, { status: 526 }) })).toBe("https:ok cert:no hsts:na csp:na nosniff:na mail:ok");
  });
  it("닿지 못했거나 거절됐거나 사람 확인 화면이면 헤더를 판단하지 않는다", () => {
    expect(states({ page: null, http: { closed: true } })).toBe("https:na cert:na hsts:na csp:na nosniff:na mail:ok");
    expect(states({ page: page({}, { status: 530 }), http: { closed: true } })).toBe("https:na cert:na hsts:na csp:na nosniff:na mail:ok");
    expect(states({ page: page({}, { status: 403 }) })).toBe("https:ok cert:ok hsts:na csp:na nosniff:na mail:ok");
    expect(states({ page: page({}, { challenge: true }) })).toBe("https:ok cert:ok hsts:na csp:na nosniff:na mail:ok");
  });
  it("http가 닫혀 있고 https가 열리면 통과, 그대로 나오면 고칠 것", () => {
    expect(states({ http: { closed: true } })).toContain("https:ok");
    expect(states({ http: { status: 200 } })).toContain("https:no");
    expect(states({ http: { status: 404 } })).toContain("https:na");
    expect(states({ http: { timeout: true } })).toContain("https:na");
    expect(states({ http: "own" })).toContain("https:na");
  });
  it("남의 플랫폼이면 여섯 가지 모두 확인하지 않는다", () => {
    expect(states({ platform: true })).toBe("https:na cert:na hsts:na csp:na nosniff:na mail:na");
  });
});

describe("점검 전체", () => {
  let ctx: Awaited<ReturnType<typeof startApp>>;
  beforeAll(async () => {
    ctx = await startApp();
  });
  afterAll(async () => ctx?.dispose());
  const HTML = "<!doctype html><html><head><title>t</title></head><body>hi</body></html>";
  const site = (over: Record<string, () => Response> = {}) => {
    const seen: string[] = [];
    const fetcher = async (u: string) => {
      seen.push(u);
      if (over[u]) return over[u]!();
      if (u === "https://tiny.example.com/") return new Response(HTML, { headers: { "content-type": "text/html", "x-content-type-options": "nosniff" } });
      if (u === "http://tiny.example.com/") return new Response(null, { status: 301, headers: { location: "https://tiny.example.com/" } });
      if (u.startsWith("https://cloudflare-dns.com/")) {
        const q = new URL(u).searchParams;
        return Response.json({ Status: 0, Answer: q.get("type") === "SOA" && q.get("name") === "example.com" ? [{ name: "example.com.", type: 6, data: "ns" }] : [] });
      }
      return new Response("no", { status: 404 });
    };
    return { seen, fetcher };
  };
  it("켜면 여섯 가지를 보고, 끄면 http와 DNS를 열지 않는다", async () => {
    const on = site();
    const r = await runFindCheck(ctx.env.DB, "https://tiny.example.com/", { fetcher: on.fetcher, security: true });
    expect(r.security.map((i) => `${i.key}:${i.state}`)).toEqual(["https:ok", "cert:ok", "hsts:no", "csp:no", "nosniff:ok", "mail:no"]);
    expect(r.contact).toBe(false);
    expect(on.seen).toContain("https://tiny.example.com/.well-known/security.txt");
    const off = site();
    const plain = await runFindCheck(ctx.env.DB, "https://tiny.example.com/", { fetcher: off.fetcher });
    expect(plain.security).toEqual([]);
    expect(plain.contact).toBeNull();
    expect(off.seen.some((u) => u.startsWith("http:") || u.includes("dns-query") || u.includes("security.txt"))).toBe(false);
  });
  it("우리 주소는 http로 열지 않고, GitHub 같은 곳은 보안을 확인하지 않는다", async () => {
    const own = site();
    const r = await runFindCheck(ctx.env.DB, "https://tiny.example.com/", { fetcher: own.fetcher, security: true, own: "tiny.example.com" });
    expect(r.security[0]).toEqual({ key: "https", state: "na", facts: { own: true } });
    expect(own.seen.some((u) => u.startsWith("http:"))).toBe(false);
    const gh = site();
    const p = await runFindCheck(ctx.env.DB, "https://github.com/a/b", { fetcher: gh.fetcher, security: true });
    expect(p.security.every((i) => i.state === "na")).toBe(true);
    expect(gh.seen.some((u) => u.startsWith("http:") || u.includes("dns-query"))).toBe(false);
  });
  it("인증서가 잘못된 사이트: 열리지 않는 까닭을 말하고, 읽지 못한 것은 확인 못 함", async () => {
    const bad = () => new Response("", { status: 526, headers: { server: "cloudflare" } });
    const s = site(Object.fromEntries(["https://tiny.example.com/", "https://tiny.example.com/robots.txt", "https://tiny.example.com/sitemap.xml"].map((u) => [u, bad])));
    const r = await runFindCheck(ctx.env.DB, "https://tiny.example.com/", { fetcher: s.fetcher, security: true });
    expect(r.items.find((i) => i.key === "opens")).toEqual({ key: "opens", state: "no", facts: { status: 526, reason: "cert" } });
    expect(r.items.find((i) => i.key === "sitemap")?.state).toBe("na");
    expect(r.items.find((i) => i.key === "robots")?.state).toBe("na");
    expect(r.security.find((i) => i.key === "cert")?.state).toBe("no");
    expect(r.refs.cloudflare).toBe(false);
  });
});
