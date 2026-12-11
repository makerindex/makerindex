// 7단계 시험: 효과 숫자 세기(AI가 페이지를 읽은 횟수)·효과 화면·AI용 효과 API
// 이 파일만의 주인·도구·에이전트를 만들고 끝나면 지운다(다른 시험의 숫자를 건드리지 않게).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSession } from "../src/db/owners";
import { aiVisitKind, isAiVisit, toolStats } from "../src/db/stats";
import { sha256Hex } from "../src/lib/crypto";
import { utcDay } from "../src/lib/time";
import { BASE, startApp } from "./helpers";

const OWNER = "own_test_stats000000000";
const KEY = `mi_live_StatsTestKey${"0".repeat(20)}`;
const PAUSED_KEY = `mi_live_StatsPausedKey${"1".repeat(18)}`;
const T1 = "tool_test_stats_0000001"; // 숫자가 있는 공개 도구
const T2 = "tool_test_stats_0000002"; // 숫자 없는 공개 도구
const T3 = "tool_test_stats_0000003"; // 승인 대기
let ctx: Awaited<ReturnType<typeof startApp>>;
let cookie = "";

const DAY = 24 * 3600 * 1000;
const daysAgo = (n: number) => utcDay(new Date(Date.now() - n * DAY));

async function addTool(id: string, slug: string, name: string, status: string) {
  await ctx.env.DB.prepare(
    `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, status, owner_id, publish_method, source, created_at, updated_at)
     VALUES (?, ?, ?, 'A tagline long enough for tests.', 'Does a thing for the stats test, nothing more.', 'People running tests.', 'web', ?, ?, ?, ?, 'key', 'agent', ?, ?)`,
  )
    .bind(id, slug, name, `https://example.com/${slug}`, `example.com/${slug}`, status, OWNER, `${daysAgo(120)}T00:00:00.000Z`, `${daysAgo(1)}T00:00:00.000Z`)
    .run();
}

async function cleanup() {
  const db = ctx.env.DB;
  await db.batch([
    db.prepare("DELETE FROM daily_stats WHERE tool_id LIKE 'tool_test_stats_%'"),
    db.prepare("DELETE FROM search_events WHERE tool_id LIKE 'tool_test_stats_%'"),
    db.prepare("DELETE FROM tools WHERE id LIKE 'tool_test_stats_%'"),
    db.prepare("DELETE FROM sessions WHERE owner_id = ?").bind(OWNER),
    db.prepare("DELETE FROM agents WHERE owner_id = ?").bind(OWNER),
    db.prepare("DELETE FROM owners WHERE id = ?").bind(OWNER),
  ]);
}

beforeAll(async () => {
  ctx = await startApp();
  await cleanup();
  const db = ctx.env.DB;
  const now = new Date().toISOString();
  await db
    .prepare("INSERT INTO owners (id, display_name, github_id, github_login, status, created_at) VALUES (?, 'Stats Tester', 'stats-test-1', 'stats-tester', 'active', ?)")
    .bind(OWNER, now)
    .run();
  for (const [id, key, status] of [
    ["agt_test_stats_active", KEY, "active"],
    ["agt_test_stats_paused", PAUSED_KEY, "paused"],
  ] as const) {
    await db
      .prepare("INSERT INTO agents (id, owner_id, name, key_hash, key_prefix, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(id, OWNER, id, await sha256Hex(key), key.slice(0, 12), status, now)
      .run();
  }
  await addTool(T1, "stats-tool-one", "StatsToolOne", "published");
  await addTool(T2, "stats-tool-two", "StatsToolTwo", "published");
  await addTool(T3, "stats-tool-three", "StatsToolThree", "pending");
  const stat = db.prepare("INSERT INTO daily_stats (tool_id, day, search_appear, detail_views, page_ai_reads, outbound_clicks) VALUES (?, ?, ?, ?, ?, ?)");
  const q = db.prepare("INSERT INTO search_events (day, tool_id, query, count) VALUES (?, ?, ?, ?)");
  await db.batch([
    stat.bind(T1, daysAgo(0), 5, 2, 1, 1),
    stat.bind(T1, daysAgo(10), 3, 1, 0, 0),
    stat.bind(T1, daysAgo(40), 7, 0, 0, 2), // 30일 기준 「이전 30일」에 들어간다
    stat.bind(T1, daysAgo(100), 4, 0, 0, 0), // 「전체」에만
    q.bind(daysAgo(0), T1, "alert me when my pc freezes", 4),
    q.bind(daysAgo(10), T1, "alert me when my pc freezes", 1),
    q.bind(daysAgo(10), T1, "rare phrase", 1),
    q.bind(daysAgo(0), T1, "another rare phrase", 2),
  ]);
  const { token } = await createSession(db, OWNER, "github");
  cookie = `mi_session=${token}`;
});
afterAll(async () => {
  if (ctx) await cleanup();
  await ctx?.dispose();
});

const get = (path: string, headers: Record<string, string> = {}) => ctx.fetchApp(path, { headers, redirect: "manual" });
const reads = async (id: string) =>
  (await ctx.env.DB.prepare("SELECT COALESCE(SUM(page_ai_reads), 0) AS n FROM daily_stats WHERE tool_id = ?").bind(id).first<{ n: number }>())?.n ?? 0;

describe("AI가 페이지를 읽은 횟수", () => {
  const u = (q = "") => new URL(`${BASE}/tools/x${q}`);
  it("AI 봇·AI 답변 링크·utm만 센다", () => {
    expect(isAiVisit("Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)", undefined, u())).toBe(true);
    expect(isAiVisit("Claude-User/1.0", undefined, u())).toBe(true);
    expect(isAiVisit("Mozilla/5.0 Chrome/131", "https://chatgpt.com/", u())).toBe(true);
    expect(isAiVisit("Mozilla/5.0 Chrome/131", "https://www.perplexity.ai/search/abc", u())).toBe(true);
    expect(isAiVisit("Mozilla/5.0 Chrome/131", undefined, u("?utm_source=chatgpt.com"))).toBe(true);
    expect(isAiVisit("Mozilla/5.0 Chrome/131", "https://www.google.com/", u())).toBe(false);
    expect(isAiVisit("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", undefined, u())).toBe(false);
    expect(isAiVisit("Mozilla/5.0 Chrome/131", "not a url", u("?utm_source=newsletter"))).toBe(false);
  });

  it("공개 페이지에 AI가 오면 +1, 사람은 그대로", async () => {
    const before = await reads(T1);
    await get("/tools/stats-tool-one", { "user-agent": "Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)" });
    await get("/tools/stats-tool-one", { "user-agent": "Mozilla/5.0 Chrome/131", referer: "https://claude.ai/chat/1" });
    await get("/tools/stats-tool-one", { "user-agent": "Mozilla/5.0 Chrome/131", "accept-language": "en" });
    await ctx.settle();
    expect(await reads(T1)).toBe(before + 2);
    // 아래 숫자 시험이 흔들리지 않게 되돌린다
    await ctx.env.DB.prepare("UPDATE daily_stats SET page_ai_reads = page_ai_reads - 2 WHERE tool_id = ? AND day = ?").bind(T1, daysAgo(0)).run();
  });

  it("쓰임 숫자에 어느 AI 봇인지(이름만) 나눠 남긴다", async () => {
    expect(aiVisitKind("Mozilla/5.0 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)")).toBe("oai-searchbot");
    expect(aiVisitKind("Claude-User/1.0")).toBe("claude-user");
    expect(aiVisitKind("Mozilla/5.0 Chrome/131")).toBe("ai_link");
    const n = async (source: string) =>
      (
        await ctx.env.DB.prepare("SELECT COALESCE(SUM(count), 0) AS n FROM usage_daily WHERE channel = 'web' AND what = 'ai_read' AND source = ?").bind(source).first<{ n: number }>()
      )?.n ?? 0;
    const [bot, link] = [await n("perplexitybot"), await n("ai_link")];
    await get("/tools/stats-tool-one", { "user-agent": "Mozilla/5.0 (compatible; PerplexityBot/1.0)" });
    await get("/tools/stats-tool-one", { "user-agent": "Mozilla/5.0 Chrome/131", referer: "https://chatgpt.com/" });
    await ctx.settle();
    expect(await n("perplexitybot")).toBe(bot + 1);
    expect(await n("ai_link")).toBe(link + 1);
    await ctx.env.DB.prepare("UPDATE daily_stats SET page_ai_reads = page_ai_reads - 2 WHERE tool_id = ? AND day = ?").bind(T1, daysAgo(0)).run();
  });
});

describe("숫자 묶기", () => {
  it("30일: 합계·이전 30일·하루마다·검색 문구", async () => {
    const s = await toolStats(ctx.env.DB, { id: T1, created_at: `${daysAgo(120)}T00:00:00.000Z` }, "30d", utcDay());
    expect(s.totals).toEqual({ search_appearances: 8, detail_views: 3, ai_page_reads: 1, clicks_to_site: 1 });
    expect(s.previous).toEqual({ search_appearances: 7, detail_views: 0, ai_page_reads: 0, clicks_to_site: 2 });
    expect(s.daily).toHaveLength(30);
    expect(s.daily.at(-1)).toMatchObject({ day: utcDay(), search_appearances: 5 });
    expect(s.queries.shown).toEqual([{ query: "alert me when my pc freezes", appearances: 5 }]);
    expect(s.queries.other).toEqual({ queries: 2, appearances: 3, allBelowMin: true });
  });

  it("7일·전체", async () => {
    const tool = { id: T1, created_at: `${daysAgo(120)}T00:00:00.000Z` };
    const week = await toolStats(ctx.env.DB, tool, "7d", utcDay());
    expect(week.daily).toHaveLength(7);
    expect(week.totals.search_appearances).toBe(5);
    expect(week.previous?.search_appearances).toBe(3);
    const all = await toolStats(ctx.env.DB, tool, "all", utcDay());
    expect(all.previous).toBeNull();
    expect(all.from).toBe(daysAgo(120));
    expect(all.daily).toHaveLength(121);
    expect(all.totals.search_appearances).toBe(19);
  });
});

describe("효과 화면", () => {
  it("로그인 안 했으면 로그인으로(돌아올 곳 기억)", async () => {
    const res = await get("/ko/dashboard/tools/stats-tool-one/stats");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/auth/github?next=%2Fko%2Fdashboard%2Ftools%2Fstats-tool-one%2Fstats");
  });

  it("시안대로: 제목·기간·숫자 4개·그래프·검색 문구·셀 수 없는 것·AI용 주소", async () => {
    const res = await get("/ko/dashboard/tools/stats-tool-one/stats", { cookie });
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.text();
    expect(body).toContain("StatsToolOne 홍보 효과");
    expect(body).toContain("처음 몇 달은 0이 흔해요.");
    expect(body).toMatch(/aria-current="page">지난 30일</);
    expect(body).toContain("AI 도구 검색에 나온 횟수");
    expect(body).toContain("이전 30일 7번");
    expect(body).toContain("사이트로 넘어간 횟수");
    expect(body).toContain("하루마다 검색에 나온 횟수");
    expect((body.match(/data-tip="/g) ?? []).length).toBe(30);
    expect(body).toContain("지금은 무료 · 나중에 유료가 될 수 있어요");
    expect(body).toContain("alert me when my pc freezes");
    expect(body).not.toContain("rare phrase");
    expect(body).toContain("그 밖의 문구 2개 (각 3번 미만)");
    expect(body).toContain("셀 수 없는 것");
    expect(body).toContain("GET /api/v1/tools/stats-tool-one/stats");
    expect(body).not.toContain("아직은 모두 0이에요");
    // 주인 메뉴에서 「내 도구」가 지금 화면
    expect(body).toMatch(/aria-current="page">내 도구</);
  });

  it("기간 바꾸기·전체는 한 주씩", async () => {
    const week = await (await get("/dashboard/tools/stats-tool-one/stats?period=7d", { cookie })).text();
    expect(week).toMatch(/aria-current="page">Last 7 days</);
    expect(week).toContain("Previous 7 days: 3");
    const all = await (await get("/dashboard/tools/stats-tool-one/stats?period=all", { cookie })).text();
    expect(all).toContain("Times shown in search, per week");
    expect(all).toContain("Counted since");
  });

  it("숫자가 없으면 0 안내, 승인 전이면 공개 전 안내", async () => {
    const zero = await (await get("/ko/dashboard/tools/stats-tool-two/stats", { cookie })).text();
    expect(zero).toContain("아직은 모두 0이에요");
    expect(zero).not.toContain("어떤 검색에 나왔나요");
    const pending = await (await get("/ko/dashboard/tools/stats-tool-three/stats", { cookie })).text();
    expect(pending).toContain("아직 공개 전이에요");
  });

  it("남의 도구는 없는 것처럼", async () => {
    expect((await get("/ko/dashboard/tools/neverdownpc/stats", { cookie })).status).toBe(404);
  });

  it("대시보드 내 도구 표에서 효과 화면으로", async () => {
    const body = await (await get("/ko/dashboard", { cookie })).text();
    expect(body).toContain('href="/ko/dashboard/tools/stats-tool-one/stats"');
  });
});

describe("AI용 효과 API", () => {
  const api = (path: string, key?: string) => get(`/api/v1${path}`, key ? { authorization: `Bearer ${key}` } : {});

  it("키 없으면 401, 저장하지 않음", async () => {
    const res = await api("/tools/stats-tool-one/stats");
    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("주인 에이전트 키로 화면과 같은 숫자", async () => {
    const res = await api("/tools/stats-tool-one/stats", KEY);
    expect(res.status).toBe(200);
    const j = (await res.json()) as Record<string, any>;
    expect(j.tool).toMatchObject({ slug: "stats-tool-one", status: "published", page_url: `${BASE}/tools/stats-tool-one` });
    expect(j.period).toMatchObject({ name: "30d", to: utcDay(), timezone: "UTC" });
    expect(j.totals).toEqual({ search_appearances: 8, detail_views: 3, ai_page_reads: 1, clicks_to_site: 1 });
    expect(j.previous_period.search_appearances).toBe(7);
    expect(j.daily).toHaveLength(30);
    expect(j.queries.shown).toEqual([{ query: "alert me when my pc freezes", appearances: 5 }]);
    expect(j.queries.other).toEqual({ queries: 2, appearances: 3 });
    expect(j.not_counted).toHaveLength(2);
    expect(j.stats_page).toBe(`${BASE}/dashboard/tools/stats-tool-one/stats`);
  });

  it("전체는 숫자 있는 날만, 잘못된 기간은 400", async () => {
    const all = (await (await api("/tools/stats-tool-one/stats?period=all", KEY)).json()) as Record<string, any>;
    expect(all.previous_period).toBeNull();
    expect(all.daily).toHaveLength(4);
    expect((await api("/tools/stats-tool-one/stats?period=1y", KEY)).status).toBe(400);
  });

  it("남의 도구는 404, 멈춘 키는 403", async () => {
    expect((await api("/tools/neverdownpc/stats", KEY)).status).toBe(404);
    expect((await api("/tools/stats-tool-one/stats", PAUSED_KEY)).status).toBe(403);
  });
});
