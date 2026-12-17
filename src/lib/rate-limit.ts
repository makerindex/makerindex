// 한 곳(IP)에서 짧은 시간에 너무 많이 가져가면 잠깐 늦춘다(12/17 대표 지시: 남의 봇이 통째로 긁어 가는 것 줄이기).
// - Cloudflare Rate Limiting(1분 단위). 바인딩이 없으면(내 PC·시험) 아무것도 막지 않는다
// - 커넥터(/mcp)는 Anthropic 서버 몇 곳에서 여러 사용자 요청이 함께 오므로 세지 않는다. 커넥터 동작은 그대로
// - 검색 로봇·AI가 읽는 안내 파일(robots.txt, sitemap.xml, llms.txt)과 고정 파일도 세지 않는다
// - 읽기(GET·HEAD)만 센다. 보내기(POST 등)는 기능마다 따로 하루 한도가 있다

/** 1분에 한 곳에서: API 60번, 화면 120번(보통 사람·검색 로봇은 닿지 않는 수).
 * Cloudflare가 여러 서버에서 따로 세다가 나중에 맞추므로 실제로는 훨씬 넉넉하다(12/17 실제 사이트: API는 몇백 번째부터, 화면은 30초에 800번 보내도 거의 통과).
 * 더 엄격하게 막으려면 Cloudflare 대시보드의 Rate limiting rule(무료 1개)을 대표가 켠다 */
export const API_PER_MINUTE = 60;
export const PAGES_PER_MINUTE = 120;

const FREE_PATHS = new Set(["/robots.txt", "/sitemap.xml", "/llms.txt", "/healthz", "/favicon.ico"]);

export type LimitKind = "api" | "page" | null;

/** 이 요청을 어느 한도로 셀지. null이면 세지 않는다 */
export function limitKind(method: string, path: string): LimitKind {
  if (method !== "GET" && method !== "HEAD") return null;
  if (path === "/mcp" || path.startsWith("/mcp/")) return null;
  if (path.startsWith("/static/") || path.startsWith("/.well-known/") || FREE_PATHS.has(path)) return null;
  if (/^\/[0-9a-f]{32}\.txt$/.test(path)) return null; // IndexNow 확인 파일
  if (path.startsWith("/api/")) return "api";
  return "page";
}

export interface Limiters {
  RL_API?: RateLimit;
  RL_PAGE?: RateLimit;
}

/** true면 통과, false면 잠깐 늦춰야 한다. 제한 장치가 고장 나면 막지 않는다 */
export async function allowed(env: Limiters, kind: Exclude<LimitKind, null>, ip: string): Promise<boolean> {
  const limiter = kind === "api" ? env.RL_API : env.RL_PAGE;
  if (!limiter) return true;
  try {
    const { success } = await limiter.limit({ key: ip });
    return success;
  } catch (e) {
    console.error("rate-limit failed", kind, String(e));
    return true;
  }
}
