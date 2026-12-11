// 효과 숫자 세기(PLAN.md 18장). 누가 물었는지는 남기지 않고, 도구별·날짜별 횟수와 정리한 검색 문구만 남긴다.

/** 검색 문구 정리: 소문자, 공백 하나, 100자까지. 이메일·긴 숫자처럼 사람을 알아볼 수 있는 조각은 지운다 */
export function normalizeQuery(q: string): string {
  return q
    .toLowerCase()
    .replace(/[^\s@]+@[^\s@]+/g, " ")
    .replace(/\d{6,}/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

/** 도구 찾기 MCP 검색 결과에 나온 도구들: 「나온 횟수」 +1, 검색 문구별 횟수 +1 */
export async function recordSearchAppearances(db: D1Database, slugs: string[], query: string, day: string): Promise<void> {
  if (slugs.length === 0) return;
  const q = normalizeQuery(query);
  const statements = slugs.flatMap((slug) => {
    const list = [
      db
        .prepare(
          `INSERT INTO daily_stats (tool_id, day, search_appear) SELECT id, ?, 1 FROM tools WHERE slug = ? AND status = 'published'
           ON CONFLICT (tool_id, day) DO UPDATE SET search_appear = search_appear + 1`,
        )
        .bind(day, slug),
    ];
    if (q) {
      list.push(
        db
          .prepare(
            `INSERT INTO search_events (day, tool_id, query, count) SELECT ?, id, ?, 1 FROM tools WHERE slug = ? AND status = 'published'
             ON CONFLICT (day, tool_id, query) DO UPDATE SET count = count + 1`,
          )
          .bind(day, q, slug),
      );
    }
    return list;
  });
  await db.batch(statements);
}

/** 결과가 0개였던 검색: 문구·출처·날짜별 횟수 +1(누가 찾았는지는 안 남김). 첫 쪽 검색만 부른다 */
export async function recordEmptySearch(
  db: D1Database,
  source: "mcp" | "api" | "web",
  query: string,
  filtered: boolean,
  day: string,
): Promise<void> {
  const q = normalizeQuery(query);
  if (!q) return;
  await db
    .prepare(
      `INSERT INTO empty_searches (day, source, filtered, query, count) VALUES (?, ?, ?, ?, 1)
       ON CONFLICT (day, source, filtered, query) DO UPDATE SET count = count + 1`,
    )
    .bind(day, source, filtered ? 1 : 0, q)
    .run();
}

/** 지난 며칠 동안 결과가 0개였던 검색 문구(많은 순) */
export async function emptySearchSummary(db: D1Database, sinceDay: string, limit = 50) {
  const { results } = await db
    .prepare(
      "SELECT query, source, filtered, SUM(count) AS n FROM empty_searches WHERE day >= ? GROUP BY query, source, filtered ORDER BY n DESC, query LIMIT ?",
    )
    .bind(sinceDay, limit)
    .all<{ query: string; source: string; filtered: number; n: number }>();
  return results;
}

/** AI가 도구 하나의 자세한 정보를 가져갔을 때: 「자세히 본 횟수」 +1 */
export async function recordDetailView(db: D1Database, slug: string, day: string): Promise<void> {
  await db
    .prepare(
      `INSERT INTO daily_stats (tool_id, day, detail_views) SELECT id, ?, 1 FROM tools WHERE slug = ? AND status = 'published'
       ON CONFLICT (tool_id, day) DO UPDATE SET detail_views = detail_views + 1`,
    )
    .bind(day, slug)
    .run();
}

// ── AI가 공개 페이지를 읽은 횟수(PLAN.md 18장 셋째 숫자) ──

// 이름을 밝히고 오는 AI 봇·AI 답변 도구. 흔한 검색엔진 봇(Googlebot 등)은 넣지 않는다
const AI_AGENT_UA =
  /\b(GPTBot|ChatGPT-User|OAI-SearchBot|ClaudeBot|Claude-User|Claude-SearchBot|anthropic-ai|PerplexityBot|Perplexity-User|Google-CloudVertexBot|Gemini-Deep-Research|meta-externalagent|meta-externalfetcher|Amazonbot|Bytespider|DuckAssistBot|MistralAI-User|cohere-ai|YouBot)\b/i;
// AI 답변 속 링크를 눌러 온 사람(보낸 곳 주소)
const AI_REFERRER_HOSTS = new Set([
  "chatgpt.com", "chat.openai.com", "claude.ai", "perplexity.ai", "www.perplexity.ai", "gemini.google.com",
  "copilot.microsoft.com", "chat.mistral.ai", "you.com", "poe.com", "chat.deepseek.com", "grok.com", "www.meta.ai", "meta.ai",
]);
const AI_UTM = /^(chatgpt\.com|chatgpt|openai|perplexity(\.ai)?|claude(\.ai)?|gemini|copilot)$/i;

/** AI가 읽은 방문의 갈래(쓰임 숫자용): 봇 이름(소문자, 예 gptbot·claude-user), AI 답변 링크로 온 사람은 ai_link.
 *  학습 수집 봇과 실시간 답변 봇을 나눠 보려고 둔다(2026-12-10 토론). 누가 왔는지는 남기지 않는다 */
export function aiVisitKind(ua: string | undefined): string {
  const m = ua ? AI_AGENT_UA.exec(ua) : null;
  return m ? m[1]!.toLowerCase() : "ai_link";
}

/** AI 봇이거나, AI 답변의 링크로 온 방문인가 */
export function isAiVisit(ua: string | undefined, referer: string | undefined, url: URL): boolean {
  if (ua && AI_AGENT_UA.test(ua)) return true;
  if (referer) {
    try {
      if (AI_REFERRER_HOSTS.has(new URL(referer).hostname.toLowerCase())) return true;
    } catch {
      /* 이상한 주소는 무시 */
    }
  }
  return AI_UTM.test(url.searchParams.get("utm_source") ?? "");
}

export async function recordPageAiRead(db: D1Database, slug: string, day: string): Promise<void> {
  await db
    .prepare(
      `INSERT INTO daily_stats (tool_id, day, page_ai_reads) SELECT id, ?, 1 FROM tools WHERE slug = ? AND status = 'published'
       ON CONFLICT (tool_id, day) DO UPDATE SET page_ai_reads = page_ai_reads + 1`,
    )
    .bind(day, slug)
    .run();
}

// ── 효과 화면·효과 API가 같이 쓰는 숫자 묶기 ──

export const PERIODS = ["7d", "30d", "90d", "all"] as const;
export type Period = (typeof PERIODS)[number];
export const QUERY_MIN = 3; // 이만큼 나온 검색 문구만 따로 보여 준다(누가 물었는지 알아보기 어렵게)
const QUERY_SHOWN_MAX = 50;
const DAY_MS = 24 * 3600 * 1000;

export interface Counts {
  search_appearances: number;
  detail_views: number;
  ai_page_reads: number;
  clicks_to_site: number;
}
export interface DayCounts extends Counts {
  day: string;
}
export interface ToolStats {
  period: Period;
  from: string;
  to: string;
  totals: Counts;
  /** 바로 앞 같은 길이 기간. 「전체」에는 없다 */
  previous: Counts | null;
  /** from~to 하루마다(빈 날은 0) */
  daily: DayCounts[];
  queries: { shown: { query: string; appearances: number }[]; other: { queries: number; appearances: number; allBelowMin: boolean } };
}

const ZERO: Counts = { search_appearances: 0, detail_views: 0, ai_page_reads: 0, clicks_to_site: 0 };
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

export function parsePeriod(v: string | undefined | null): Period | null {
  if (v === undefined || v === null || v === "") return "30d";
  return (PERIODS as readonly string[]).includes(v) ? (v as Period) : null;
}

async function sumCounts(db: D1Database, toolId: string, from: string, to: string): Promise<Counts> {
  const row = await db
    .prepare(
      `SELECT COALESCE(SUM(search_appear), 0) AS a, COALESCE(SUM(detail_views), 0) AS v,
              COALESCE(SUM(page_ai_reads), 0) AS r, COALESCE(SUM(outbound_clicks), 0) AS c
       FROM daily_stats WHERE tool_id = ? AND day >= ? AND day <= ?`,
    )
    .bind(toolId, from, to)
    .first<{ a: number; v: number; r: number; c: number }>();
  return row ? { search_appearances: row.a, detail_views: row.v, ai_page_reads: row.r, clicks_to_site: row.c } : { ...ZERO };
}

/** 도구 하나의 기간별 숫자. createdAt은 「전체」의 첫날을 정하는 데 쓴다 */
export async function toolStats(db: D1Database, tool: { id: string; created_at: string }, period: Period, today: string): Promise<ToolStats> {
  const span = period === "all" ? 0 : Number.parseInt(period, 10);
  let from = period === "all" ? tool.created_at.slice(0, 10) : addDays(today, -(span - 1));
  if (period === "all") {
    // 예전 숫자가 도구 만든 날보다 앞서 있을 수는 없지만(가져온 목록 등) 혹시 있으면 그날부터
    const first = await db.prepare("SELECT MIN(day) AS d FROM daily_stats WHERE tool_id = ?").bind(tool.id).first<{ d: string | null }>();
    if (first?.d && first.d < from) from = first.d;
    if (from > today) from = today;
  }
  const to = today;

  const [totals, previous, rows, qrows] = await Promise.all([
    sumCounts(db, tool.id, from, to),
    period === "all" ? Promise.resolve(null) : sumCounts(db, tool.id, addDays(from, -span), addDays(from, -1)),
    db
      .prepare("SELECT day, search_appear, detail_views, page_ai_reads, outbound_clicks FROM daily_stats WHERE tool_id = ? AND day >= ? AND day <= ?")
      .bind(tool.id, from, to)
      .all<{ day: string; search_appear: number; detail_views: number; page_ai_reads: number; outbound_clicks: number }>(),
    db
      .prepare("SELECT query, SUM(count) AS n FROM search_events WHERE tool_id = ? AND day >= ? AND day <= ? GROUP BY query ORDER BY n DESC, query")
      .bind(tool.id, from, to)
      .all<{ query: string; n: number }>(),
  ]);

  const byDay = new Map(rows.results.map((r) => [r.day, r]));
  const daily: DayCounts[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const r = byDay.get(d);
    daily.push({
      day: d,
      search_appearances: r?.search_appear ?? 0,
      detail_views: r?.detail_views ?? 0,
      ai_page_reads: r?.page_ai_reads ?? 0,
      clicks_to_site: r?.outbound_clicks ?? 0,
    });
  }

  const frequent = qrows.results.filter((q) => q.n >= QUERY_MIN);
  const shown = frequent.slice(0, QUERY_SHOWN_MAX).map((q) => ({ query: q.query, appearances: q.n }));
  const rest = qrows.results.slice(shown.length);
  return {
    period,
    from,
    to,
    totals,
    previous,
    daily,
    queries: {
      shown,
      other: { queries: rest.length, appearances: rest.reduce((s, q) => s + q.n, 0), allBelowMin: rest.every((q) => q.n < QUERY_MIN) },
    },
  };
}

/** 주인의 도구(지운 것 빼고) 하나를 주소 이름으로 */
export async function ownerTool(db: D1Database, ownerId: string, slug: string) {
  return db
    .prepare("SELECT id, slug, name, status, created_at FROM tools WHERE slug = ? AND owner_id = ? AND status != 'removed'")
    .bind(slug, ownerId)
    .first<{ id: string; slug: string; name: string; status: "pending" | "published" | "hidden"; created_at: string }>();
}

// ── 주인 확인 배지(시안 design/mockup-v1/Badge.dc.html) ──

/** 배지를 눌러 도구 페이지에 온 사람: 「배지로 들어온 사람」 +1. 배지 그림을 불러온 것은 세지 않는다 */
export async function recordBadgeClick(db: D1Database, slug: string, day: string): Promise<void> {
  await db
    .prepare(
      `INSERT INTO daily_stats (tool_id, day, badge_clicks) SELECT id, ?, 1 FROM tools WHERE slug = ? AND status = 'published'
       ON CONFLICT (tool_id, day) DO UPDATE SET badge_clicks = badge_clicks + 1`,
    )
    .bind(day, slug)
    .run();
}

/** 지난 days일(오늘 포함) 배지로 들어온 사람 수 */
export async function badgeClicks(db: D1Database, toolId: string, today: string, days = 30): Promise<number> {
  const from = addDays(today, -(days - 1));
  const r = await db
    .prepare("SELECT COALESCE(SUM(badge_clicks), 0) AS n FROM daily_stats WHERE tool_id = ? AND day >= ? AND day <= ?")
    .bind(toolId, from, today)
    .first<{ n: number }>();
  return r?.n ?? 0;
}
