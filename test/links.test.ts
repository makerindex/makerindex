// 링크 확인·오래된 기록 정리(예약 작업)
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkLinks, cleanup, linkAlive } from "../src/db/links";
import { nowIso } from "../src/lib/time";
import { startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
const U = Date.now().toString(36);

beforeAll(async () => {
  ctx = await startApp();
  await ctx.env.DB.prepare("UPDATE tools SET link_checked_at = ? WHERE link_checked_at IS NULL OR link_checked_at < ?").bind(nowIso(), nowIso()).run();
  for (const [i, host] of ["ok", "dead"].entries()) {
    await ctx.env.DB.prepare(
      `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, status, publish_method, source, created_at, updated_at, published_at)
       VALUES (?, ?, 'Link test', 'Tests the weekly link check.', 'Tests the weekly link check for tools.', 'Tests.', 'script', ?, ?, 'free', 'published', 'key', 'agent', ?, ?, ?)`,
    )
      .bind(`tool_linktest${U}${i}`, `link-test-${U}-${host}`, `https://${host}-${U}.example.com/`, `${host}-${U}.example.com`, nowIso(), nowIso(), nowIso())
      .run();
  }
});
afterAll(async () => {
  await ctx.env.DB.prepare("DELETE FROM tools WHERE id LIKE 'tool_linktest%'").run();
  await ctx?.dispose();
});

describe("링크 확인", () => {
  it("살아 있음: 2xx·3xx, 봇 막음(403·429)도 살아 있는 것으로", async () => {
    const f = (status: number) => async () => new Response(null, { status });
    expect(await linkAlive("https://x.example.com", f(200))).toBe(true);
    expect(await linkAlive("https://x.example.com", f(403))).toBe(true);
    expect(await linkAlive("https://x.example.com", f(404))).toBe(false);
    expect(await linkAlive("https://x.example.com", f(503))).toBe(false);
    expect(await linkAlive("https://x.example.com", async () => { throw new Error("dns"); })).toBe(false);
  });

  it("확인 안 한 도구부터 열어 보고 결과를 남긴다", async () => {
    const fetcher = async (url: string) => new Response(null, { status: url.includes("dead-") ? 404 : 200 });
    const r = await checkLinks(ctx.env.DB, 20, fetcher);
    expect(r).toEqual({ checked: 2, broken: 1 });
    const rows = await ctx.env.DB.prepare("SELECT slug, link_ok_at, link_fail_since FROM tools WHERE id LIKE 'tool_linktest%' ORDER BY slug").all<{ slug: string; link_ok_at: string | null; link_fail_since: string | null }>();
    const dead = rows.results.find((x) => x.slug.endsWith("dead"))!;
    const ok = rows.results.find((x) => x.slug.endsWith("ok"))!;
    expect(dead.link_fail_since).not.toBeNull();
    expect(dead.link_ok_at).toBeNull();
    expect(ok.link_ok_at).not.toBeNull();
    // 일주일 안에는 다시 열지 않는다
    expect((await checkLinks(ctx.env.DB, 20, fetcher)).checked).toBe(0);
  });

  it("정리: 7일 지난 한도 기록을 지운다", async () => {
    await ctx.env.DB.prepare("INSERT OR REPLACE INTO repo_quota (key, day, count) VALUES (?, '2020-01-01', 1)").bind(`report:test${U}`).run();
    await cleanup(ctx.env.DB);
    expect(await ctx.env.DB.prepare("SELECT 1 FROM repo_quota WHERE key = ?").bind(`report:test${U}`).first()).toBeNull();
  });
});
