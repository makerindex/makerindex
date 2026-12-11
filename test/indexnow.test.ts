// IndexNow: 키 파일, 바뀐 페이지 고르기, 보내기
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { INDEXNOW_KEY, canSubmit, changedUrls, submitIndexNow } from "../src/lib/indexnow";
import { startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
const U = Date.now().toString(36);

beforeAll(async () => {
  ctx = await startApp();
});
afterAll(async () => {
  await ctx?.dispose();
});

describe("IndexNow", () => {
  it("키 확인 파일을 그대로 돌려준다", async () => {
    const res = await ctx.fetchApp(`/${INDEXNOW_KEY}.txt`);
    expect(res.status).toBe(200);
    expect((await res.text()).trim()).toBe(INDEXNOW_KEY);
  });

  it("시험·내 PC 주소로는 보내지 않는다", async () => {
    expect(canSubmit("https://makerindex.dev")).toBe(true);
    for (const b of ["https://makerindex.test", "http://localhost:8799", "http://127.0.0.1:8799"]) expect(canSubmit(b)).toBe(false);
    let called = false;
    const r = await submitIndexNow("https://makerindex.test", ["https://makerindex.test/tools/x"], async () => {
      called = true;
      return new Response(null, { status: 200 });
    });
    expect(r.sent).toBe(0);
    expect(called).toBe(false);
  });

  it("최근에 공개된 도구만 영어·한국어 주소로 고르고, 한 번에 보낸다", async () => {
    const now = new Date().toISOString();
    const old = new Date(Date.now() - 3 * 864e5).toISOString();
    const ins = (key: string, at: string) =>
      ctx.env.DB.prepare(
        `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, status, publish_method, source, created_at, updated_at, published_at)
         VALUES (?, ?, ?, 'Indexnow sample tool for tests.', 'Indexnow sample tool for tests, nothing more.', 'Tests.', 'script', ?, ?, 'free', 'published', 'key', 'agent', ?, ?, ?)`,
      )
        .bind(`tool_inow${U}${key}`, `inow-${U}-${key}`, `Inow ${U} ${key}`, `https://inow-${U}-${key}.example.com/`, `inow-${U}-${key}.example.com`, at, at, at)
        .run();
    await ins("new", now);
    await ins("old", old);
    const since = new Date(Date.now() - 65 * 60_000).toISOString();
    const urls = await changedUrls(ctx.env.DB, "https://makerindex.dev", since);
    expect(urls).toContain(`https://makerindex.dev/tools/inow-${U}-new`);
    expect(urls).toContain(`https://makerindex.dev/ko/tools/inow-${U}-new`);
    expect(urls).toContain("https://makerindex.dev/ko");
    expect(urls.some((u) => u.includes(`inow-${U}-old`))).toBe(false);

    let body: { host: string; key: string; keyLocation: string; urlList: string[] } | undefined;
    const r = await submitIndexNow("https://makerindex.dev", [...urls, urls[0]!], async (_u, init) => {
      body = JSON.parse(String(init?.body));
      return new Response(null, { status: 202 });
    });
    expect(r.status).toBe(202);
    expect(body?.host).toBe("makerindex.dev");
    expect(body?.keyLocation).toBe(`https://makerindex.dev/${INDEXNOW_KEY}.txt`);
    expect(body?.urlList.length).toBe(new Set(urls).size);
  });
});
