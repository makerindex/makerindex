// 쓰임 숫자(2026-12-10 대표 결정 「측정 켜기」): 날짜·통로(web·mcp·api)·무엇·어디서 온 것별 횟수만 센다.
// 누가 왔는지(IP·쿠키 값·검색어)는 남기지 않는다. 대표·AI 점검은 'self'로 따로 센다.

export type Channel = "web" | "mcp" | "api";

const AI_HOSTS = new Set([
  "chatgpt.com", "chat.openai.com", "claude.ai", "perplexity.ai", "www.perplexity.ai", "gemini.google.com",
  "copilot.microsoft.com", "chat.mistral.ai", "you.com", "poe.com", "chat.deepseek.com", "grok.com", "www.meta.ai", "meta.ai",
]);
const REF_PARAMS = new Set(["hn", "reddit", "x", "github", "badge", "ai", "newsletter", "producthunt", "devto"]);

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
  if (AI_HOSTS.has(host)) return "ai";
  if (/(^|\.)google\.[a-z.]+$/.test(host) || host.endsWith("bing.com") || host === "duckduckgo.com" || host.endsWith("naver.com") || host.endsWith("daum.net")) return "search";
  return "other";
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
export function callSource(url: string, ua: string | undefined): string {
  let ref = "";
  try {
    ref = (new URL(url).searchParams.get("ref") ?? "").toLowerCase();
  } catch {
    /* 주소를 못 읽으면 표시 없음 */
  }
  const client = clientKind(ua);
  return REF_PARAMS.has(ref) ? `${ref}-${client}` : client;
}

/** 웹 주소의 갈래(언어 머리 뺀 경로) */
export function pageKind(rest: string): string {
  if (rest === "/") return "home";
  const m = /^\/([a-z-]+)(\/[^/]+)?/.exec(rest);
  if (!m) return "other";
  if (m[1] === "tools") return m[2] ? "tool" : "tools";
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

/** 지난 며칠 쓰임 합계(통로·무엇·어디서별). self는 따로 보인다 */
export async function usageSummary(db: D1Database, sinceDay: string) {
  const { results } = await db
    .prepare("SELECT channel, what, source, SUM(count) AS n FROM usage_daily WHERE day >= ? GROUP BY channel, what, source ORDER BY channel, n DESC")
    .bind(sinceDay)
    .all<{ channel: Channel; what: string; source: string; n: number }>();
  return results;
}
