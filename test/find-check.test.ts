// 「AI가 내 도구를 찾을 수 있을까?」 점검(12/12 확정): robots.txt 읽기, 9가지 확인(2판: 확인 못 함·검색 차단 표시·대표 주소·사이트맵 안 이 주소·플랫폼·참고), 붙여 넣을 말, 화면·횟수 제한·링크
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { findAppJsonLd, findCanonical, parseRobots, robotsAllows, robotsDirectives, ruleMatches, runFindCheck, visibleText } from "../src/db/find-check";
import { senderKeyFor } from "../src/db/reports";
import { utcDay } from "../src/lib/time";
import { askSentence, findCheckPage } from "../src/views/find-check";
import { BASE, startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
const U = Date.now().toString(36);

beforeAll(async () => {
  ctx = await startApp();
});
afterAll(async () => {
  await ctx.env.DB.prepare("DELETE FROM tools WHERE id LIKE ?").bind(`tool_fc${U}%`).run();
  await ctx.env.DB.prepare("DELETE FROM mcp_watch WHERE url LIKE ?").bind(`https://mcp-fc${U}.example.com/%`).run();
  await ctx?.dispose();
});

const LONG = "TinyTimer is a small focus timer for people who work in short sprints. It runs in the browser, keeps no account, and costs nothing. ".repeat(2);
const GOOD = `<!doctype html><html><head><title>TinyTimer - focus timer</title>
<meta name="description" content="TinyTimer is a free browser focus timer for short work sprints: no account, no ads, works offline on Windows, macOS and Linux.">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"WebSite","name":"x"},{"@type":["SoftwareApplication"],"name":"TinyTimer","description":"d","operatingSystem":"Web"}]}</script>
</head><body><main><h1>TinyTimer</h1><p>${LONG}</p></main><script>var a = "${"x".repeat(500)}";</script></body></html>`;
const SPA = `<!doctype html><html><head><title>TinyTimer</title><script src="/assets/index.js"></script></head><body><div id="root">Loading…</div><noscript>You need to enable JavaScript to run this app.</noscript></body></html>`;

type Site = Record<string, { status?: number; body?: string; type?: string; location?: string; headers?: Record<string, string> }>;
const fake = (site: Site) => async (url: string) => {
  const r = site[url];
  if (!r) return new Response("not found", { status: 404 });
  const headers: Record<string, string> = { "content-type": r.type ?? "text/html; charset=utf-8", ...r.headers };
  if (r.location) headers.location = r.location;
  return new Response(r.body ?? "", { status: r.status ?? 200, headers });
};

describe("robots.txt와 페이지 읽기", () => {
  it("맞는 로봇 그룹만 보고, 가장 긴 규칙이 이긴다", () => {
    const r = parseRobots(`User-agent: *\nDisallow: /private\n\nUser-agent: GPTBot\nUser-agent: OAI-SearchBot\nDisallow: /\n\nUser-agent: Googlebot\nDisallow: /*.pdf$\nAllow: /\nSitemap: https://a.example.com/sm.xml`);
    expect(robotsAllows(r, "GPTBot", "/")).toBe(false);
    expect(robotsAllows(r, "OAI-SearchBot", "/app")).toBe(false);
    expect(robotsAllows(r, "Claude-User", "/")).toBe(true);
    expect(robotsAllows(r, "Claude-User", "/private/x")).toBe(false);
    expect(robotsAllows(r, "Googlebot", "/private/x")).toBe(true);
    expect(robotsAllows(r, "Googlebot", "/a.pdf")).toBe(false);
    expect(r.sitemaps).toEqual(["https://a.example.com/sm.xml"]);
  });
  it("robots 규칙의 *·$ 맞추기는 정규식 없이 하고, * 가 많은 악성 규칙에도 멈추지 않는다", () => {
    expect(ruleMatches("/private", "/private/x")).toBe(true);
    expect(ruleMatches("/private", "/pri")).toBe(false);
    expect(ruleMatches("/*.pdf$", "/a/b.pdf")).toBe(true);
    expect(ruleMatches("/*.pdf$", "/a/b.pdf?x=1")).toBe(false);
    expect(ruleMatches("/*.pdf", "/a/b.pdf?x=1")).toBe(true);
    expect(ruleMatches("/a*b*c", "/a-x-b-y-c-z")).toBe(true);
    expect(ruleMatches("/a.b", "/axb")).toBe(false); // 점은 그냥 글자
    expect(ruleMatches("*", "/anything")).toBe(true);
    const evil = `/${"*a".repeat(20)}*b`;
    const path = `/${"a".repeat(2000)}`;
    const started = Date.now();
    expect(robotsAllows(parseRobots(`User-agent: *\nDisallow: ${evil}`), "GPTBot", path)).toBe(true);
    expect(Date.now() - started).toBeLessThan(1000);
  });
  it("보이는 글은 <head>·스크립트·noscript를 빼고, JSON-LD는 @graph 안까지 찾는다", () => {
    expect(visibleText(SPA)).toBe("Loading…");
    expect(visibleText(GOOD)).not.toContain("xxxx");
    expect(findAppJsonLd(GOOD)).toEqual({ type: "SoftwareApplication", missing: ["offers"] });
    expect(findAppJsonLd(SPA)).toBeNull();
    expect(findAppJsonLd(`<script type="application/ld+json">{broken</script>`)).toBeNull();
  });
  it("검색 차단 표시와 대표 주소 읽기", () => {
    expect(robotsDirectives("noindex, follow")).toEqual(["noindex"]);
    expect(robotsDirectives("none")).toEqual(["noindex"]);
    expect(robotsDirectives("googlebot: nosnippet")).toEqual(["nosnippet"]);
    expect(robotsDirectives("max-snippet:0")).toEqual(["nosnippet"]);
    expect(robotsDirectives("max-snippet:50, max-image-preview:large")).toEqual([]);
    expect(robotsDirectives("index, follow, noarchive")).toEqual([]);
    expect(findCanonical(`<link href="https://a.example.com/x" rel="canonical">`, null)).toBe("https://a.example.com/x");
    expect(findCanonical("<link rel=stylesheet href=/a.css>", '<https://b.example.com/>; rel="canonical"')).toBe("https://b.example.com/");
    expect(findCanonical("", null)).toBeNull();
  });
});

describe("9가지 점검", () => {
  it("잘 된 페이지: 8개 됨, 목록에 올라 있으면 9개", async () => {
    const site: Site = {
      "https://good-fc.example.com/": { body: GOOD },
      "https://good-fc.example.com/robots.txt": { body: "User-agent: GPTBot\nDisallow: /\n", type: "text/plain" },
      "https://good-fc.example.com/sitemap.xml": { body: "<urlset><url><loc>https://good-fc.example.com/</loc></url><url><loc>https://good-fc.example.com/b</loc></url></urlset>", type: "application/xml" },
    };
    const r = await runFindCheck(ctx.env.DB, "https://good-fc.example.com/", { fetcher: fake(site) });
    expect(r.items.map((i) => i.state)).toEqual(["ok", "ok", "ok", "ok", "ok", "ok", "ok", "ok", "no"]);
    expect(r.unknown).toBe(0);
    expect(r.items[1]!.facts).toMatchObject({ blocked: [], training: ["GPTBot"] });
    expect(r.items[3]!.facts).toMatchObject({ none: true });
    expect(r.items[7]!.facts).toMatchObject({ count: 2, found: true });
    expect(r.refs).toEqual({ cloudflare: false, cards: [], registry: [] });
    expect(askSentence("en", r, BASE)).toBe(`List this tool on MakerIndex. Read ${BASE}/docs/agents and follow it.`);

    await ctx.env.DB.prepare(
      `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, status, publish_method, source, created_at, updated_at, published_at)
       VALUES (?, ?, 'FC Timer', 'A focus timer used by the page check test.', 'Times focus sprints for the page check test.', 'People who run the test suite.',
         'web', 'https://good-fc.example.com/', 'good-fc.example.com', 'free', 'published', 'key', 'agent', datetime('now'), datetime('now'), datetime('now'))`,
    )
      .bind(`tool_fc${U}`, `fc-${U}`)
      .run();
    const r2 = await runFindCheck(ctx.env.DB, "https://good-fc.example.com/", { fetcher: fake(site) });
    expect(r2.passed).toBe(9);
    expect(r2.name).toBe("FC Timer");
    expect(r2.items[8]!.facts).toMatchObject({ slug: `fc-${U}`, name: "FC Timer" });
    expect(askSentence("ko", r2, BASE)).toBeNull();
    // 올라 있으면: 기다리지 않는 길 대신 「지금도 찾을 수 있어요」, 이름 검색 단추
    const ko = (await findCheckPage({ lang: "ko", baseUrl: BASE, input: r2.url, result: r2 })).toString();
    expect(ko).toContain("9개 중 9개 됐어요");
    expect(ko).not.toContain("확인 못 함 0개");
    expect(ko).toContain("이미 MakerIndex에 올라 있어요");
    expect(ko).not.toContain("지금 올리기 · 30초");
    expect(ko).toContain(`href="https://www.bing.com/search?q=${encodeURIComponent('"FC Timer"')}" target="_blank" rel="noopener"`);
    // AI에 찾히기(12/12 AiFindable): 올라 있으면 주인 숫자로 가는 길, 숫자 칸 제목은 「주인 화면에서 보는 숫자」
    expect(ko).toContain(`내 서비스 숫자 보기 →`);
    expect(ko).toContain(`href="/ko/dashboard/tools/fc-${U}/stats"`);
    expect(ko).toContain("소유자 화면에서 보는 숫자");
    expect(ko).not.toContain("올린 뒤에는 이런 숫자를 봐요");
  });

  it("설명이 길어도 됨으로 치고, 잘릴 수 있다는 안내만 붙인다(12/12 대표)", async () => {
    const long = "x".repeat(234);
    const site: Site = { "https://long-fc.example.com/": { body: GOOD.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${long}">`) } };
    const r = await runFindCheck(ctx.env.DB, "https://long-fc.example.com/", { fetcher: fake(site) });
    expect(r.items[5]).toMatchObject({ state: "ok", facts: { descLen: 234 } });
    expect(askSentence("ko", r, BASE) ?? "").not.toContain("meta description");
    const ko = (await findCheckPage({ lang: "ko", baseUrl: BASE, input: r.url, result: r })).toString();
    expect(ko).toContain("설명 234자.");
    expect(ko).toContain("설명이 160자를 넘어서 검색 결과에서는 뒷부분이 잘릴 수 있어요.");
    expect(ko).not.toContain("50–160자 설명을 넣으세요.");
    const en = (await findCheckPage({ lang: "en", baseUrl: BASE, input: r.url, result: r })).toString();
    expect(en).toContain("Over 160 characters, search results may cut off the end.");
  });

  it("자바스크립트로만 그리는 페이지: 안 된 것만 붙여 넣을 말에", async () => {
    const site: Site = {
      "https://spa-fc.example.com/": { status: 301, location: "/app" },
      "https://spa-fc.example.com/app": { body: SPA },
      "https://spa-fc.example.com/robots.txt": { body: "User-agent: OAI-SearchBot\nDisallow: /app\n", type: "text/plain" },
    };
    const r = await runFindCheck(ctx.env.DB, "https://spa-fc.example.com/", { fetcher: fake(site) });
    expect(r.items.map((i) => i.state)).toEqual(["ok", "no", "ok", "ok", "no", "no", "no", "no", "no"]);
    expect(r.passed).toBe(3);
    expect(r.items[1]!.facts).toMatchObject({ blocked: ["OAI-SearchBot"] });
    expect(r.items[5]!.facts).toMatchObject({ title: "TinyTimer", descLen: 0 });
    const en = askSentence("en", r, BASE)!;
    expect(en).toContain(`My page failed these checks on makerindex.test/makers/check: (1) robots.txt blocks OAI-SearchBot; allow them; (2) the first-screen text`);
    expect(en).toContain("(5) there is no sitemap");
    expect(en).toContain(`then read ${BASE}/docs/agents and list the tool on MakerIndex.`);
    expect(askSentence("ko", r, BASE)).toContain("(3) 설명(meta description)이 없어요.");

    // 결과 화면: 안 올라 있으면 「지금 올리기」(주소를 채운 올리기 화면)와 두 갈래
    const ko = (await findCheckPage({ lang: "ko", baseUrl: BASE, input: r.url, result: r })).toString();
    expect(ko).toContain(`href="/ko/submit?url=${encodeURIComponent("https://spa-fc.example.com/")}"`);
    expect(ko).toContain("9개 중 3개 됐어요");
    expect(ko).toContain("지금 올리기 · 30초");
    expect(ko).toContain("기다리지 않는 길: MakerIndex에 올리기");
    expect(ko).toContain("고친 뒤 언제 반영되나요");
    expect(ko).toContain(`href="https://www.google.com/search?q=${encodeURIComponent("site:spa-fc.example.com")}" target="_blank" rel="noopener"`);
    expect(ko).toContain("spa-fc.example.com 올리기");
    expect(ko).toContain("Brave는 이런 등록 화면이 없어요.");
    expect(ko).toContain('href="https://search.brave.com/submit-url" target="_blank" rel="noopener"');
    expect(ko).toContain("「소유자 확인」이 자동으로 붙어요");
    // 아직 안 올렸으면: 「올린 뒤에는 이런 숫자를 봐요」(예시 숫자라고 밝힘), 주인 링크는 없음
    expect(ko).toContain("올린 뒤에는 이런 숫자를 봐요");
    expect(ko).toContain("예시 숫자");
    expect(ko).toContain("alert phone when pc freezes");
    // 숫자의 범위를 밝힌다: 연결한 AI에서만 세고, 결과에 든 것이 AI가 말해 준 것은 아님(「보여 줬다」고 하지 않음)
    expect(ko).toContain("MakerIndex를 연결한 Claude·ChatGPT에서만 세요");
    expect(ko).not.toContain("보여 줬는지");
    expect(ko).not.toContain("/stats");
    expect(ko.indexOf("올린 뒤에는 이런 숫자를 봐요")).toBeLessThan(ko.indexOf('id="h-list"'));
    expect(ko).toContain(`data-copy="이 프로젝트를 MakerIndex에 올려 줘. ${BASE}/docs/agents 를 읽고 그대로 해."`);
  });

  it("열리지 않거나 다른 곳으로 넘기면: 페이지 안 항목은 「확인 못 함」", async () => {
    const r = await runFindCheck(ctx.env.DB, "https://down-fc.example.com/", {
      fetcher: fake({ "https://down-fc.example.com/": { status: 302, location: "http://localhost/admin" } }),
    });
    expect(r.items[0]).toMatchObject({ state: "no", facts: { reason: "redirect" } });
    expect(r.items.slice(2, 7).map((i) => i.state)).toEqual(["na", "na", "na", "na", "na"]);
    expect(r.items[1]).toMatchObject({ state: "ok", facts: { missing: true } });
    const blocked = await runFindCheck(ctx.env.DB, "https://wall-fc.example.com/", { fetcher: fake({ "https://wall-fc.example.com/": { status: 403 } }) });
    expect(blocked.items[0]).toMatchObject({ state: "no", facts: { status: 403, reason: "refused" } });
  });

  it("noindex·nosnippet(태그와 머리글), robots.txt와 겹침, 다른 대표 주소, 사이트맵 묶음, 참고", async () => {
    const host = `mcp-fc${U}.example.com`;
    await ctx.env.DB.prepare("INSERT INTO mcp_watch (url, name, added_at) VALUES (?, 'io.github.fc/test', datetime('now'))").bind(`https://${host}/mcp`).run();
    const page = GOOD.replace("</head>", `<meta name="robots" content="noindex"><link rel="canonical" href="https://old-fc.example.com/"></head>`);
    const site: Site = {
      [`https://${host}/`]: { body: page, headers: { "x-robots-tag": "nosnippet", server: "cloudflare", "cf-ray": "1" } },
      [`https://${host}/robots.txt`]: { body: "User-agent: Googlebot\nDisallow: /\n", type: "text/plain" },
      [`https://${host}/sitemap.xml`]: { body: "<sitemapindex><sitemap><loc>a</loc></sitemap><sitemap><loc>b</loc></sitemap><sitemap><loc>c</loc></sitemap></sitemapindex>", type: "application/xml" },
      [`https://${host}/.well-known/agent-card.json`]: { body: '{"name":"x"}', type: "application/json" },
    };
    const r = await runFindCheck(ctx.env.DB, `https://${host}/`, { fetcher: fake(site) });
    expect(r.items.map((i) => [i.key, i.state])).toEqual([
      ["opens", "ok"], ["robots", "no"], ["noindex", "no"], ["canonical", "no"], ["text", "ok"], ["meta", "ok"], ["jsonld", "ok"], ["sitemap", "na"], ["listed", "no"],
    ]);
    expect(r.items[2]!.facts).toEqual({ found: ["nosnippet", "noindex"], where: ["meta", "header"], searchBlocked: true });
    expect(r.items[3]!.facts).toEqual({ href: "https://old-fc.example.com/", kind: "page" });
    expect(r.items[7]!.facts).toMatchObject({ index: true, count: 3 });
    expect(r.unknown).toBe(1);
    expect(r.refs).toEqual({ cloudflare: true, cards: ["/.well-known/agent-card.json"], registry: [{ name: "io.github.fc/test", url: `https://${host}/mcp` }] });
    const ask = askSentence("ko", r, BASE)!;
    expect(ask).toContain("(2) 페이지에 nosnippet, noindex 설정이 있어요(meta robots 태그와 응답 헤더 X-Robots-Tag). 검색에 나와야 하는 페이지면 지워 줘");
    // 같은 사이트 안의 다른 주소를 대표로 둔 것은 일부러일 수 있어서 고쳐 달라고 하지 않는다(12/17)
    expect(ask).not.toContain("canonical");
    const ko = (await findCheckPage({ lang: "ko", baseUrl: BASE, input: r.url, result: r })).toString();
    expect(ko).toContain("9개 중 4개 됐어요 · 확인 못 함 1개");
    expect(ko).toContain("? 확인 못 함");
    expect(ko).toContain("둘 중 하나만 쓰세요");
    expect(ko).toContain("한 번에 다 열면 느려져서 이 주소가 들어 있는지는 확인하지 못했어요");
    expect(ko).toContain("Cloudflare를 쓰는 사이트예요");
    expect(ko).toContain("AI용 명함 파일: /.well-known/agent-card.json");
    expect(ko).toContain("io.github.fc/test");
  });

  it("사람 확인 화면(cf-mitigated: challenge)은 열리지 않음, 압축 사이트맵은 확인 못 함", async () => {
    const r = await runFindCheck(ctx.env.DB, "https://wall2-fc.example.com/", {
      fetcher: fake({ "https://wall2-fc.example.com/": { status: 403, body: "Just a moment...", headers: { "cf-mitigated": "challenge" } } }),
    });
    expect(r.items[0]).toMatchObject({ state: "no", facts: { status: 403, reason: "challenge" } });
    const en = (await findCheckPage({ lang: "en", baseUrl: BASE, input: r.url, result: r })).toString();
    expect(en).toContain("Cloudflare");
    const gz = await runFindCheck(ctx.env.DB, "https://gz-fc.example.com/", {
      fetcher: fake({
        "https://gz-fc.example.com/": { body: GOOD },
        "https://gz-fc.example.com/robots.txt": { body: "Sitemap: https://gz-fc.example.com/sm.xml.gz\n", type: "text/plain" },
        "https://gz-fc.example.com/sm.xml.gz": { body: "binary", type: "application/gzip" },
      }),
    });
    expect(gz.items[7]).toMatchObject({ state: "na", facts: { gz: true } });
  });

  it("남의 플랫폼(GitHub) 주소: 사이트 주인용 항목은 확인 못 함, 참고 칸 없음", async () => {
    const url = "https://github.com/fc-owner/fc-repo";
    const r = await runFindCheck(ctx.env.DB, url, { fetcher: fake({ [url]: { body: GOOD } }) });
    expect(r.platform).toBe(true);
    expect(r.items.map((i) => i.state)).toEqual(["ok", "ok", "ok", "na", "ok", "na", "na", "na", "no"]);
    expect(r.unknown).toBe(4);
    const ko = (await findCheckPage({ lang: "ko", baseUrl: BASE, input: url, result: r })).toString();
    expect(ko).toContain("남의 플랫폼에 있는 페이지예요");
    expect(ko).toContain("다른 회사가 운영하는 곳이라 확인하지 않았어요. 프로젝트의 소개(About) 칸을 채워 두세요.");
    expect(ko).toContain(encodeURIComponent("site:github.com/fc-owner/fc-repo"));
    expect(ko).not.toContain('id="h-ref"');
    expect(askSentence("en", r, BASE)).toBe(`List this tool on MakerIndex. Read ${BASE}/docs/agents and follow it.`);
  });
});

describe("화면", () => {
  it("영어·한국어 점검 전 화면, 링크, 사이트맵", async () => {
    const en = await (await ctx.fetchApp("/makers/check")).text();
    expect(en).toContain("<h1>Can AI assistants find your tool? Check your page</h1>");
    // 「AI 검색 최적화(GEO)」는 이 페이지의 title·설명에만(12/12 AiFindable), 설명은 우리 점검 기준대로 160자 안
    expect(en).toContain("<title>AI search optimization (GEO) check: can AI assistants find your tool? · MakerIndex</title>");
    for (const page of [en, await (await ctx.fetchApp("/ko/makers/check")).text()]) {
      const desc = /<meta name="description" content="([^"]*)"/.exec(page)?.[1] ?? "";
      expect(desc.length).toBeGreaterThan(50);
      expect([...desc].length).toBeLessThanOrEqual(160);
    }
    expect(en).toContain('action="/makers/check"');
    expect(en).toContain("The text is there without JavaScript");
    expect(en).toContain('"@type":"WebApplication"');
    expect(en).toContain('"@type":"FAQPage"');
    const ko = await (await ctx.fetchApp("/ko/makers/check")).text();
    expect(ko).toContain("AI가 내 서비스를 찾을 수 있을까?");
    expect(ko).toContain('action="/ko/makers/check"');
    expect(await (await ctx.fetchApp("/makers")).text()).toContain('href="/makers/check"');
    // 첫 화면 맨 앞 칸이 점검(12/12 HomeV2), 같은 칸에서 바로 올리기도
    const home = await (await ctx.fetchApp("/ko", { headers: { "accept-language": "ko" } })).text();
    expect(home).toContain('action="/ko/makers/check" method="post"');
    expect(home).toContain('formaction="/ko/submit" formmethod="get"');
    expect(home).toContain("이미 준비됐다면 바로 올리기 →");
    // 첫 화면 번호 칸도 점검 항목과 같은 9개(12/12: 설명은 9가지인데 칸은 7개였음)
    expect((/<ol class="check-steps"[\s\S]*?<\/ol>/.exec(home)?.[0].match(/<li>/g) ?? []).length).toBe(9);
    expect(home).toContain("<b>9</b>MakerIndex 등록");
    // ③ 칸: 주인 화면 숫자 예시(실제 도구 숫자 아님을 「예시」로 밝힘)
    expect(home).toContain("AI가 찾고, 숫자로 봐요");
    expect(home).toContain('<span class="ex">예시</span>');
    expect(home).not.toContain("<h1>AI 검색 최적화");
    expect(await (await ctx.fetchApp("/ko/makers/launch")).text()).toContain('href="/ko/makers/check"');
    expect(await (await ctx.fetchApp("/sitemap.xml")).text()).toContain(`${BASE}/makers/check`);
  });
  it("알리기 안내의 검색 설명은 160자 안", async () => {
    const en = await (await ctx.fetchApp("/makers/launch")).text();
    const desc = /<meta name="description" content="([^"]*)"/.exec(en)?.[1] ?? "";
    expect(desc.length).toBeGreaterThan(50);
    expect([...desc].length).toBeLessThanOrEqual(160);
  });
  it("공개 주소가 아니면 거절, 같은 곳에서 하루 50번을 넘으면 429", async () => {
    const post = (url: string, ip = "198.51.100.7") =>
      ctx.fetchApp("/makers/check", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": ip }, body: new URLSearchParams({ url }) });
    for (const bad of ["localhost:8787", "http://127.0.0.1/", "ftp://x.example.com", "not a url"]) {
      const res = await post(bad);
      expect(res.status).toBe(400);
      expect(await res.text()).toContain("Enter a public web address");
    }
    const ip = `203.0.113.${(Date.now() % 200) + 20}`;
    const sender = await senderKeyFor(ip, utcDay());
    await ctx.env.DB.prepare("INSERT OR REPLACE INTO repo_quota (key, day, count) VALUES (?, ?, 50)").bind(`check:${sender}`, utcDay()).run();
    const res = await post("https://over-fc.example.com/", ip);
    expect(res.status).toBe(429);
    expect(await res.text()).toContain("more than 50 checks today");
  });
});
