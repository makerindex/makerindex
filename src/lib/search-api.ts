// Google Search Console과 Bing 웹마스터 도구에서 한 번만 읽는 호출. 보기만 하는 권한으로 연결하고, 토큰은 저장하지 않는다.
// 근거(2026-12-16 공식 문서): developers.google.com/identity/protocols/oauth2/web-server · …/webmaster-tools/v1/urlInspection.index · learn.microsoft.com/bingwebmaster/oauth2
export type Provider = "google" | "bing";
export type Get = (url: string, init?: RequestInit) => Promise<Response>;

const SCOPE = { google: "https://www.googleapis.com/auth/webmasters.readonly", bing: "webmaster.read" }; // Bing은 대문자 「Webmaster.read」를 invalid_scope로 거절한다(12/17 실제 확인)
const AUTH = { google: "https://accounts.google.com/o/oauth2/v2/auth", bing: "https://www.bing.com/webmasters/oauth/authorize" };
const TOKEN = { google: "https://oauth2.googleapis.com/token", bing: "https://www.bing.com/webmasters/oauth/token" };
const BING = "https://www.bing.com/webmaster/api.svc/json";
const TIMEOUT_MS = 20_000;

/** denied: 권한이 없거나 연결이 끝남, busy: 잠시 뒤 다시, down: 그 밖의 오류 */
export class SearchError extends Error {
  constructor(readonly kind: "denied" | "busy" | "down", message: string) {
    super(message);
  }
}

/** 로그인 화면 주소. Google은 다시 쓰는 토큰을 받지 않고(access_type=online), 계정을 고르게 한다 */
export function authorizeUrl(p: Provider, o: { clientId: string; redirect: string; state: string }): string {
  const u = new URL(AUTH[p]);
  const q: Record<string, string> = { client_id: o.clientId, redirect_uri: o.redirect, response_type: "code", scope: SCOPE[p], state: o.state };
  if (p === "google") Object.assign(q, { access_type: "online", prompt: "select_account" });
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  return u.href;
}

async function json(get: Get, url: string, init: RequestInit): Promise<any> {
  let res: Response;
  try {
    res = await get(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (e) {
    throw new SearchError("down", e instanceof Error ? e.name : "error");
  }
  if (!res.ok) {
    await res.body?.cancel();
    throw new SearchError(res.status === 401 || res.status === 403 ? "denied" : res.status === 429 || res.status >= 500 ? "busy" : "down", `HTTP ${res.status}`);
  }
  return res.json().catch(() => {
    throw new SearchError("down", "unreadable");
  });
}

/** 로그인 뒤 받은 코드를 잠깐 쓰는 토큰으로 바꾼다. 다시 쓰는 토큰(refresh_token)이 와도 돌려주지 않는다 */
export async function exchange(p: Provider, o: { clientId: string; secret: string; redirect: string; code: string }, get: Get = fetch): Promise<string> {
  const body = new URLSearchParams({ client_id: o.clientId, client_secret: o.secret, code: o.code, grant_type: "authorization_code", redirect_uri: o.redirect });
  const r = await json(get, TOKEN[p], { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body });
  if (typeof r.access_token !== "string" || !r.access_token) throw new SearchError("denied", "no token");
  // 고객이 허락 화면에서 권한을 끄고 넘어올 수 있다
  if (p === "google" && typeof r.scope === "string" && !r.scope.split(" ").includes(SCOPE.google)) throw new SearchError("denied", "scope");
  return r.access_token;
}

/** Google 연결을 바로 해제한다. Bing에는 이런 주소가 없어 고객이 Bing 설정에서 해제한다 */
export async function revokeGoogle(token: string, get: Get = fetch): Promise<boolean> {
  try {
    const res = await get("https://oauth2.googleapis.com/revoke", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token }), signal: AbortSignal.timeout(TIMEOUT_MS) });
    await res.body?.cancel();
    return res.ok;
  } catch {
    return false;
  }
}

const bearer = (token: string) => ({ authorization: `Bearer ${token}` });
export type GoogleSite = { siteUrl: string; permissionLevel: string };
export async function googleSites(token: string, get: Get = fetch): Promise<GoogleSite[]> {
  const r = await json(get, "https://www.googleapis.com/webmasters/v3/sites", { headers: bearer(token) });
  return (Array.isArray(r.siteEntry) ? r.siteEntry : []).filter((s: any) => typeof s?.siteUrl === "string" && s.permissionLevel !== "siteUnverifiedUser");
}

const bare = (host: string) => host.toLowerCase().replace(/^www\./, "");
/** 조사하는 사이트를 담은 속성. 도메인 전체 속성을 먼저, 없으면 그 주소로 시작하는 속성 중 가장 넓은 것 */
export function pickProperty(sites: GoogleSite[], site: string): GoogleSite | null {
  const host = bare(new URL(site).hostname);
  const domain = sites.filter((s) => s.siteUrl.startsWith("sc-domain:") && (host === bare(s.siteUrl.slice(10)) || host.endsWith(`.${bare(s.siteUrl.slice(10))}`)));
  const prefix = sites.filter((s) => {
    try {
      return /^https?:/.test(s.siteUrl) && bare(new URL(s.siteUrl).hostname) === host;
    } catch {
      return false;
    }
  });
  // https를 먼저, 그다음 짧은(넓은) 주소
  const order = (a: GoogleSite, b: GoogleSite) => Number(b.siteUrl.startsWith("https:")) - Number(a.siteUrl.startsWith("https:")) || a.siteUrl.length - b.siteUrl.length;
  return domain.sort((a, b) => b.siteUrl.length - a.siteUrl.length)[0] ?? prefix.sort(order)[0] ?? null;
}
/** 그 속성으로 확인할 수 있는 주소인가 */
export const underProperty = (property: string, url: string) => {
  if (!property.startsWith("sc-domain:")) return url.startsWith(property);
  const d = property.slice(10).toLowerCase(), h = new URL(url).hostname.toLowerCase();
  return h === d || h.endsWith(`.${d}`);
};

/** 등록되지 않은 까닭. in이면 등록됨 */
export const REASONS = ["robots", "noindex", "missing", "error", "redirect", "canonical", "uncrawled", "crawled"] as const;
export type Reason = (typeof REASONS)[number];
export function readInspection(r: any, url: string): "in" | Reason {
  const s = r?.inspectionResult?.indexStatusResult ?? {};
  if (s.verdict === "PASS") return "in";
  if (s.robotsTxtState === "DISALLOWED" || s.pageFetchState === "BLOCKED_ROBOTS_TXT") return "robots";
  if (s.indexingState === "BLOCKED_BY_META_TAG" || s.indexingState === "BLOCKED_BY_HTTP_HEADER") return "noindex";
  if (s.pageFetchState === "NOT_FOUND" || s.pageFetchState === "SOFT_404") return "missing";
  if (["SERVER_ERROR", "REDIRECT_ERROR", "ACCESS_DENIED", "ACCESS_FORBIDDEN", "BLOCKED_4XX", "INTERNAL_CRAWL_ERROR", "INVALID_URL"].includes(s.pageFetchState)) return "error";
  const why = String(s.coverageState ?? "");
  if (/redirect/i.test(why)) return "redirect";
  if (!s.lastCrawlTime) return "uncrawled";
  if (/duplicate|canonical/i.test(why) || (s.googleCanonical && s.googleCanonical !== url)) return "canonical";
  return "crawled";
}
export async function inspect(token: string, property: string, url: string, get: Get = fetch): Promise<"in" | Reason> {
  const r = await json(get, "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", { method: "POST", headers: { ...bearer(token), "content-type": "application/json" }, body: JSON.stringify({ inspectionUrl: url, siteUrl: property, languageCode: "en-US" }) });
  return readInspection(r, url);
}

export type BingStats = { date: string; inIndex: number; robots: number; errors: number };
const bingDay = (v: unknown) => {
  const m = /\/Date\((-?\d+)([+-]\d{4})?\)\//.exec(String(v));
  if (!m) return "";
  // 뒤에 붙은 시간대의 날짜로 읽는다(그날의 자정으로 온다)
  const tz = m[2] ? (Number(m[2].slice(0, 3)) * 60 + Math.sign(Number(m[2])) * Number(m[2].slice(3))) * 60_000 : 0;
  return new Date(Number(m[1]) + tz).toISOString().slice(0, 10);
};
/** 확인된 내 사이트 중 조사하는 사이트. 없으면 null */
export async function bingSite(token: string, site: string, get: Get = fetch): Promise<string | null> {
  const r = await json(get, `${BING}/GetUserSites`, { headers: bearer(token) });
  const host = bare(new URL(site).hostname);
  const mine = (Array.isArray(r.d) ? r.d : []).filter((s: any) => {
    try {
      return s?.IsVerified === true && bare(new URL(s.Url).hostname) === host;
    } catch {
      return false;
    }
  });
  return mine.sort((a: any, b: any) => Number(b.Url.startsWith("https:")) - Number(a.Url.startsWith("https:")))[0]?.Url ?? null;
}
/** 가장 새 날짜의 숫자. 아직 자료가 없으면 null */
export async function bingStats(token: string, siteUrl: string, get: Get = fetch): Promise<BingStats | null> {
  const r = await json(get, `${BING}/GetCrawlStats?siteUrl=${encodeURIComponent(siteUrl)}`, { headers: bearer(token) });
  const days = (Array.isArray(r.d) ? r.d : [])
    .map((x: any): BingStats => ({ date: bingDay(x?.Date), inIndex: Number(x?.InIndex) || 0, robots: Number(x?.BlockedByRobotsTxt) || 0, errors: Number(x?.CrawlErrors) || 0 }))
    .filter((x: BingStats) => x.date)
    .sort((a: BingStats, b: BingStats) => a.date.localeCompare(b.date));
  return days[days.length - 1] ?? null;
}
