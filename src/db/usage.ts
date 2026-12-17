// 쓰임 숫자(2026-12-10 대표 결정 「측정 켜기」): 날짜·통로(web·mcp·api)·무엇·어디서 온 것별 횟수만 센다.
// 누가 왔는지(IP·쿠키 값·검색어)는 남기지 않는다. 대표·AI 점검은 'self'로 따로 센다.

export type Channel = "web" | "mcp" | "api";

const AI_HOSTS = new Set([
  "chatgpt.com", "chat.openai.com", "claude.ai", "perplexity.ai", "www.perplexity.ai", "gemini.google.com",
  "copilot.microsoft.com", "chat.mistral.ai", "you.com", "poe.com", "chat.deepseek.com", "grok.com", "www.meta.ai", "meta.ai",
]);
const REF_PARAMS = new Set(["hn", "reddit", "x", "github", "badge", "ai", "newsletter", "producthunt", "devto",
  "disquiet", "eopla", "okky", "gpters", "geeknews", "velog", "threads", "linkedin"]);
/** 조사 알리는 글을 올릴 만한 곳(12/16 토론): 글마다 들어온 방문을 따로 보려고 이름을 나눈다 */
const COMMUNITY_HOSTS: [string, string][] = [
  ["disquiet.io", "disquiet"], ["eopla.net", "eopla"], ["okky.kr", "okky"], ["gpters.org", "gpters"],
  ["news.hada.io", "geeknews"], ["velog.io", "velog"], ["threads.net", "threads"], ["threads.com", "threads"],
  ["linkedin.com", "linkedin"], ["lnkd.in", "linkedin"],
];

/** 대표·AI 점검인가: 브라우저는 ?self=1로 남긴 쿠키, 프로그램은 User-Agent나 머리글에 makerindex-selftest */
export function isSelfTest(req: { header(name: string): string | undefined }, cookie: string | undefined): boolean {
  if (cookie === "1") return true;
  if (req.header("x-makerindex-selftest")) return true;
  return /makerindex-selftest/i.test(req.header("user-agent") ?? "");
}

/** 웹 방문이 어디서 왔나(보낸 곳 주소·?ref=). 사이트 안에서 옮겨 다닌 것은 internal */
export function webSource(referer: string | undefined, url: URL): string {
  const ref = (url.searchParams.get("ref") ?? "").toLowerCase();
  if (REF_PARAMS.has(ref)) return ref;
  if (!referer) return "direct";
  let host: string;
  try {
    host = new URL(referer).hostname.toLowerCase();
  } catch {
    return "other";
  }
  if (host === url.hostname.toLowerCase()) return "internal";
  if (host === "news.ycombinator.com") return "hn";
  if (host === "dev.to") return "devto"; // 3일 토론 1-A 첫 채널(12/10)
  if (host === "reddit.com" || host.endsWith(".reddit.com")) return "reddit";
  if (host === "x.com" || host === "t.co" || host === "twitter.com" || host.endsWith(".twitter.com")) return "x";
  if (host === "github.com" || host.endsWith(".github.com") || host.endsWith(".github.io")) return "github";
  const community = COMMUNITY_HOSTS.find(([h]) => host === h || host.endsWith("." + h));
  if (community) return community[1];
  if (AI_HOSTS.has(host)) return "ai";
  if (/(^|\.)google\.[a-z.]+$/.test(host) || host.endsWith("bing.com") || host === "duckduckgo.com" || host.endsWith("naver.com") || host.endsWith("daum.net")) return "search";
  return "other";
}

/**
 * 브라우저가 스스로 붙이는 신호(Sec-Fetch-*)가 있는가(2026-12-13 토론: 「사람 방문」의 direct 1,600 중 대부분이 이름 안 밝힌 로봇으로 보임).
 * 없으면 지우지 않고 보낸 곳을 nosignal로 따로 센다. 옛 브라우저(Safari 16.3 이하 등)도 여기 들어가므로 「로봇」이라 단정하지는 않는다
 */
export function hasBrowserSignal(req: { header(name: string): string | undefined }): boolean {
  return Boolean(req.header("sec-fetch-mode") || req.header("sec-fetch-site"));
}

/**
 * 자동 검사가 보낸 것으로 보이는 검색 문구인가(2026-12-13 토론): 띄어쓰기 없는 한 덩어리가 25자 이상이거나,
 * 8자 이상인데 글자 사이에 숫자가 끼어 있음(예: edwa1gey). 판정이 아니라 갈래 나누기용(쓰임 숫자 out:probe)
 */
export function looksAutomated(query: string): boolean {
  const q = query.trim();
  if (!q || /\s/.test(q)) return false;
  if (q.length >= 25) return true;
  return q.length >= 8 && /[a-z]\d+[a-z]/i.test(q);
}

/** MCP·API를 부른 프로그램의 큰 갈래(User-Agent로) */
export function clientKind(ua: string | undefined): string {
  const s = (ua ?? "").toLowerCase();
  if (!s) return "unknown";
  if (/claude|anthropic/.test(s)) return "claude";
  if (/openai|chatgpt|codex/.test(s)) return "openai";
  if (/cursor/.test(s)) return "cursor";
  if (/gemini|google/.test(s)) return "google";
  if (/vscode|copilot/.test(s)) return "vscode";
  if (/curl|wget|python|node|undici|axios|go-http|java\//.test(s)) return "script";
  return "other";
}

/**
 * MCP·API 호출의 「어디서」: 연결 주소에 ?ref=devto처럼 보낸 곳 표시가 있으면 「devto-claude」처럼 둘 다(12/11 dev.to 실험 개선),
 * 없으면 프로그램 갈래만. 정해 둔 표시만 받는다(아무 글자나 쌓이지 않게)
 */
export function callSource(url: string, ua: string | undefined, clientName?: string): string {
  let ref = "";
  try {
    ref = (new URL(url).searchParams.get("ref") ?? "").toLowerCase();
  } catch {
    /* 주소를 못 읽으면 표시 없음 */
  }
  // clientName: MCP 연결 인사(initialize)에서 프로그램이 스스로 밝힌 이름. 있으면 User-Agent보다 먼저 본다(증명이 아니라 참고)
  const named = clientName ? clientKind(clientName) : "other";
  const client = named !== "other" && named !== "unknown" ? named : clientKind(ua);
  return REF_PARAMS.has(ref) ? `${ref}-${client}` : client;
}

/** 웹 주소의 갈래(언어 머리 뺀 경로) */
export function pageKind(rest: string): string {
  if (rest === "/") return "home";
  const m = /^\/([a-z-]+)(\/[^/]+)?/.exec(rest);
  if (!m) return "other";
  if (m[1] === "tools") return m[2] ? "tool" : "tools";
  if (m[1] === "audit" && m[2]) return ({ "/connect": "audit-connect", "/start": "audit-start", "/order": "audit-order" } as Record<string, string>)[m[2]] ?? "audit-sample"; // 조사 소개와 샘플 리포트를 따로(12/16 토론)
  return m[1] ?? "other";
}

export async function recordUsage(db: D1Database, day: string, channel: Channel, what: string, source: string): Promise<void> {
  await db
    .prepare(
      `INSERT INTO usage_daily (day, channel, what, source, count) VALUES (?, ?, ?, ?, 1)
       ON CONFLICT (day, channel, what, source) DO UPDATE SET count = count + 1`,
    )
    .bind(day, channel, what.slice(0, 40), source.slice(0, 20))
    .run();
}

/** 무료 점검에서 신청까지 어디서 많이 나가는지 보는 단계(관리 화면). 앞 네 개는 늘 보이고, 신청부터는 한 번이라도 있었을 때만 보인다 */
export const STEPS: [what: string, label: string][] = [
  ["check_run", "무료 점검 실행"], ["audit", "조사 소개"], ["audit-sample", "샘플 리포트"], ["pricing", "요금"],
  ["audit-start", "신청 화면"], ["order_made", "신청"], ["order_pay", "결제 화면"], ["order_paid", "결제"], ["order_run", "조사 시작"],
];
export type StepCount = { label: string; month: number; week: number };
/** 최근 30일과 7일. 우리 시험과 사람인지 알 수 없는 방문은 뺀다 */
export async function stepCounts(db: D1Database, now = new Date()): Promise<StepCount[]> {
  const day = (n: number) => new Date(now.getTime() - n * 864e5).toISOString().slice(0, 10);
  const { results } = await db
    .prepare("SELECT what, SUM(count) AS month, SUM(CASE WHEN day > ? THEN count ELSE 0 END) AS week FROM usage_daily WHERE channel = 'web' AND day > ? AND source NOT IN ('self', 'nosignal') GROUP BY what")
    .bind(day(7), day(30))
    .all<{ what: string; month: number; week: number }>();
  return STEPS.flatMap(([what, label], i) => {
    const r = results.find((x) => x.what === what);
    return r || i < 4 ? [{ label, month: r?.month ?? 0, week: r?.week ?? 0 }] : [];
  });
}

/** 지난 며칠 쓰임 합계(통로·무엇·어디서별). self는 따로 보인다 */
export async function usageSummary(db: D1Database, sinceDay: string) {
  const { results } = await db
    .prepare("SELECT channel, what, source, SUM(count) AS n FROM usage_daily WHERE day >= ? GROUP BY channel, what, source ORDER BY channel, n DESC")
    .bind(sinceDay)
    .all<{ channel: Channel; what: string; source: string; n: number }>();
  return results;
}
