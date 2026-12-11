// 주인 증명·넘겨받기(PLAN.md 4·9장). 방법 셋: GitHub 저장소 주인 / 사이트의 확인 파일 / 도메인 TXT 기록.
// 확인되면 도구가 이 주인 것이 되고(넘겨받기) 「주인 확인됨」이 붙는다.
import type { Env } from "../env";
import { randomToken } from "../lib/crypto";
import { newId } from "../lib/ids";
import { nowIso } from "../lib/time";
import { type Owner, logActivity } from "./owners";
import { takeQuota } from "./publish";

export const VERIFY_METHODS = ["github_repo", "well_known_file", "dns"] as const;
export type VerifyMethod = (typeof VERIFY_METHODS)[number];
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
  | "dns_unavailable";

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

async function checkFile(host: string, token: string): Promise<VerifyResult | null> {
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

async function checkDns(host: string, token: string): Promise<VerifyResult | null> {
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
export async function runVerification(db: D1Database, env: Env, owner: Owner, slug: string, method: VerifyMethod): Promise<VerifyResult> {
  const tool = await findVerifyTool(db, slug);
  if (!tool) return { ok: false, code: "not_found" };
  const state = verifyState(tool, owner.id);
  if (state === "verified_other") return { ok: false, code: "verified_other" };
  if (state === "verified_mine") return { ok: false, code: "already_verified" };
  if (!(await takeQuota(db, "repo_quota", "key", `verify:${owner.id}`, CHECKS_PER_DAY))) return { ok: false, code: "too_many_checks" };

  let failed: VerifyResult | null;
  if (method === "github_repo") {
    const repo = githubRepoOf(tool);
    if (!repo) return { ok: false, code: "no_github_repo" };
    const gh = await db.prepare("SELECT github_id FROM owners WHERE id = ?").bind(owner.id).first<{ github_id: string | null }>();
    failed = await checkGithub(env, gh?.github_id ?? null, repo);
  } else {
    const host = siteHost(tool.url);
    if (!host) return { ok: false, code: "bad_host" };
    const { token } = await verificationToken(db, owner.id, tool.id);
    failed = method === "dns" ? await checkDns(host, token) : await checkFile(host, token);
    await db.prepare("UPDATE verifications SET checked_at = ? WHERE owner_id = ? AND tool_id = ? AND token = ?").bind(nowIso(), owner.id, tool.id, token).run();
  }
  if (failed) return failed;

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
  await logActivity(db, { actorType: "owner", actorId: owner.id, ownerId: owner.id, action: claimed ? "tool.claim" : "tool.verify", targetType: "tool", targetId: tool.id, detail: { method } });
  if (claimed && before) {
    await logActivity(db, { actorType: "system", actorId: null, ownerId: before, action: "tool.claimed_away", targetType: "tool", targetId: tool.id, detail: { method } });
  }
  return { ok: true, claimed, method };
}
