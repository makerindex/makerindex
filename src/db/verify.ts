// 주인 증명·넘겨받기(PLAN.md 4·9장). 방법: GitHub 저장소 주인 / 사이트의 확인 파일 / 도메인 TXT 기록
// + 12/12 더함(시안 design/mockup-v1/SubmitDoor.dc.html): 홈페이지 메타 태그 / 저장소의 확인 파일(단체 저장소용).
// 표(tools.verify_method·verifications.method)의 CHECK는 세 이름만 받으므로 새 둘은 갈래 이름으로 적는다:
// 메타 태그 → well_known_file(사이트에서 확인), 저장소 파일 → github_repo(저장소로 확인). 실제 방법은 activity_log에 남긴다.
// 확인되면 도구가 이 주인 것이 되고(넘겨받기) 「주인 확인됨」이 붙는다.
import type { Env } from "../env";
import { randomToken } from "../lib/crypto";
import { newId } from "../lib/ids";
import { nowIso } from "../lib/time";
import { normalizeUrl } from "../lib/url";
import { type Owner, logActivity } from "./owners";
import { takeQuota } from "./publish";

export const VERIFY_METHODS = ["github_repo", "well_known_file", "dns"] as const;
export type VerifyMethod = (typeof VERIFY_METHODS)[number];
/** 사람이 고르는 확인 방법(표에 적는 이름은 storedMethod) */
export const CHECK_METHODS = ["github_repo", "meta_tag", "repo_file", "well_known_file", "dns"] as const;
export type CheckMethod = (typeof CHECK_METHODS)[number];
export const storedMethod = (m: CheckMethod): VerifyMethod => (m === "meta_tag" ? "well_known_file" : m === "repo_file" ? "github_repo" : m);
/** 저장소에 두는 확인 파일의 경로(사이트 확인 파일과 같은 이름) */
export const REPO_FILE_PATH = ".well-known/makerindex.txt";
export const metaTag = (token: string) => `<meta name="makerindex-verify" content="${token}">`;
export const TOKEN_DAYS = 7;
const CHECKS_PER_DAY = 30; // 주인 한 명이 하루에 누를 수 있는 확인 횟수(남의 사이트를 두드리는 데 쓰이지 않게)
const FETCH_TIMEOUT_MS = 6000;

export interface VerifyTool {
  id: string;
  slug: string;
  name: string;
  url: string;
  repo_url: string | null;
  github_repo: string | null;
  status: "pending" | "published" | "hidden";
  ownership: "verified" | "unverified";
  verify_method: VerifyMethod | null;
  owner_id: string | null;
  source: string;
}

/** 지금 이 주인에게 이 도구는: 이미 내 것(확인됨) / 내 것인데 미확인 / 넘겨받을 수 있음 / 남이 이미 확인함 */
export type VerifyState = "verified_mine" | "verify" | "claim" | "verified_other";

export function verifyState(tool: VerifyTool, ownerId: string): VerifyState {
  if (tool.ownership === "verified") return tool.owner_id === ownerId ? "verified_mine" : "verified_other";
  return tool.owner_id === ownerId ? "verify" : "claim";
}

export async function findVerifyTool(db: D1Database, slug: string): Promise<VerifyTool | null> {
  return db
    .prepare("SELECT id, slug, name, url, repo_url, github_repo, status, ownership, verify_method, owner_id, source FROM tools WHERE slug = ? AND status != 'removed'")
    .bind(slug)
    .first<VerifyTool>();
}

/** 확인 파일·DNS를 둘 곳(도구 링크의 주소). IP·localhost 같은 것은 받지 않는다 */
export function siteHost(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();
    if (u.protocol !== "https:" || !host.includes(".") || /^[\d.]+$/.test(host) || host.includes(":") || host.endsWith(".localhost") || host === "localhost") return null;
    return host;
  } catch {
    return null;
  }
}
/** DNS는 www.를 뗀 이름에 둔다 */
export const dnsName = (host: string) => `_makerindex.${host.replace(/^www\./, "")}`;
export const wellKnownUrl = (host: string) => `https://${host}/.well-known/makerindex.txt`;
export const tokenLine = (token: string) => `makerindex-verify=${token}`;

/** 카드의 저장소 주소(github.com/주인/이름) */
export function githubRepoOf(tool: Pick<VerifyTool, "repo_url" | "github_repo">): { owner: string; repo: string } | null {
  if (tool.github_repo) {
    const [owner, repo] = tool.github_repo.split("/");
    if (owner && repo) return { owner, repo };
  }
  const m = /^https:\/\/(?:www\.)?github\.com\/([A-Za-z0-9-]{1,39})\/([A-Za-z0-9._-]{1,100})\/?$/.exec(tool.repo_url ?? "");
  return m ? { owner: m[1]!, repo: m[2]!.replace(/\.git$/, "") } : null;
}

/** 이 주인·이 도구의 확인 문자. 7일 안에 만든 것이 있으면 그대로 쓴다 */
export async function verificationToken(db: D1Database, ownerId: string, toolId: string): Promise<{ token: string; expires_at: string }> {
  const since = new Date(Date.now() - TOKEN_DAYS * 24 * 3600 * 1000).toISOString();
  const row = await db
    .prepare("SELECT token, created_at FROM verifications WHERE owner_id = ? AND tool_id = ? AND method = 'well_known_file' AND status = 'pending' AND created_at > ? ORDER BY created_at DESC LIMIT 1")
    .bind(ownerId, toolId, since)
    .first<{ token: string; created_at: string }>();
  const expires = (created: string) => new Date(Date.parse(created) + TOKEN_DAYS * 24 * 3600 * 1000).toISOString();
  if (row) return { token: row.token, expires_at: expires(row.created_at) };
  const token = `mi_v_${randomToken(16)}`;
  const now = nowIso();
  // 파일·DNS는 같은 확인 문자를 쓴다(행은 하나, method는 파일로 둔다)
  await db
    .prepare("INSERT INTO verifications (id, tool_id, owner_id, method, token, status, created_at) VALUES (?, ?, ?, 'well_known_file', ?, 'pending', ?)")
    .bind(newId("ver"), toolId, ownerId, token, now)
    .run();
  return { token, expires_at: expires(now) };
}

export type VerifyFailure =
  | "not_found"
  | "verified_other"
  | "already_verified"
  | "too_many_checks"
  | "no_github_repo"
  | "github_not_owner"
  | "github_unavailable"
  | "bad_host"
  | "file_missing"
  | "file_no_token"
  | "file_unreachable"
  | "dns_no_record"
  | "dns_unavailable"
  | "meta_missing"
  | "repo_file_missing"
  | "no_order"
  | "order_line_gone";

export type VerifyResult = { ok: true; claimed: boolean; method: VerifyMethod } | { ok: false; code: VerifyFailure; detail?: string };

const timeout = () => AbortSignal.timeout(FETCH_TIMEOUT_MS);

async function checkGithub(env: Env, githubId: string | null, repo: { owner: string; repo: string }): Promise<VerifyResult | null> {
  if (!githubId) return { ok: false, code: "github_not_owner" };
  const headers: Record<string, string> = { "User-Agent": "MakerIndex", Accept: "application/vnd.github+json" };
  if (env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET) headers.Authorization = `Basic ${btoa(`${env.GITHUB_CLIENT_ID}:${env.GITHUB_CLIENT_SECRET}`)}`;
  let res: Response;
  try {
    res = await fetch(`https://api.github.com/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.repo)}`, { headers, signal: timeout() });
  } catch {
    return { ok: false, code: "github_unavailable" };
  }
  if (res.status === 404) return { ok: false, code: "github_not_owner", detail: "repository not found" };
  if (!res.ok) return { ok: false, code: "github_unavailable", detail: `HTTP ${res.status}` };
  const body = (await res.json()) as { owner?: { id?: number | string; type?: string } };
  // 계정 이름은 바뀔 수 있어 숫자 id로 비교한다. 단체(조직) 저장소는 이 방법으로 확인하지 않는다
  if (body.owner?.type !== "User" || String(body.owner?.id ?? "") !== githubId) return { ok: false, code: "github_not_owner" };
  return null;
}

export async function checkFile(host: string, token: string): Promise<VerifyResult | null> {
  let res: Response;
  try {
    res = await fetch(wellKnownUrl(host), { headers: { "User-Agent": "MakerIndex" }, redirect: "follow", signal: timeout() });
  } catch {
    return { ok: false, code: "file_unreachable" };
  }
  // 다른 사이트로 넘어가면 인정하지 않는다(www. 붙고 떼는 것만 허용)
  const finalHost = (() => {
    try {
      return new URL(res.url || wellKnownUrl(host)).hostname.toLowerCase();
    } catch {
      return "";
    }
  })();
  if (finalHost.replace(/^www\./, "") !== host.replace(/^www\./, "")) return { ok: false, code: "file_missing", detail: "redirected to another site" };
  if (!res.ok) return { ok: false, code: "file_missing", detail: `HTTP ${res.status}` };
  const text = (await res.text()).slice(0, 4096);
  const found = text.split(/\r?\n/).some((line) => line.trim() === tokenLine(token));
  return found ? null : { ok: false, code: "file_no_token" };
}

/** 홈페이지(https://host/)의 <head>에 <meta name="makerindex-verify" content="확인 문자">. 다른 사이트로 넘어가면 인정하지 않는다 */
export async function checkMeta(host: string, token: string): Promise<VerifyResult | null> {
  const home = `https://${host}/`;
  let res: Response;
  try {
    res = await fetch(home, { headers: { "User-Agent": "MakerIndex", Accept: "text/html" }, redirect: "follow", signal: timeout() });
  } catch {
    return { ok: false, code: "file_unreachable" };
  }
  const finalHost = (() => {
    try {
      return new URL(res.url || home).hostname.toLowerCase();
    } catch {
      return "";
    }
  })();
  if (finalHost.replace(/^www\./, "") !== host.replace(/^www\./, "")) return { ok: false, code: "meta_missing", detail: "redirected to another site" };
  if (!res.ok) return { ok: false, code: "meta_missing", detail: `HTTP ${res.status}` };
  return hasMetaToken((await res.text()).slice(0, 512 * 1024), token) ? null : { ok: false, code: "meta_missing" };
}

/** 문서 안에 확인 메타 태그가 있는가(속성 순서·따옴표는 자유, 값은 확인 문자나 makerindex-verify=확인 문자) */
export function hasMetaToken(doc: string, token: string): boolean {
  for (const tag of doc.match(/<meta\b[^>]*>/gi) ?? []) {
    const name = /\bname\s*=\s*["']?([^"'\s>]+)/i.exec(tag)?.[1]?.toLowerCase();
    if (name !== "makerindex-verify") continue;
    const content = (/\bcontent\s*=\s*"([^"]*)"/i.exec(tag) ?? /\bcontent\s*=\s*'([^']*)'/i.exec(tag) ?? /\bcontent\s*=\s*([^\s>"']+)/i.exec(tag))?.[1]?.trim();
    if (content === token || content === tokenLine(token)) return true;
  }
  return false;
}

/** 저장소 기본 브랜치의 .well-known/makerindex.txt에 확인 문자 줄. 공개 저장소만 읽힌다(단체 저장소도 됨) */
async function checkRepoFile(repo: { owner: string; repo: string }, token: string): Promise<VerifyResult | null> {
  let res: Response;
  try {
    res = await fetch(`https://raw.githubusercontent.com/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.repo)}/HEAD/${REPO_FILE_PATH}`, {
      headers: { "User-Agent": "MakerIndex" },
      signal: timeout(),
    });
  } catch {
    return { ok: false, code: "github_unavailable" };
  }
  if (res.status === 404) return { ok: false, code: "repo_file_missing" };
  if (!res.ok) return { ok: false, code: "github_unavailable", detail: `HTTP ${res.status}` };
  const text = (await res.text()).slice(0, 4096);
  return text.split(/\r?\n/).some((line) => line.trim() === tokenLine(token)) ? null : { ok: false, code: "file_no_token" };
}

export async function checkDns(host: string, token: string): Promise<VerifyResult | null> {
  let res: Response;
  try {
    res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(dnsName(host))}&type=TXT`, {
      headers: { Accept: "application/dns-json" },
      signal: timeout(),
    });
  } catch {
    return { ok: false, code: "dns_unavailable" };
  }
  if (!res.ok) return { ok: false, code: "dns_unavailable", detail: `HTTP ${res.status}` };
  const body = (await res.json()) as { Answer?: { type?: number; data?: string }[] };
  // TXT 값은 "조각" "조각"처럼 나뉘어 올 수 있어 이어 붙인다
  const values = (body.Answer ?? []).filter((a) => a.type === 16).map((a) => (a.data ?? "").replace(/"\s*"/g, "").replace(/^"|"$/g, "").trim());
  return values.includes(tokenLine(token)) ? null : { ok: false, code: "dns_no_record" };
}

/** 확인하기 단추. 통과하면 도구를 이 주인 것으로 하고 「주인 확인됨」을 붙인다 */
export async function runVerification(db: D1Database, env: Env, owner: Owner, slug: string, via: CheckMethod): Promise<VerifyResult> {
  const method = storedMethod(via);
  const tool = await findVerifyTool(db, slug);
  if (!tool) return { ok: false, code: "not_found" };
  const state = verifyState(tool, owner.id);
  if (state === "verified_other") return { ok: false, code: "verified_other" };
  if (state === "verified_mine") return { ok: false, code: "already_verified" };
  if (!(await takeQuota(db, "repo_quota", "key", `verify:${owner.id}`, CHECKS_PER_DAY))) return { ok: false, code: "too_many_checks" };

  let failed: VerifyResult | null;
  if (via === "github_repo" || via === "repo_file") {
    const repo = githubRepoOf(tool);
    if (!repo) return { ok: false, code: "no_github_repo" };
    if (via === "repo_file") {
      const { token } = await verificationToken(db, owner.id, tool.id);
      failed = await checkRepoFile(repo, token);
      await db.prepare("UPDATE verifications SET checked_at = ? WHERE owner_id = ? AND tool_id = ? AND token = ?").bind(nowIso(), owner.id, tool.id, token).run();
    } else {
      const gh = await db.prepare("SELECT github_id FROM owners WHERE id = ?").bind(owner.id).first<{ github_id: string | null }>();
      failed = await checkGithub(env, gh?.github_id ?? null, repo);
    }
  } else {
    const host = siteHost(tool.url);
    if (!host) return { ok: false, code: "bad_host" };
    const { token } = await verificationToken(db, owner.id, tool.id);
    failed = via === "dns" ? await checkDns(host, token) : via === "meta_tag" ? await checkMeta(host, token) : await checkFile(host, token);
    await db.prepare("UPDATE verifications SET checked_at = ? WHERE owner_id = ? AND tool_id = ? AND token = ?").bind(nowIso(), owner.id, tool.id, token).run();
  }
  if (failed) return failed;
  return markVerified(db, owner, tool, method, via);
}

/** 확인을 통과한 뒤: 도구를 이 주인 것으로 하고 「주인 확인됨」을 붙인다(runVerification·runOrderVerification이 함께 씀) */
async function markVerified(db: D1Database, owner: Owner, tool: VerifyTool, method: VerifyMethod, via: CheckMethod | "order"): Promise<VerifyResult> {
  const now = nowIso();
  const before = tool.owner_id;
  const claimed = before !== owner.id;
  // 그사이 다른 사람이 먼저 확인했으면 바꾸지 않는다
  const res = await db
    .prepare("UPDATE tools SET owner_id = ?, ownership = 'verified', verify_method = ?, updated_at = ? WHERE id = ? AND ownership = 'unverified'")
    .bind(owner.id, method, now, tool.id)
    .run();
  if (!res.meta.changes) return { ok: false, code: "verified_other" };
  await db.batch([
    db
      .prepare("INSERT INTO verifications (id, tool_id, owner_id, method, token, status, checked_at, created_at) VALUES (?, ?, ?, ?, '-', 'passed', ?, ?)")
      .bind(newId("ver"), tool.id, owner.id, method, now, now),
    db.prepare("UPDATE verifications SET status = 'passed' WHERE owner_id = ? AND tool_id = ? AND status = 'pending'").bind(owner.id, tool.id),
    // 전 주인의 에이전트가 올려 둔 고침은 새 주인이 볼 일이 아니다
    ...(claimed ? [db.prepare("UPDATE tool_revisions SET state = 'rejected' WHERE tool_id = ? AND state = 'pending'").bind(tool.id)] : []),
  ]);
  await logActivity(db, { actorType: "owner", actorId: owner.id, ownerId: owner.id, action: claimed ? "tool.claim" : "tool.verify", targetType: "tool", targetId: tool.id, detail: { method, via } });
  if (claimed && before) {
    await logActivity(db, { actorType: "system", actorId: null, ownerId: before, action: "tool.claimed_away", targetType: "tool", targetId: tool.id, detail: { method, via } });
  }
  return { ok: true, claimed, method };
}

// ── 유료 진단의 주인 확인과 카드 소유자 확인 잇기(고객 행동 지도 7번, 12/17 대표 「7 진행해」) ──
// 같은 사이트에 한 번 넣은 확인 줄을 양쪽에서 쓴다. 어느 쪽이든 그 줄이 지금 사이트에 있는지 다시 본다.
// 조사 → 카드: 주문 메일과 로그인한 GitHub의 확인된 메일이 같을 때만(주문은 로그인 없이 하므로).
// 카드 → 조사: 로그인한 주인이 소유자 확인을 마친 카드의 줄만(남의 사이트에 붙은 줄로 남이 조사 동의를 받지 못하게).

/** www.를 뗀 이름으로 같은 사이트인지 */
export const sameSite = (a: string, b: string) => a.replace(/^www\./, "") === b.replace(/^www\./, "");

type Check = (host: string, token: string) => Promise<VerifyResult | null>;
const SITE_CHECKS: [proof: "file" | "meta" | "dns", stored: VerifyMethod, check: Check][] = [
  ["file", "well_known_file", checkFile],
  ["meta", "well_known_file", checkMeta],
  ["dns", "dns", checkDns],
];

/** 이 줄이 지금 사이트에 있으면 어느 방법으로 찾았는지, 없으면 null */
export async function findSiteLine(host: string, token: string): Promise<{ proof: "file" | "meta" | "dns"; stored: VerifyMethod } | null> {
  for (const [proof, stored, check] of SITE_CHECKS) if ((await check(host, token)) === null) return { proof, stored };
  return null;
}

/** 이 주인이 같은 메일로 주문해 주인 확인까지 마친 조사(최근 것부터) */
export async function orderLinesFor(db: D1Database, ownerId: string, host: string): Promise<string[]> {
  const { results } = await db
    .prepare(
      `SELECT o.site, o.owner_token FROM orders o JOIN owners w ON w.id = ? AND w.email IS NOT NULL AND w.email != ''
       WHERE lower(o.email) = lower(w.email) AND o.owner_proof IS NOT NULL AND o.owner_token IS NOT NULL AND o.state IN ('paid', 'started', 'done')
       ORDER BY o.paid_at DESC LIMIT 20`,
    )
    .bind(ownerId)
    .all<{ site: string; owner_token: string }>();
  const out: string[] = [];
  for (const r of results) {
    const h = siteHost(r.site);
    if (h && sameSite(h, host) && !out.includes(r.owner_token)) out.push(r.owner_token);
  }
  return out;
}

/** 조사에서 확인한 줄로 카드 소유자 확인을 끝낸다 */
export async function runOrderVerification(db: D1Database, owner: Owner, slug: string): Promise<VerifyResult> {
  const tool = await findVerifyTool(db, slug);
  if (!tool) return { ok: false, code: "not_found" };
  const state = verifyState(tool, owner.id);
  if (state === "verified_other") return { ok: false, code: "verified_other" };
  if (state === "verified_mine") return { ok: false, code: "already_verified" };
  const host = siteHost(tool.url);
  if (!host) return { ok: false, code: "bad_host" };
  const lines = await orderLinesFor(db, owner.id, host);
  if (!lines.length) return { ok: false, code: "no_order" };
  if (!(await takeQuota(db, "repo_quota", "key", `verify:${owner.id}`, CHECKS_PER_DAY))) return { ok: false, code: "too_many_checks" };
  for (const token of lines.slice(0, 3)) {
    const hit = await findSiteLine(host, token);
    if (hit) return markVerified(db, owner, tool, hit.stored, "order");
  }
  return { ok: false, code: "order_line_gone" };
}

/** 이 주인이 소유자 확인을 마친 카드 중 같은 사이트의 확인 줄(사이트 파일·메타 태그·DNS로 확인한 것만) */
export async function cardLinesFor(db: D1Database, ownerId: string, host: string): Promise<string[]> {
  const { results } = await db
    .prepare(
      `SELECT t.url, v.token FROM tools t JOIN verifications v ON v.tool_id = t.id AND v.owner_id = t.owner_id
       WHERE t.owner_id = ? AND t.ownership = 'verified' AND t.status != 'removed' AND v.token != '-' AND v.method IN ('well_known_file', 'dns')
       ORDER BY v.created_at DESC LIMIT 20`,
    )
    .bind(ownerId)
    .all<{ url: string; token: string }>();
  const out: string[] = [];
  for (const r of results) {
    const h = siteHost(r.url);
    if (h && sameSite(h, host) && !out.includes(r.token)) out.push(r.token);
  }
  return out;
}

/** 조사한 사이트의 공개 카드(넣은 주소나 첫 화면 주소가 같은 것) */
export async function cardForSite(db: D1Database, site: string): Promise<string | null> {
  let origin: string;
  try {
    origin = new URL(site).origin;
  } catch {
    return null;
  }
  const norms = [...new Set([site, `${origin}/`].map((u) => normalizeUrl(u)))];
  const hit = await db
    .prepare(`SELECT slug FROM tools WHERE status = 'published' AND url_norm IN (${norms.map(() => "?").join(",")}) LIMIT 1`)
    .bind(...norms)
    .first<{ slug: string }>();
  return hit?.slug ?? null;
}
