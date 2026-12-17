// 조사 고객의 Google·Bing 연결(할 일 55 ⑤): 로그인 주소, 속성 고르기, 사이트맵 모으기, 등록된 수 세기, 토큰 다루기, 화면
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type GoogleSite, SearchError, authorizeUrl, bingSite, bingStats, exchange, googleSites, inspect, pickProperty, readInspection, revokeGoogle, underProperty } from "../src/lib/search-api";
import { CHUNK, MAX_URLS, beginGoogle, createSearchLink, loadSearchLink, readBing, searchReady, sitemapUrls, spread, stepGoogle } from "../src/db/search-link";
import { cleanupSearchLinks } from "../src/db/keep";
import type { Env } from "../src/env";
import app from "../src/index";
import { SEARCH_CHECK } from "../src/lib/plans";
import { hold, unhold } from "../src/routes/search-link";
import { READ_FOR, SearchReader, type ReadJob, readStep, startReading } from "../src/lib/search-reader";
import { startApp } from "./helpers";
import { readFile } from "node:fs/promises";

let ctx: Awaited<ReturnType<typeof startApp>>;
const SITE = "https://shop.example.com/";
const KEYS = { GOOGLE_CLIENT_ID: "g-id", GOOGLE_CLIENT_SECRET: "g-secret", BING_CLIENT_ID: "b-id", BING_CLIENT_SECRET: "b-secret" };
beforeAll(async () => {
  ctx = await startApp();
});
afterAll(async () => {
  await ctx.env.DB.prepare("DELETE FROM search_links").run();
  await ctx?.dispose();
});
const J = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status });
const status = (s: object) => ({ inspectionResult: { indexStatusResult: s } });
const link = async (site = SITE) => {
  const token = await createSearchLink(ctx.env.DB, { label: "시험 주문", site, lang: "ko" });
  return { token, get: async () => (await loadSearchLink(ctx.env.DB, token))! };
};

describe("Google과 Bing 호출", () => {
  it("보기만 하는 권한으로, 다시 쓰는 토큰 없이 로그인 주소를 만든다", () => {
    const g = new URL(authorizeUrl("google", { clientId: "id", redirect: "https://makerindex.dev/auth/google/callback", state: "s" }));
    expect([g.origin, g.searchParams.get("scope"), g.searchParams.get("access_type"), g.searchParams.get("state")]).toEqual(["https://accounts.google.com", "https://www.googleapis.com/auth/webmasters.readonly", "online", "s"]);
    const b = new URL(authorizeUrl("bing", { clientId: "id", redirect: "https://makerindex.dev/auth/bing/callback", state: "s" }));
    expect([b.href.split("?")[0], b.searchParams.get("scope"), b.searchParams.get("redirect_uri")]).toEqual(["https://www.bing.com/webmasters/oauth/authorize", "webmaster.read", "https://makerindex.dev/auth/bing/callback"]);
  });
  it("코드를 토큰으로 바꾸고, 보기 권한을 끄고 온 경우를 거른다", async () => {
    const o = { clientId: "id", secret: "sec", redirect: "r", code: "c" };
    const ok = await exchange("google", o, async (url, init) => {
      expect(url).toBe("https://oauth2.googleapis.com/token");
      expect(String(init?.body)).toBe("client_id=id&client_secret=sec&code=c&grant_type=authorization_code&redirect_uri=r");
      return J({ access_token: "tok", scope: "https://www.googleapis.com/auth/webmasters.readonly", refresh_token: "never" });
    });
    expect(ok).toBe("tok");
    const bad = async (v: unknown, s = 200) => exchange("google", o, async () => J(v, s)).then(() => "", (e: SearchError) => e.kind);
    expect(await bad({ access_token: "tok", scope: "openid" })).toBe("denied");
    expect(await bad({ error: "invalid_grant" }, 400)).toBe("down");
    expect(await bad({}, 503)).toBe("busy");
  });
  it("조사하는 사이트의 속성만 고른다", () => {
    const s = (siteUrl: string): GoogleSite => ({ siteUrl, permissionLevel: "siteOwner" });
    expect(pickProperty([s("https://other.com/"), s("http://shop.example.com/"), s("https://shop.example.com/"), s("sc-domain:example.com")], SITE)?.siteUrl).toBe("sc-domain:example.com");
    expect(pickProperty([s("http://www.shop.example.com/"), s("https://shop.example.com/blog/"), s("https://shop.example.com/")], SITE)?.siteUrl).toBe("https://shop.example.com/");
    expect(pickProperty([s("sc-domain:ample.com"), s("https://example.com/"), s("sc-creator-profile:tiktok.com/user/x")], SITE)).toBeNull();
    expect(underProperty("sc-domain:example.com", "https://a.example.com/x")).toBe(true);
    expect(underProperty("sc-domain:example.com", "https://badexample.com/x")).toBe(false);
    expect(underProperty("https://shop.example.com/blog/", "https://shop.example.com/x")).toBe(false);
  });
  it("확인되지 않은 속성은 빼고 읽는다", async () => {
    expect(await googleSites("t", async (url, init) => {
      expect((init?.headers as Record<string, string>).authorization).toBe("Bearer t");
      return J({ siteEntry: [{ siteUrl: "a", permissionLevel: "siteUnverifiedUser" }, { siteUrl: "b", permissionLevel: "siteFullUser" }] });
    })).toEqual([{ siteUrl: "b", permissionLevel: "siteFullUser" }]);
    expect(await googleSites("t", async () => J({}))).toEqual([]);
  });
  it("Google의 답을 까닭으로 나눈다", () => {
    const u = "https://a.com/x", r = (s: object) => readInspection(status(s), u);
    expect(r({ verdict: "PASS" })).toBe("in");
    expect(r({ verdict: "FAIL", robotsTxtState: "DISALLOWED" })).toBe("robots");
    expect(r({ verdict: "NEUTRAL", indexingState: "BLOCKED_BY_META_TAG" })).toBe("noindex");
    expect(r({ verdict: "NEUTRAL", pageFetchState: "SOFT_404" })).toBe("missing");
    expect(r({ verdict: "FAIL", pageFetchState: "SERVER_ERROR" })).toBe("error");
    expect(r({ verdict: "NEUTRAL", coverageState: "Page with redirect", lastCrawlTime: "x" })).toBe("redirect");
    expect(r({ verdict: "NEUTRAL", coverageState: "URL is unknown to Google" })).toBe("uncrawled");
    expect(r({ verdict: "NEUTRAL", coverageState: "Duplicate without user-selected canonical", lastCrawlTime: "x" })).toBe("canonical");
    expect(r({ verdict: "NEUTRAL", coverageState: "Crawled - currently not indexed", lastCrawlTime: "x" })).toBe("crawled");
    expect(readInspection({}, u)).toBe("uncrawled");
  });
  it("Bing은 확인된 사이트의 가장 새 숫자를 읽는다", async () => {
    const sites = { d: [{ Url: "http://shop.example.com/", IsVerified: true }, { Url: "https://shop.example.com/", IsVerified: true }, { Url: "https://mine.com/", IsVerified: true }] };
    expect(await bingSite("t", SITE, async () => J(sites))).toBe("https://shop.example.com/");
    expect(await bingSite("t", SITE, async () => J({ d: [{ Url: SITE, IsVerified: false }] }))).toBeNull();
    const stats = await bingStats("t", SITE, async (url) => {
      expect(url).toBe("https://www.bing.com/webmaster/api.svc/json/GetCrawlStats?siteUrl=https%3A%2F%2Fshop.example.com%2F");
      return J({ d: [{ Date: "/Date(1797231600000-0700)/", InIndex: 30, BlockedByRobotsTxt: 1, CrawlErrors: 2 }, { Date: "/Date(1796972400000-0700)/", InIndex: 12 }] });
    });
    expect(stats).toEqual({ date: "2026-12-14", inIndex: 30, robots: 1, errors: 2 });
    expect(await bingStats("t", SITE, async () => J({ d: [] }))).toBeNull();
  });
  it("연결 해제가 안 돼도 멈추지 않는다", async () => {
    expect(await revokeGoogle("t", async (url, init) => (expect([url, String(init?.body)]).toEqual(["https://oauth2.googleapis.com/revoke", "token=t"]), J({})))).toBe(true);
    expect(await revokeGoogle("t", () => Promise.reject(new Error("x")))).toBe(false);
  });
});

describe("사이트맵", () => {
  const xml = (urls: string[]) => `<?xml version="1.0"?><urlset>${urls.map((u) => `<url><loc>${u}</loc></url>`).join("")}</urlset>`;
  const gz = async (s: string) => new Response(new Response(s).body!.pipeThrough(new CompressionStream("gzip") as never)).arrayBuffer();
  it("묶음, 압축, 글자 바꿈을 따라가고 겹친 주소는 한 번만 센다", async () => {
    const zipped = await gz(xml(["https://shop.example.com/c"]));
    const files: Record<string, () => Response> = {
      "https://shop.example.com/robots.txt": () => new Response("User-agent: *\nSitemap: https://shop.example.com/index.xml\nSitemap: http://127.0.0.1/x.xml"),
      "https://shop.example.com/index.xml": () => new Response("<sitemapindex><sitemap><loc>https://shop.example.com/a.xml</loc></sitemap><sitemap><loc><![CDATA[https://shop.example.com/b.xml.gz]]></loc></sitemap><sitemap><loc>https://shop.example.com/index.xml</loc></sitemap></sitemapindex>"),
      "https://shop.example.com/a.xml": () => new Response(xml(["https://shop.example.com/a?x=1&amp;y=2", "https://shop.example.com/c", "엉뚱한 글"])),
      "https://shop.example.com/b.xml.gz": () => new Response(zipped),
    };
    const opened: string[] = [];
    const got = await sitemapUrls(SITE, async (u) => (opened.push(u), files[u]?.() ?? new Response("", { status: 404 })));
    expect(got.sort()).toEqual(["https://shop.example.com/a?x=1&y=2", "https://shop.example.com/c"]);
    expect(opened.filter((u) => u.includes("127.0.0.1"))).toEqual([]);
    expect(opened.filter((u) => u.endsWith("index.xml")).length).toBe(1);
  });
  it("많으면 고르게 뽑는다", () => {
    const s = spread(Array.from({ length: 1000 }, (_, i) => i), 300);
    expect([s.length, s[0], new Set(s).size, s[299]! > 990]).toEqual([300, 0, 300, true]);
    expect(spread([1, 2], 300)).toEqual([1, 2]);
  });
});

describe("등록된 수 세기", () => {
  const site = (n: number) => async (u: string) => (u.endsWith("/sitemap.xml") ? new Response(`<urlset>${Array.from({ length: n }, (_, i) => `<url><loc>${SITE}p${i}</loc></url>`).join("")}</urlset>`) : new Response("", { status: 404 }));
  const mine = J({ siteEntry: [{ siteUrl: SITE, permissionLevel: "siteOwner" }, { siteUrl: "https://secret-other.com/", permissionLevel: "siteOwner" }] });
  const api = (judge: (url: string) => Response) => async (u: string, init?: RequestInit) => (u.endsWith("/sites") ? mine.clone() : judge(JSON.parse(String(init?.body)).inspectionUrl));

  it("묶음으로 나눠 세고, 다른 사이트 이름과 토큰은 남기지 않는다", async () => {
    const l = await link(), seen: string[] = [];
    const a = api((u) => (seen.push(u), J(status(Number(u.split("/p")[1]) % 5 ? { verdict: "PASS" } : { verdict: "NEUTRAL", coverageState: "Discovered - currently not indexed" }))));
    const g = await beginGoogle(ctx.env.DB, await l.get(), "token-secret", a, site(60));
    expect([g.state, g.total, g.picked, g.owner, g.sitemap]).toEqual(["reading", 60, 60, true, true]);
    expect(await stepGoogle(ctx.env.DB, await l.get(), "token-secret", a)).toEqual({ checked: CHUNK, picked: 60, done: false, idle: false });
    // 같은 때에 두 화면이 읽어도 한 번만 센다
    const now = await l.get();
    await Promise.all([stepGoogle(ctx.env.DB, now, "token-secret", a), stepGoogle(ctx.env.DB, now, "token-secret", a)]);
    expect((await l.get()).google?.checked).toBe(CHUNK * 2);
    expect((await stepGoogle(ctx.env.DB, await l.get(), "token-secret", a)).done).toBe(true);
    const r = await ctx.env.DB.prepare("SELECT * FROM search_links").all(), all = JSON.stringify(r.results);
    const end = (await l.get()).google!;
    expect([end.state, end.checked, end.indexed, end.failed, end.reasons]).toEqual(["done", 60, 48, 0, { uncrawled: 12 }]);
    expect(end.examples?.length).toBe(12);
    expect(end.urls).toBeUndefined();
    expect(all).not.toContain("secret-other");
    expect(all).not.toContain("token-secret");
  });
  it("사이트가 없거나 권한이 없거나 끊기면 그대로 적는다", async () => {
    const none = await link("https://nothing.example.org/");
    expect((await beginGoogle(ctx.env.DB, await none.get(), "t", api(() => J({})), site(3))).state).toBe("nosite");
    const l = await link();
    expect((await beginGoogle(ctx.env.DB, await l.get(), "t", async () => J({}, 403), site(3))).state).toBe("denied");
    await beginGoogle(ctx.env.DB, await l.get(), "t", api(() => J({})), site(3));
    expect((await stepGoogle(ctx.env.DB, await l.get(), null, api(() => J({})))).done).toBe(true);
    expect((await l.get()).google?.state).toBe("down");
  });
  it("Google이 바쁘면 그 앞까지만 세고 이어서 하고, 못 읽은 것은 따로 센다", async () => {
    const l = await link();
    let busy = true;
    const a = api((u) => (u.endsWith("/p2") && busy ? J({}, 429) : u.endsWith("/p1") ? J({}, 400) : J(status({ verdict: "PASS" }))));
    await beginGoogle(ctx.env.DB, await l.get(), "t", a, site(5));
    expect(await stepGoogle(ctx.env.DB, await l.get(), "t", a)).toEqual({ checked: 2, picked: 5, done: false, idle: true });
    expect(await stepGoogle(ctx.env.DB, await l.get(), "t", a)).toMatchObject({ checked: 2, idle: true });
    busy = false;
    expect((await stepGoogle(ctx.env.DB, await l.get(), "t", a)).done).toBe(true);
    expect((await l.get()).google).toMatchObject({ state: "done", checked: 5, indexed: 4, failed: 1 });
  });
  it("사이트맵이 없으면 첫 페이지만, 너무 많으면 상한까지만 확인한다", async () => {
    const l = await link();
    expect(await beginGoogle(ctx.env.DB, await l.get(), "t", api(() => J({})), async () => new Response("", { status: 404 }))).toMatchObject({ sitemap: false, total: 1, picked: 1, urls: [SITE] });
    expect(await beginGoogle(ctx.env.DB, await l.get(), "t", api(() => J({})), site(1200))).toMatchObject({ total: 1200, picked: MAX_URLS });
  });
  it("도메인 전체의 속성이어도 주문한 사이트의 주소만 확인한다", async () => {
    const l = await link(), host = new URL(SITE).hostname.replace(/^www\./, ""), root = host.split(".").slice(-2).join(".");
    const all = async (u: string) => (u.endsWith("/sites") ? J({ siteEntry: [{ siteUrl: `sc-domain:${root}`, permissionLevel: "siteOwner" }] }) : J({}));
    const map = async (u: string) => (u.endsWith("/sitemap.xml") ? new Response(`<urlset><url><loc>${SITE}a</loc></url><url><loc>https://www.${host}/b</loc></url><url><loc>https://secret.${root}/c</loc></url></urlset>`) : new Response("", { status: 404 }));
    expect((await beginGoogle(ctx.env.DB, await l.get(), "t", all, map)).urls!.sort()).toEqual([`${SITE}a`, `https://www.${host}/b`].sort());
  });
  it("Bing의 결과를 적고, 30일 뒤 지운다", async () => {
    const l = await link();
    const a = async (u: string) => J(u.includes("GetUserSites") ? { d: [{ Url: SITE, IsVerified: true }] } : { d: [{ Date: "/Date(1797231600000-0700)/", InIndex: 7 }] });
    expect(await readBing(ctx.env.DB, await l.get(), "t", a)).toMatchObject({ state: "done", inIndex: 7 });
    expect((await l.get()).bing?.inIndex).toBe(7);
    const later = new Date(Date.now() + 30 * 864e5 + 1000);
    expect(await loadSearchLink(ctx.env.DB, l.token, later)).toBeNull();
    await cleanupSearchLinks(ctx.env.DB, later);
    expect(await loadSearchLink(ctx.env.DB, l.token)).toBeNull();
  });
});

describe("서버가 이어서 읽기", () => {
  // 12/17 대표 결정: 폰에서 페이지를 켜 두라고 할 수 없어서, 고객이 허락하고 돌아오면 서버가 끝까지 읽는다
  const e = (o: object = {}) => ({ ...ctx.env, ...KEYS, ...o }) as Env;
  const map = (n: number) => async (u: string) => (u.endsWith("/sitemap.xml") ? new Response(`<urlset>${Array.from({ length: n }, (_, i) => `<url><loc>${SITE}p${i}</loc></url>`).join("")}</urlset>`) : new Response("", { status: 404 }));
  const api = (calls: string[], judge = () => J(status({ verdict: "PASS" }))) => async (u: string) => (calls.push(u), u.endsWith("/revoke") ? new Response("") : u.endsWith("/sites") ? J({ siteEntry: [{ siteUrl: SITE, permissionLevel: "siteOwner" }] }) : judge());
  const REVOKE = "https://oauth2.googleapis.com/revoke";

  it("한 묶음씩 이어서 읽고, 다 읽으면 토큰을 지우고 Google 연결을 해제한다", async () => {
    const l = await link(), calls: string[] = [], a = api(calls), first = await l.get();
    await beginGoogle(ctx.env.DB, first, "tok-secret", a, map(60));
    const job: ReadJob = { id: first.id, key: await hold(e(), first.id, "tok-secret"), until: Date.now() + READ_FOR };
    expect(job.key).not.toContain("tok-secret");
    const waits: number[] = [];
    for (let w = (await readStep(e(), job, a)).wait; w !== null; w = (await readStep(e(), job, a)).wait) waits.push(w);
    expect(waits).toEqual([0, 0]);
    expect((await l.get()).google).toMatchObject({ state: "done", checked: 60, indexed: 60, revoked: true });
    expect(calls.filter((u) => u === REVOKE).length).toBe(1);
    expect(JSON.stringify((await ctx.env.DB.prepare("SELECT * FROM search_links").all()).results)).not.toContain("tok-secret");
    // 끝난 뒤 다시 불려도 Google에 묻지 않는다
    calls.length = 0;
    expect(await readStep(e(), job, a)).toEqual({ wait: null, why: "not-reading:done" });
    expect(calls.filter((u) => u !== REVOKE)).toEqual([]);
  });
  it("Google이 바쁘면 쉬었다가 다시 한다", async () => {
    const l = await link(), a = api([], () => J({}, 429)), first = await l.get();
    await beginGoogle(ctx.env.DB, first, "t", a, map(5));
    expect(await readStep(e(), { id: first.id, key: await hold(e(), first.id, "t"), until: Date.now() + READ_FOR }, a)).toEqual({ wait: 15_000, why: "busy:0/5" });
    expect((await l.get()).google).toMatchObject({ state: "reading", checked: 0 });
  });
  it("55분이 지나거나 토큰을 풀 수 없으면 끊긴 것으로 적고 멈춘다", async () => {
    const l = await link(), calls: string[] = [], a = api(calls), id = (await l.get()).id;
    await beginGoogle(ctx.env.DB, await l.get(), "t", a, map(5));
    expect(await readStep(e(), { id, key: await hold(e(), id, "t"), until: Date.now() - 1 }, a)).toEqual({ wait: null, why: "too-long" });
    expect([(await l.get()).google?.state, calls.includes(REVOKE)]).toEqual(["down", true]);
    await beginGoogle(ctx.env.DB, await l.get(), "t", a, map(5));
    expect(await readStep(e(), { id, key: await hold(e(), "other-link", "t"), until: Date.now() + READ_FOR }, a)).toEqual({ wait: null, why: "no-token" });
    expect((await l.get()).google?.state).toBe("down");
    expect(await startReading(e({ SEARCH_READER: undefined }), id, "t")).toBe(false);
  });
  it("읽기 장치는 일감 하나만 두고, 다시 연결하면 새 일감으로 바꾸고, 끝나면 모두 지운다", async () => {
    const store = new Map<string, unknown>();
    let alarm: number | null = null;
    const state = { storage: { get: async (k: string) => store.get(k), put: async (k: string, v: unknown) => void store.set(k, v), delete: async (k: string) => store.delete(k), setAlarm: async (t: number) => void (alarm = t), getAlarm: async () => alarm } } as unknown as DurableObjectState;
    // 내 PC의 지어낸 Google로(바깥에 묻지 않음)
    const fake = e({ SEARCH_LINK: "fake", PUBLIC_BASE_URL: "http://localhost:8798" }), reader = new SearchReader(state, fake);
    const l = await link(), id = (await l.get()).id;
    await beginGoogle(ctx.env.DB, await l.get(), "fake", api([]), map(30));
    const start = (key: string) => reader.fetch(new Request("https://search-reader/start", { method: "POST", body: JSON.stringify({ id, key, until: Date.now() + READ_FOR }) }));
    expect((await start(await hold(fake, id, "fake"))).status).toBe(200);
    const k2 = await hold(fake, id, "fake");
    await start(k2);
    expect([(store.get("job") as ReadJob).key, typeof alarm]).toEqual([k2, "number"]);
    for (let i = 0; i < 10 && store.has("job"); i++) (alarm = null), await reader.alarm();
    // 토큰은 지우고, 마지막 상태(토큰 없음)만 남긴다
    expect([store.has("job"), (await l.get()).google?.state, (store.get("last") as { what: string }).what]).toEqual([false, "done", "end:30/30"]);
    expect(JSON.stringify([...store.values()])).not.toContain("fake");
    // 페이지가 물으면 일감이 없다고 답한다. 일감이 있는데 알람이 빠졌으면 다시 건다
    const poke = async () => (await reader.fetch(new Request("https://search-reader/poke", { method: "POST" }))).json();
    expect(await poke()).toMatchObject({ job: false, alarm: false });
    await start(await hold(fake, id, "fake"));
    alarm = null;
    expect(await poke()).toMatchObject({ job: true, alarm: true });
    expect(typeof alarm).toBe("number");
    expect((await reader.fetch(new Request("https://search-reader/other"))).status).toBe(404);
  });
});

describe("주소와 화면", () => {
  const exec = { waitUntil: () => undefined, passThroughOnException: () => undefined } as never;
  const env = (o: object = {}) => ({ ...ctx.env, NEW_DESIGN: "2", SEARCH_LINK: "1", PUBLIC_BASE_URL: "https://makerindex.dev", ...KEYS, ...o }) as Env;
  const open = (e: Env, path: string, init?: RequestInit) => app.fetch(new Request(`https://makerindex.dev${path}`, init), e, exec);

  it("토큰은 같은 링크에서만, 우리 열쇠로만 풀린다", async () => {
    const v = await hold(env(), "link-a", "tok-비밀");
    expect(v).not.toContain("tok");
    expect(await unhold(env(), "link-a", v)).toBe("tok-비밀");
    expect(await unhold(env(), "link-b", v)).toBeNull();
    expect(await unhold(env({ GOOGLE_CLIENT_SECRET: "다른 값" }), "link-a", v)).toBeNull();
    for (const bad of [undefined, "", "a", "a.b", "!.!"]) expect(await unhold(env(), "link-a", bad)).toBeNull();
  });
  it("꺼져 있거나 값이 모자라면 주소가 없다", async () => {
    const l = await link();
    expect(searchReady(env({ BING_CLIENT_ID: "" }))).toBe(false);
    expect(searchReady(env({ SEARCH_LINK: "fake" }))).toBe(false);
    for (const path of [`/audit/connect/${l.token}`, `/audit/connect/${l.token}/google`, "/auth/google/callback?code=x"]) expect((await open(env({ SEARCH_LINK: undefined }), path)).status).toBe(404);
    expect((await open(env(), "/audit/connect/aaaaaaaaaaaaaaaaaaaaaaaaaaaa")).status).toBe(404);
  });
  it("화면에서 「준비 중」을 없앴으면 실제 연결도 켜져 있다", async () => {
    // 켜는 순서 2-2: 연결을 먼저 켜고 대표가 자기 사이트로 확인한 뒤에 「준비 중」을 없앤다.
    // 그동안 연결 링크는 관리 화면에서 대표만 만들 수 있어서 고객은 쓸 수 없다
    const toml = await readFile("wrangler.toml", "utf8");
    const on = /^SEARCH_LINK\s*=\s*"1"/m.test(toml.slice(toml.indexOf("[env.production]")));
    if (SEARCH_CHECK.open) expect(on).toBe(true);
    else expect(typeof on).toBe("boolean");
  });
  it("공개한 뒤에는 요금·조사 소개·샘플·무료 점검·처리방침에 Google·Bing 「준비 중」이 없다", async () => {
    if (!SEARCH_CHECK.open) return;
    const paths = ["/ko/pricing", "/pricing", "/ko/audit", "/audit", "/ko/audit/sample", "/audit/sample", "/ko/privacy", "/privacy", "/ko/makers/check", "/makers/check"];
    const text: Record<string, string> = {};
    for (const p of paths) {
      const r = await open(env(), p);
      expect(r.status, p).toBe(200);
      text[p] = await r.text();
      expect(text[p], p).not.toMatch(/등록 페이지 수\(준비 중\)|페이지 수 확인은 준비 중|페이지 수를 보는 기능은 아직 준비 중|in Google and Bing \(coming later\)|Google and Bing hold is coming later|that feature is coming later|Google and Bing have indexed is coming later/);
    }
    expect(text["/ko/audit/sample"]).toContain("관리 도구를 연결했을 때만 리포트에 나와요");
    expect(text["/audit/sample"]).toContain("only if you connect Google Search Console or Bing Webmaster Tools");
    expect(text["/ko/audit"]).toContain("Google·Bing의 관리 도구를 연결하면 등록된 페이지 수도 세어 드려요");
    expect(text["/ko/privacy"]).toContain("주소·이유만 저장합니다");
    expect(text["/privacy"]).toContain("for an hour at most");
  });
  it("읽는 동안 페이지는 진행 상황만 묻고, 닫아도 된다고 알려 준다", async () => {
    const l = await link(), id = (await l.get()).id, now = new Date().toISOString();
    await ctx.env.DB.prepare("UPDATE search_links SET google = ?, google_pos = 5 WHERE id = ?").bind(JSON.stringify({ state: "reading", at: now, checked: 5, picked: 10, property: SITE, urls: [] }), id).run();
    const page = await (await open(env(), `/ko/audit/connect/${l.token}`)).text();
    expect(page).toContain("이 페이지를 닫아도 계속 읽어요");
    expect(page).not.toContain("열어 두세요");
    const en = await (await open(env(), `/audit/connect/${l.token}`)).text();
    expect(en).toContain("You can close this page.");
    const next = await open(env(), `/ko/audit/connect/${l.token}/next`, { method: "POST" });
    expect([next.status, await next.json()]).toEqual([200, { checked: 5, picked: 10, done: false }]);
    expect((await l.get()).google).toMatchObject({ state: "reading", checked: 5 });
    // 서버가 멈춘 채 1시간이 넘으면 끊긴 것으로 보여 준다
    await ctx.env.DB.prepare("UPDATE search_links SET google = ? WHERE id = ?").bind(JSON.stringify({ state: "reading", at: new Date(Date.now() - 2 * 3600e3).toISOString(), checked: 5, picked: 10 }), id).run();
    expect(await (await open(env(), `/ko/audit/connect/${l.token}/next`, { method: "POST" })).json()).toMatchObject({ done: true });
    expect(await (await open(env(), `/ko/audit/connect/${l.token}`)).text()).toContain("읽는 도중에 연결이 끊겼어요");
  });
  it("관리자만 링크를 만든다", async () => {
    const r = await open(env(), "/admin/search-links", { method: "POST", headers: { origin: "https://makerindex.dev", "content-type": "application/x-www-form-urlencoded" }, body: "label=a&site=example.com&lang=ko" });
    expect([301, 302, 303, 403, 404]).toContain(r.status);
    expect(await r.text()).not.toContain("/audit/connect/");
  });
  it("고객 페이지에서 로그인 화면으로 보내고, 돌아온 값이 다르면 받지 않는다", async () => {
    const l = await link(), page = await open(env(), `/ko/audit/connect/${l.token}`), text = await page.text();
    expect([page.status, page.headers.get("x-robots-tag"), page.headers.get("cache-control")]).toEqual([200, "noindex", "no-store"]);
    expect(text).toContain("shop.example.com");
    expect(text).toContain(`href="/ko/audit/connect/${l.token}/google"`);
    expect(text).not.toContain("시험 주문");
    const go = await open(env(), `/ko/audit/connect/${l.token}/google`), to = new URL(go.headers.get("location")!), cookie = go.headers.get("set-cookie")!;
    expect([go.status, to.host, to.searchParams.get("redirect_uri")]).toEqual([302, "accounts.google.com", "https://makerindex.dev/auth/google/callback"]);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Path=\/auth/);
    const state = to.searchParams.get("state")!, jar = cookie.split(";")[0]!;
    expect((await open(env(), "/auth/google/callback?code=x&state=wrong", { headers: { cookie: jar } })).status).toBe(400);
    // 시작한 브라우저가 아니면(쿠키 없음) 글자 파일이 아니라 다시 여는 방법을 알려 주는 페이지
    const lost = await open(env(), `/auth/google/callback?code=x&state=${to.searchParams.get("state")}`, { headers: { "accept-language": "ko-KR,ko;q=0.9" } });
    expect([lost.status, lost.headers.get("content-type")?.startsWith("text/html")]).toEqual([400, true]);
    // 어느 링크인지는 state 뒤의 암호로 알아서, 이 브라우저에서 다시 열 버튼을 준다(연결은 잇지 않음)
    const lostHtml = await lost.text();
    expect(lostHtml).toContain(`href="/ko/audit/connect/${l.token}"`);
    expect(lostHtml).toContain("연결 페이지 다시 열기");
    expect(lostHtml).toContain("확인 번호: GN");
    expect(to.searchParams.get("state")).not.toContain(l.token);
    // 알 수 없는 state면 버튼 없이 받은 링크를 다시 열라고 한다
    const odd = await (await open(env(), "/auth/google/callback?code=x&state=abc.def.ghi", { headers: { "accept-language": "ko" } })).text();
    expect([odd.includes("Safari나 Chrome 같은 브라우저에 붙여 넣어"), odd.includes("/audit/connect/")]).toEqual([true, false]);
    expect((await open(env(), `/auth/google/callback?code=x&state=${state}`)).status).toBe(400);
    expect((await open(env(), `/auth/bing/callback?code=x&state=${state}`, { headers: { cookie: jar } })).status).toBe(400);
    const no = await open(env(), `/auth/google/callback?error=access_denied&state=${state}`, { headers: { cookie: jar } });
    expect([no.status, no.headers.get("location")]).toEqual([303, `/ko/audit/connect/${l.token}`]);
    expect(await (await open(env(), `/ko/audit/connect/${l.token}`)).text()).toContain("보기 권한을 받지 못했어요");
    // Bing은 오류일 때 state 없이 돌아온다(12/17 실제: error=invalid_scope). 이 브라우저의 쿠키가 있으면 실패로 적고 연결 페이지로
    const goB = await open(env(), `/ko/audit/connect/${l.token}/bing`), jarB = goB.headers.get("set-cookie")!.split(";")[0]!;
    expect((await open(env(), "/auth/bing/callback?error=invalid_scope")).status).toBe(400);
    const bad = await open(env(), "/auth/bing/callback?error=invalid_scope&error_description=x", { headers: { cookie: jarB } });
    expect([bad.status, bad.headers.get("location")]).toEqual([303, `/ko/audit/connect/${l.token}`]);
    expect(await (await open(env(), `/ko/audit/connect/${l.token}`)).text()).toContain("읽는 도중에 연결이 끊겼어요");
  });
  it("읽은 결과를 두 언어로 보인다", async () => {
    const l = await link();
    await ctx.env.DB.prepare("UPDATE search_links SET google = ?, bing = ? WHERE label = '시험 주문'").bind(
      JSON.stringify({ state: "done", at: "2026-12-16T16:30:00Z", owner: true, sitemap: true, total: 1200, picked: 300, checked: 300, indexed: 250, failed: 1, reasons: { uncrawled: 49 }, examples: [{ url: `${SITE}<b>`, why: "uncrawled" }], revoked: true }),
      JSON.stringify({ state: "done", at: "2026-12-16T00:00:00Z", date: "2026-12-14", inIndex: 210, robots: 0, errors: 3 }),
    ).run();
    const ko = await (await open(env(), `/ko/audit/connect/${l.token}`)).text(), en = await (await open(env(), `/audit/connect/${l.token}`)).text();
    for (const s of ["299개 중 <b>250개</b>가 등록됐어요", "1,200개 중 300개를 고르게", "아직 읽지 않았어요", "Google 연결을 해제했어요", "2026년 12월 14일", "2026년 12월 17일 · 다 읽고"]) expect(ko).toContain(s);
    for (const s of ["<b>250</b> of 299 pages are indexed", "Not read yet", "Dec 14, 2026", "Dec 16, 2026", "3 crawl errors."]) expect(en).toContain(s);
    expect(ko).not.toContain(`${SITE}<b>`);
  });
});
