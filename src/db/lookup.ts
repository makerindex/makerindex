// 주소로 찾기(2026-12-11 대표 결정, 통합 전략 「지금 ~ 1개월」 2번).
// 사이트·저장소·원격 MCP 주소를 주면 그 주소의 카드(받기 전에 볼 것 포함)를 돌려준다.
// 없으면 「목록에 없음. 안전한지와는 상관없음」. 카드 없는 지켜보기 기록(migrations/0017)은 내보이지 않는다(/ranking#mcp-watch 약속).
import { normalizeUrl } from "../lib/url";
import { type PublicTool, getPublishedTool } from "./tools";

/** 여러 사람이 함께 쓰는 호스트: 호스트만 같다고 같은 도구로 보지 않는다 */
const SHARED_HOSTS = /^(github\.com|gitlab\.com|codeberg\.org|bitbucket\.org|npmjs\.com|www\.npmjs\.com|pypi\.org|huggingface\.co|vercel\.app|netlify\.app|pages\.dev|workers\.dev|github\.io|gitbook\.io|notion\.site|itch\.io|chromewebstore\.google\.com|apps\.apple\.com|play\.google\.com|microsoft\.com|smithery\.ai|glama\.ai|herokuapp\.com|fly\.dev|onrender\.com|replit\.app|web\.app|firebaseapp\.com|azurewebsites\.net|blogspot\.com|medium\.com|substack\.com)$/;
const sharedHost = (host: string) => SHARED_HOSTS.test(host) || /\.(vercel\.app|netlify\.app|pages\.dev|workers\.dev|github\.io|gitbook\.io|notion\.site|itch\.io|herokuapp\.com|fly\.dev|onrender\.com|replit\.app|web\.app|firebaseapp\.com|azurewebsites\.net|blogspot\.com|substack\.com)$/.test(host);

export type LookupResult =
  | { ok: false; code: "invalid_address"; message: string }
  | { ok: true; address: string; matches: PublicTool[]; same_site: PublicTool[] };

/** 받은 글을 비교할 모양으로: 앞에 https:// 붙이기, 저장소 주소는 owner/repo까지 */
export function addressKey(input: string): string | null {
  let s = input.trim();
  if (!s || s.length > 500 || /\s/.test(s)) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = `https://${s.replace(/^\/+/, "")}`;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) return null;
  u.protocol = "https:";
  u.hash = "";
  let key: string;
  try {
    key = normalizeUrl(u.toString());
  } catch {
    return null;
  }
  // github.com/owner/repo/tree/main/... → github.com/owner/repo
  const m = key.match(/^(github\.com|gitlab\.com|codeberg\.org)\/([^/?]+)\/([^/?]+)/);
  if (m) key = `${m[1]}/${m[2]}/${m[3]!.replace(/\.git$/, "")}`;
  return key;
}

const hostOf = (key: string) => key.split(/[/?]/)[0]!;
const likeEscape = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

export async function lookupByAddress(db: D1Database, input: string, o: { sameSiteLimit?: number } = {}): Promise<LookupResult> {
  const key = addressKey(input);
  if (!key) return { ok: false, code: "invalid_address", message: "Give a web address, for example https://example.com, github.com/owner/repo or an MCP server URL." };
  const host = hostOf(key);
  const shared = sharedHost(host);
  // 후보: 같은 호스트가 대표 링크·저장소·MCP 주소에 들어 있는 카드. 정확히 같은지는 아래에서 다시 본다
  const like = `%${likeEscape(shared ? key : host)}%`;
  const { results } = await db
    .prepare(
      `SELECT slug, url, repo_url, mcp_url FROM tools
       WHERE status = 'published' AND (lower(url) LIKE ? ESCAPE '\\' OR lower(repo_url) LIKE ? ESCAPE '\\' OR lower(mcp_url) LIKE ? ESCAPE '\\')
       ORDER BY archived_at IS NOT NULL, ownership = 'verified' DESC, updated_at DESC LIMIT 50`,
    )
    .bind(like.toLowerCase(), like.toLowerCase(), like.toLowerCase())
    .all<{ slug: string; url: string; repo_url: string | null; mcp_url: string | null }>();

  const exact: string[] = [];
  const site: string[] = [];
  for (const r of results) {
    const keys = [r.url, r.repo_url, r.mcp_url].filter((x): x is string => Boolean(x)).map((x) => addressKey(x));
    if (keys.includes(key)) exact.push(r.slug);
    else if (!shared && keys.some((k) => k && hostOf(k) === host)) site.push(r.slug);
  }
  const load = async (slugs: string[]) => (await Promise.all(slugs.map((s) => getPublishedTool(db, s)))).filter((t): t is PublicTool => Boolean(t));
  return { ok: true, address: key, matches: await load(exact.slice(0, 5)), same_site: exact.length ? [] : await load(site.slice(0, o.sameSiteLimit ?? 3)) };
}

/** 찾지 못했을 때 AI·사람에게 그대로 전할 말 */
export const NOT_LISTED =
  "Not listed on MakerIndex. This says nothing about whether it is safe: MakerIndex has no card for this address, so there are no facts to show. Check the publisher and public records (package registry, repository) yourself.";
