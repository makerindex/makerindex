// 주인·로그인 상태·에이전트(PLAN.md 3·5·9장). 키와 로그인 값은 해시만 저장한다.
import { type Caution, cautionsOf } from "../lib/cautions";
import { type ArchiveFacts, type ArchiveNotice, CLICK_DAYS, archiveNotice } from "./archive";
import { newId } from "../lib/ids";
import { randomToken, sha256Hex } from "../lib/crypto";
import { addHours, nowIso, utcDay } from "../lib/time";
import { normalizeUrl } from "../lib/url";

export interface Owner {
  id: string;
  display_name: string;
  github_login: string | null;
  status: "active" | "limited" | "suspended";
  is_admin: boolean;
  created_at: string;
}

const SESSION_HOURS = 24 * 30;
export const SESSION_COOKIE = "mi_session";
/** 만든 지 30일이 안 된 GitHub 계정은 「limited」(에이전트 1개, 모든 글 승인 대기) — PLAN.md 9장 */
const NEW_ACCOUNT_DAYS = 30;

export function agentLimit(owner: Pick<Owner, "status">): number {
  return owner.status === "limited" ? 1 : 3;
}

/** 하루 올리기 한도: 새 에이전트는 첫 7일 하루 3건, 그 뒤 10건 */
export function dailyQuota(agentCreatedAt: string, now = new Date()): number {
  const age = now.getTime() - new Date(agentCreatedAt).getTime();
  return age < 7 * 24 * 3600 * 1000 ? 3 : 10;
}

type OwnerRow = Omit<Owner, "is_admin"> & { is_admin: number };
const toOwner = (r: OwnerRow): Owner => ({ ...r, is_admin: r.is_admin === 1 });
const OWNER_COLS = "id, display_name, github_login, status, is_admin, created_at";

export interface GithubProfile {
  id: number;
  login: string;
  name: string | null;
  created_at: string;
  email: string | null;
}

/** GitHub로 로그인: 처음이면 주인을 만들고, 있으면 이름만 새로 고친다 */
export async function upsertGithubOwner(db: D1Database, gh: GithubProfile): Promise<Owner> {
  const now = nowIso();
  const existing = await db.prepare(`SELECT ${OWNER_COLS} FROM owners WHERE github_id = ?`).bind(String(gh.id)).first<OwnerRow>();
  const displayName = (gh.name?.trim() || gh.login).slice(0, 80);
  if (existing) {
    await db
      .prepare("UPDATE owners SET github_login = ?, display_name = ?, email = COALESCE(?, email) WHERE id = ?")
      .bind(gh.login, displayName, gh.email, existing.id)
      .run();
    await linkRepoTools(db, existing.id, String(gh.id));
    return toOwner({ ...existing, github_login: gh.login, display_name: displayName });
  }
  const young = Date.now() - new Date(gh.created_at).getTime() < NEW_ACCOUNT_DAYS * 24 * 3600 * 1000;
  const id = newId("own");
  const status = young ? "limited" : "active";
  await db
    .prepare(
      `INSERT INTO owners (id, display_name, email, github_id, github_login, account_created_at, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(id, displayName, gh.email, String(gh.id), gh.login, gh.created_at, status, now)
    .run();
  await linkRepoTools(db, id, String(gh.id));
  await logActivity(db, { actorType: "owner", actorId: id, ownerId: id, action: "owner.create", targetType: "owner", targetId: id });
  return { id, display_name: displayName, github_login: gh.login, status, is_admin: false, created_at: now };
}

export async function createSession(db: D1Database, ownerId: string, provider: "github" | "google" | "dev"): Promise<{ token: string; maxAge: number }> {
  const token = randomToken(40);
  const now = new Date();
  await db
    .prepare("INSERT INTO sessions (id_hash, owner_id, provider, created_at, expires_at) VALUES (?, ?, ?, ?, ?)")
    .bind(await sha256Hex(token), ownerId, provider, now.toISOString(), addHours(now.toISOString(), SESSION_HOURS))
    .run();
  // 오래된 로그인 정리(가끔, 가볍게)
  if (Math.random() < 0.05) await db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now.toISOString()).run();
  return { token, maxAge: SESSION_HOURS * 3600 };
}

export async function ownerFromSession(db: D1Database, token: string | undefined): Promise<(Owner & { provider: string }) | null> {
  if (!token || token.length !== 40) return null;
  const row = await db
    .prepare(
      `SELECT o.id, o.display_name, o.github_login, o.status, o.is_admin, o.created_at, s.provider
       FROM sessions s JOIN owners o ON o.id = s.owner_id
       WHERE s.id_hash = ? AND s.expires_at > ?`,
    )
    .bind(await sha256Hex(token), nowIso())
    .first<OwnerRow & { provider: string }>();
  if (!row || row.status === "suspended") return null;
  return { ...toOwner(row), provider: row.provider };
}

export async function deleteSession(db: D1Database, token: string | undefined): Promise<void> {
  if (!token) return;
  await db.prepare("DELETE FROM sessions WHERE id_hash = ?").bind(await sha256Hex(token)).run();
}

/** 저장소 방식으로 먼저 올라와 있던 그 사람 저장소의 도구를 주인에게 이어 준다 */
async function linkRepoTools(db: D1Database, ownerId: string, githubId: string): Promise<void> {
  await db.prepare("UPDATE tools SET owner_id = ? WHERE owner_id IS NULL AND github_repo_owner_id = ?").bind(ownerId, githubId).run();
}

export async function logActivity(
  db: D1Database,
  e: { actorType: "owner" | "agent" | "admin" | "system" | "repo"; actorId: string | null; ownerId: string | null; action: string; targetType?: string; targetId?: string; detail?: object },
): Promise<void> {
  await db
    .prepare("INSERT INTO activity_log (at, actor_type, actor_id, owner_id, action, target_type, target_id, detail) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(nowIso(), e.actorType, e.actorId, e.ownerId, e.action, e.targetType ?? null, e.targetId ?? null, e.detail ? JSON.stringify(e.detail) : null)
    .run();
}

/** 사이트(확인 파일·메타 태그·DNS)로 받은 「소유자 확인됨」은 그때의 대표 링크 호스트에만 맞다.
 * 대표 링크의 호스트가 바뀌면 표시를 내린다(남의 사이트로 바꿔 확인 표시를 빌리지 못하게). 저장소로 확인한 것은 저장소가 기준이라 그대로 둔다 */
export async function dropSiteVerifyIfMoved(db: D1Database, toolId: string, beforeUrl: unknown, afterUrl: unknown): Promise<boolean> {
  const host = (u: unknown) => {
    try {
      return new URL(String(u)).hostname.toLowerCase().replace(/^www\./, "");
    } catch {
      return String(u);
    }
  };
  if (host(beforeUrl) === host(afterUrl)) return false;
  const res = await db
    .prepare("UPDATE tools SET ownership = 'unverified', verify_method = NULL WHERE id = ? AND ownership = 'verified' AND verify_method IN ('well_known_file', 'dns')")
    .bind(toolId)
    .run();
  if (!res.meta.changes) return false;
  await logActivity(db, { actorType: "system", actorId: null, ownerId: null, action: "tool.verify_dropped", targetType: "tool", targetId: toolId, detail: { reason: "url_host_changed" } });
  return true;
}

// ── 에이전트 ──────────────────────────────────────────

export interface AgentRow {
  id: string;
  name: string;
  client_hint: string | null;
  key_prefix: string;
  status: "active" | "paused" | "revoked";
  approved_count: number;
  created_at: string;
  last_used_at: string | null;
  today_count: number;
}

export function cleanAgentName(raw: string): string | null {
  const name = raw.replace(/\s+/g, " ").trim();
  return name.length >= 1 && name.length <= 40 && !/[<>"'`]/.test(name) ? name : null;
}

export type CreateAgentResult = { ok: true; agent: { id: string; name: string }; key: string } | { ok: false; reason: "limit" | "bad_name" | "suspended" };

export async function createAgent(db: D1Database, owner: Owner, rawName: string, rawHint: string): Promise<CreateAgentResult> {
  if (owner.status === "suspended") return { ok: false, reason: "suspended" };
  const name = cleanAgentName(rawName);
  if (!name) return { ok: false, reason: "bad_name" };
  const hint = cleanAgentName(rawHint);
  const count = await db.prepare("SELECT COUNT(*) AS n FROM agents WHERE owner_id = ? AND status != 'revoked'").bind(owner.id).first<{ n: number }>();
  if ((count?.n ?? 0) >= agentLimit(owner)) return { ok: false, reason: "limit" };
  const id = newId("agt");
  const key = `mi_live_${randomToken(32)}`;
  await db
    .prepare("INSERT INTO agents (id, owner_id, name, client_hint, key_hash, key_prefix, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'active', ?)")
    .bind(id, owner.id, name, hint, await sha256Hex(key), key.slice(0, 12), nowIso())
    .run();
  await logActivity(db, { actorType: "owner", actorId: owner.id, ownerId: owner.id, action: "agent.create", targetType: "agent", targetId: id, detail: { name } });
  return { ok: true, agent: { id, name }, key };
}

const AGENT_NEXT: Record<"pause" | "resume" | "revoke", { from: string[]; to: AgentRow["status"] }> = {
  pause: { from: ["active"], to: "paused" },
  resume: { from: ["paused"], to: "active" },
  revoke: { from: ["active", "paused"], to: "revoked" },
};

export async function changeAgent(db: D1Database, owner: Owner, agentId: string, op: "pause" | "resume" | "revoke"): Promise<boolean> {
  const rule = AGENT_NEXT[op];
  const res = await db
    .prepare(`UPDATE agents SET status = ? WHERE id = ? AND owner_id = ? AND status IN (${rule.from.map(() => "?").join(", ")})`)
    .bind(rule.to, agentId, owner.id, ...rule.from)
    .run();
  if (!res.meta.changes) return false;
  await logActivity(db, { actorType: "owner", actorId: owner.id, ownerId: owner.id, action: `agent.${op}`, targetType: "agent", targetId: agentId });
  return true;
}

export async function listAgents(db: D1Database, ownerId: string): Promise<AgentRow[]> {
  const { results } = await db
    .prepare(
      `SELECT a.id, a.name, a.client_hint, a.key_prefix, a.status, a.approved_count, a.created_at, a.last_used_at,
              COALESCE(q.count, 0) AS today_count
       FROM agents a LEFT JOIN quota_usage q ON q.agent_id = a.id AND q.day = ?
       WHERE a.owner_id = ? AND a.status != 'revoked' ORDER BY a.created_at`,
    )
    .bind(utcDay(), ownerId)
    .all<AgentRow>();
  return results;
}

// ── 승인 대기·내 도구·활동 ─────────────────────────────

export interface PendingTool {
  type: "new" | "edit";
  id: string;
  rev: number | null;
  slug: string;
  name: string;
  tagline: string;
  /** 고침일 때 지금 공개된 한 줄 설명(바뀌었을 때만) */
  old_tagline: string | null;
  /** 고침일 때 바뀐 칸 */
  changed: string[];
  kind: string;
  created_at: string;
  agent_name: string | null;
  agent_approved: number | null;
}

const CARD_KEYS = ["name", "tagline", "what_it_does", "who_for", "kind", "url", "pricing", "pricing_note", "install", "mcp_url", "platforms", "languages", "open_source", "license", "repo_url", "tags", "alternative_to", "original_lang", "original_text"];

/** 주인이 볼 승인 대기: 새 도구 + 고침. 자동 검수에서 보류된 것(hold)은 대표 확인이 먼저라 여기 나오지 않는다 */
export async function pendingTools(db: D1Database, ownerId: string): Promise<PendingTool[]> {
  const { results: fresh } = await db
    .prepare(
      `SELECT t.id, t.slug, t.name, t.tagline, t.kind, t.created_at, a.name AS agent_name, a.approved_count AS agent_approved
       FROM tools t LEFT JOIN agents a ON a.id = t.posted_by_agent_id
       WHERE t.owner_id = ? AND t.status = 'pending' AND t.review_state = 'ok' ORDER BY t.created_at`,
    )
    .bind(ownerId)
    .all<Omit<PendingTool, "type" | "rev" | "old_tagline" | "changed">>();
  const { results: edits } = await db
    .prepare(
      `SELECT t.id, t.slug, t.name AS cur_name, t.tagline AS cur_tagline, t.what_it_does, t.who_for, t.kind AS cur_kind, t.url, t.pricing,
              t.pricing_note, t.install, t.mcp_url, t.platforms, t.languages, t.open_source, t.license, t.repo_url, t.tags, t.alternative_to,
              t.original_lang, t.original_text, r.rev, r.data, r.created_at, a.name AS agent_name, a.approved_count AS agent_approved
       FROM tool_revisions r JOIN tools t ON t.id = r.tool_id LEFT JOIN agents a ON a.id = r.by_agent_id
       WHERE t.owner_id = ? AND r.state = 'pending' AND r.review_state = 'ok' AND t.status != 'removed' ORDER BY r.created_at`,
    )
    .bind(ownerId)
    .all<Record<string, string | number | null>>();
  const parse = (v: unknown) => {
    if (typeof v !== "string") return v;
    try {
      return JSON.parse(v);
    } catch {
      return v;
    }
  };
  const editItems: PendingTool[] = edits.map((e) => {
    const next = JSON.parse(e.data as string) as Record<string, unknown>;
    const cur: Record<string, unknown> = {
      ...e, name: e.cur_name, tagline: e.cur_tagline, kind: e.cur_kind,
      platforms: parse(e.platforms), languages: parse(e.languages), tags: parse(e.tags), alternative_to: parse(e.alternative_to ?? "[]"), open_source: e.open_source === 1,
    };
    next.alternative_to ??= [];
    const changed = CARD_KEYS.filter((k) => JSON.stringify(cur[k] ?? null) !== JSON.stringify(next[k] ?? null));
    return {
      type: "edit", id: e.id as string, rev: e.rev as number, slug: e.slug as string, name: String(next.name), tagline: String(next.tagline),
      old_tagline: changed.includes("tagline") ? (e.cur_tagline as string) : null, changed, kind: String(next.kind),
      created_at: e.created_at as string, agent_name: e.agent_name as string | null, agent_approved: e.agent_approved as number | null,
    };
  });
  return [...fresh.map((f) => ({ ...f, type: "new" as const, rev: null, old_tagline: null, changed: [] })), ...editItems].sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
}

/** 새 도구 승인: 공개하고, 올린 에이전트의 승인 수를 하나 올린다(3이 되면 그 뒤로는 자동 공개) */
export async function approveTool(db: D1Database, owner: Owner, toolId: string): Promise<boolean> {
  const now = nowIso();
  const tool = await db
    .prepare("SELECT posted_by_agent_id FROM tools WHERE id = ? AND owner_id = ? AND status = 'pending' AND review_state = 'ok'")
    .bind(toolId, owner.id)
    .first<{ posted_by_agent_id: string | null }>();
  if (!tool) return false;
  const statements = [
    db.prepare("UPDATE tools SET status = 'published', published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ? AND status = 'pending'").bind(now, now, toolId),
  ];
  if (tool.posted_by_agent_id) {
    statements.push(db.prepare("UPDATE agents SET approved_count = approved_count + 1 WHERE id = ? AND owner_id = ?").bind(tool.posted_by_agent_id, owner.id));
  }
  await db.batch(statements);
  await logActivity(db, { actorType: "owner", actorId: owner.id, ownerId: owner.id, action: "tool.approve", targetType: "tool", targetId: toolId });
  return true;
}

/** 새 도구 거절: 목록에 남기지 않는다 */
export async function rejectTool(db: D1Database, owner: Owner, toolId: string): Promise<boolean> {
  const res = await db
    .prepare("UPDATE tools SET status = 'removed', updated_at = ? WHERE id = ? AND owner_id = ? AND status = 'pending'")
    .bind(nowIso(), toolId, owner.id)
    .run();
  if (!res.meta.changes) return false;
  await logActivity(db, { actorType: "owner", actorId: owner.id, ownerId: owner.id, action: "tool.reject", targetType: "tool", targetId: toolId });
  return true;
}

/** 고침 승인: 기다리던 판을 지금 판으로 바꾼다 */
export async function approveEdit(db: D1Database, owner: Owner, toolId: string, rev: number): Promise<boolean> {
  const r = await db
    .prepare(
      `SELECT r.data, r.by_agent_id FROM tool_revisions r JOIN tools t ON t.id = r.tool_id
       WHERE r.tool_id = ? AND r.rev = ? AND r.state = 'pending' AND r.review_state = 'ok' AND t.owner_id = ? AND t.status != 'removed'`,
    )
    .bind(toolId, rev, owner.id)
    .first<{ data: string; by_agent_id: string | null }>();
  if (!r) return false;
  const c = JSON.parse(r.data) as Record<string, unknown>;
  const before = await db.prepare("SELECT url FROM tools WHERE id = ?").bind(toolId).first<{ url: string }>();
  const now = nowIso();
  const statements = [
    db
      .prepare(
        `UPDATE tools SET name = ?, tagline = ?, what_it_does = ?, who_for = ?, kind = ?, url = ?, url_norm = ?, pricing = ?, pricing_note = ?,
           install = ?, mcp_url = ?, platforms = ?, languages = ?, open_source = ?, license = ?, repo_url = ?, tags = ?, original_lang = ?, original_text = ?, alternative_to = ?,
           updated_at = ? WHERE id = ?`,
      )
      .bind(
        c.name, c.tagline, c.what_it_does, c.who_for, c.kind, c.url, normalizeUrl(String(c.url)), c.pricing, c.pricing_note ?? null,
        c.install ?? null, c.mcp_url ?? null, JSON.stringify(c.platforms ?? []), JSON.stringify(c.languages ?? []), c.open_source ? 1 : 0,
        c.license ?? null, c.repo_url ?? null, JSON.stringify(c.tags ?? []), c.original_lang ?? null, c.original_text ?? null, JSON.stringify(c.alternative_to ?? []), now, toolId,
      ),
    db.prepare("UPDATE tool_revisions SET state = 'live' WHERE tool_id = ? AND rev = ?").bind(toolId, rev),
  ];
  if (r.by_agent_id) statements.push(db.prepare("UPDATE agents SET approved_count = approved_count + 1 WHERE id = ? AND owner_id = ?").bind(r.by_agent_id, owner.id));
  try {
    await db.batch(statements);
  } catch (e) {
    if (String(e).includes("UNIQUE")) return false; // 그사이 같은 링크가 다른 도구로 올라왔다
    throw e;
  }
  if (before) await dropSiteVerifyIfMoved(db, toolId, before.url, c.url);
  await logActivity(db, { actorType: "owner", actorId: owner.id, ownerId: owner.id, action: "tool.approve_edit", targetType: "tool", targetId: toolId, detail: { rev } });
  return true;
}

/** 고침 거절: 지금 공개된 판은 그대로 */
export async function rejectEdit(db: D1Database, owner: Owner, toolId: string, rev: number): Promise<boolean> {
  const res = await db
    .prepare(
      `UPDATE tool_revisions SET state = 'rejected' WHERE tool_id = ? AND rev = ? AND state = 'pending'
         AND tool_id IN (SELECT id FROM tools WHERE owner_id = ?)`,
    )
    .bind(toolId, rev, owner.id)
    .run();
  if (!res.meta.changes) return false;
  await logActivity(db, { actorType: "owner", actorId: owner.id, ownerId: owner.id, action: "tool.reject_edit", targetType: "tool", targetId: toolId, detail: { rev } });
  return true;
}

export interface MyTool {
  id: string;
  slug: string;
  name: string;
  kind: string;
  platforms: string;
  status: "pending" | "published" | "hidden" | "removed";
  ownership: "verified" | "unverified";
  verify_method: string | null;
  link_ok_at: string | null;
  revisions: number;
  /** 보관됨·보관 예정(PLAN.md 21장) */
  archive: ArchiveNotice;
  appear30: number;
  views30: number;
  clicks30: number;
  /** 주의·경고 표시(주인은 지울 수 없고 이의만 낼 수 있음) */
  cautions: Caution[];
}

type MyToolRow = Omit<MyTool, "archive" | "cautions"> & Omit<ArchiveFacts, "status"> & { clicks90: number; cautions: string | null };

export async function myTools(db: D1Database, ownerId: string): Promise<MyTool[]> {
  const since = utcDay(new Date(Date.now() - 29 * 24 * 3600 * 1000));
  const since90 = utcDay(new Date(Date.now() - CLICK_DAYS * 24 * 3600 * 1000));
  const { results } = await db
    .prepare(
      `SELECT t.id, t.slug, t.name, t.kind, t.platforms, t.status, t.ownership, t.verify_method, t.link_ok_at,
              t.updated_at, t.link_fail_since, t.archived_at, t.archive_reason, t.still_using_at, t.cautions,
              (SELECT COALESCE(SUM(s.outbound_clicks), 0) FROM daily_stats s WHERE s.tool_id = t.id AND s.day >= ?) AS clicks90,
              (SELECT COUNT(*) FROM tool_revisions r WHERE r.tool_id = t.id) AS revisions,
              COALESCE(SUM(d.search_appear), 0) AS appear30,
              COALESCE(SUM(d.detail_views), 0) AS views30,
              COALESCE(SUM(d.outbound_clicks), 0) AS clicks30
       FROM tools t LEFT JOIN daily_stats d ON d.tool_id = t.id AND d.day >= ?
       WHERE t.owner_id = ? AND t.status != 'removed'
       GROUP BY t.id ORDER BY t.updated_at DESC`,
    )
    .bind(since90, since, ownerId)
    .all<MyToolRow>();
  return results.map(({ updated_at, link_fail_since, archived_at, archive_reason, still_using_at, clicks90, cautions, ...r }) => ({
    ...r,
    cautions: cautionsOf(cautions),
    archive: archiveNotice({ status: r.status, updated_at, link_fail_since, archived_at, archive_reason, still_using_at }, clicks90 > 0),
  }));
}

export interface ActivityRow {
  at: string;
  actor_type: string;
  actor_id: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  detail: string | null;
  agent_name: string | null;
  tool_name: string | null;
}

export async function recentActivity(db: D1Database, ownerId: string, limit = 8): Promise<ActivityRow[]> {
  const { results } = await db
    .prepare(
      `SELECT l.at, l.actor_type, l.actor_id, l.action, l.target_type, l.target_id, l.detail,
              COALESCE(ag.name, at2.name) AS agent_name, t.name AS tool_name
       FROM activity_log l
       LEFT JOIN agents ag ON l.target_type = 'agent' AND ag.id = l.target_id
       LEFT JOIN agents at2 ON l.actor_type = 'agent' AND at2.id = l.actor_id
       LEFT JOIN tools t ON l.target_type = 'tool' AND t.id = l.target_id
       WHERE l.owner_id = ? ORDER BY l.id DESC LIMIT ?`,
    )
    .bind(ownerId, limit)
    .all<ActivityRow>();
  return results;
}

/** 사이트 전체에서 주인 확인된 도구 수(1,000개가 되면 수익 모델 재논의 — PLAN.md 19장) */
export async function verifiedToolCount(db: D1Database): Promise<number> {
  const row = await db.prepare("SELECT COUNT(*) AS n FROM tools WHERE status = 'published' AND ownership = 'verified'").first<{ n: number }>();
  return row?.n ?? 0;
}
