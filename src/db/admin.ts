// 대표 관리 화면(/admin, PLAN.md 4·16장): 신고·내림 요청(24시간), AI 보류 글, 정지. 대표(owners.is_admin)만.
import type { Card } from "../lib/card";
import { nowIso } from "../lib/time";
import { applyCard, wouldAutoPublish } from "./manage";
import { type Owner, logActivity, verifiedToolCount } from "./owners";
import { reportCode } from "./reports";

export interface OpenReport {
  id: string;
  code: string;
  kind: string;
  note: string | null;
  reporter_email: string | null;
  created_at: string;
  due_at: string;
  auto_hidden: number;
  tool_id: string | null;
  slug: string | null;
  name: string | null;
  tool_status: string | null;
  ownership: string | null;
  hidden_by: string | null;
  owner_id: string | null;
  owner_name: string | null;
  owner_is_admin: number | null;
  /** 주의·경고 표시(JSON 배열)와 누가 정했나 */
  cautions: string | null;
  caution_by: string | null;
  /** 이 주인의 도구에 온 신고 수(이번 것 포함) */
  owner_reports: number;
}

export interface HeldItem {
  type: "new" | "edit";
  tool_id: string;
  rev: number | null;
  slug: string;
  name: string;
  tagline: string;
  kind: string;
  codes: string[];
  by: string;
  owner_name: string | null;
  created_at: string;
}

export interface SuspendedOwner {
  id: string;
  display_name: string;
  github_login: string | null;
  suspended_at: string | null;
  suspended_note: string | null;
}

export interface AdminLogRow {
  at: string;
  action: string;
  tool_name: string | null;
  detail: string | null;
}

export interface AdminOverview {
  reports: OpenReport[];
  held: HeldItem[];
  suspended: SuspendedOwner[];
  log: AdminLogRow[];
  verifiedCount: number;
}

const parseCodes = (s: string | null) => {
  try {
    const v = JSON.parse(s ?? "[]");
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
};

export async function adminOverview(db: D1Database): Promise<AdminOverview> {
  const [reports, heldNew, heldEdits, suspended, log, verifiedCount] = await Promise.all([
    db
      .prepare(
        `SELECT r.id, r.kind, r.note, r.reporter_email, r.created_at, r.due_at, r.auto_hidden, r.tool_id,
                t.slug, t.name, t.status AS tool_status, t.ownership, t.hidden_by, t.owner_id, o.display_name AS owner_name, o.is_admin AS owner_is_admin, t.cautions, t.caution_by,
                (SELECT COUNT(*) FROM reports r2 JOIN tools t2 ON t2.id = r2.tool_id WHERE t2.owner_id = t.owner_id) AS owner_reports
         FROM reports r LEFT JOIN tools t ON t.id = r.tool_id LEFT JOIN owners o ON o.id = t.owner_id
         WHERE r.status = 'open' ORDER BY r.due_at`,
      )
      .all<Omit<OpenReport, "code">>(),
    db
      .prepare(
        `SELECT t.id, t.slug, t.name, t.tagline, t.kind, t.review_codes, t.created_at, t.github_repo, a.name AS agent_name, o.display_name AS owner_name
         FROM tools t LEFT JOIN agents a ON a.id = t.posted_by_agent_id LEFT JOIN owners o ON o.id = t.owner_id
         WHERE t.status = 'pending' AND t.review_state = 'hold' ORDER BY t.created_at`,
      )
      .all<{ id: string; slug: string; name: string; tagline: string; kind: string; review_codes: string | null; created_at: string; github_repo: string | null; agent_name: string | null; owner_name: string | null }>(),
    db
      .prepare(
        `SELECT r.tool_id, r.rev, r.data, r.created_at, r.by_system, t.slug, t.name, t.kind, t.github_repo, a.name AS agent_name, o.display_name AS owner_name
         FROM tool_revisions r JOIN tools t ON t.id = r.tool_id LEFT JOIN agents a ON a.id = r.by_agent_id LEFT JOIN owners o ON o.id = t.owner_id
         WHERE r.state = 'pending' AND r.review_state = 'hold' AND t.status != 'removed' ORDER BY r.created_at`,
      )
      .all<{ tool_id: string; rev: number; data: string; created_at: string; by_system: string | null; slug: string; name: string; kind: string; github_repo: string | null; agent_name: string | null; owner_name: string | null }>(),
    db.prepare("SELECT id, display_name, github_login, suspended_at, suspended_note FROM owners WHERE status = 'suspended' ORDER BY suspended_at DESC").all<SuspendedOwner>(),
    db
      .prepare(
        `SELECT l.at, l.action, t.name AS tool_name, l.detail FROM activity_log l LEFT JOIN tools t ON l.target_type = 'tool' AND t.id = l.target_id
         WHERE l.actor_type = 'admin' ORDER BY l.id DESC LIMIT 10`,
      )
      .all<AdminLogRow>(),
    verifiedToolCount(db),
  ]);
  const by = (agent: string | null, repo: string | null, system: string | null) => (system === "repo_publish" || (!agent && repo) ? `repo:${repo ?? ""}` : agent ? `agent:${agent}` : "owner");
  const held: HeldItem[] = [
    ...heldNew.results.map((t) => ({
      type: "new" as const, tool_id: t.id, rev: null, slug: t.slug, name: t.name, tagline: t.tagline, kind: t.kind,
      codes: parseCodes(t.review_codes), by: by(t.agent_name, t.github_repo, null), owner_name: t.owner_name, created_at: t.created_at,
    })),
    ...heldEdits.results.map((r) => {
      let card: Partial<Card> = {};
      try {
        card = JSON.parse(r.data) as Card;
      } catch {
        /* 깨진 판 */
      }
      return {
        type: "edit" as const, tool_id: r.tool_id, rev: r.rev, slug: r.slug, name: card.name ?? r.name, tagline: card.tagline ?? "", kind: r.kind,
        codes: [], by: by(r.agent_name, r.github_repo, r.by_system), owner_name: r.owner_name, created_at: r.created_at,
      };
    }),
  ].sort((a, b) => a.created_at.localeCompare(b.created_at));
  return {
    reports: reports.results.map((r) => ({ ...r, code: reportCode(r.id) })),
    held,
    suspended: suspended.results,
    log: log.results,
    verifiedCount,
  };
}

async function adminLog(db: D1Database, admin: Owner, action: string, toolId: string | null, ownerId: string | null, detail?: object) {
  await logActivity(db, { actorType: "admin", actorId: admin.id, ownerId, action, targetType: toolId ? "tool" : ownerId ? "owner" : undefined, targetId: toolId ?? ownerId ?? undefined, detail });
}

/** 신고 처리. remove: 내림 확정(가져온 도구면 다시 가져오지 않게 막는다) / dismiss: 문제없음(신고로 숨겼으면 다시 보이기) */
export async function resolveReport(db: D1Database, admin: Owner, reportId: string, op: "remove" | "dismiss"): Promise<boolean> {
  const r = await db
    .prepare("SELECT r.id, r.tool_id, t.owner_id, t.url_norm, t.source, t.hidden_by, t.status FROM reports r LEFT JOIN tools t ON t.id = r.tool_id WHERE r.id = ? AND r.status = 'open'")
    .bind(reportId)
    .first<{ id: string; tool_id: string | null; owner_id: string | null; url_norm: string | null; source: string | null; hidden_by: string | null; status: string | null }>();
  if (!r) return false;
  const now = nowIso();
  const statements: D1PreparedStatement[] = [];
  if (op === "remove") {
    if (r.tool_id) {
      statements.push(db.prepare("UPDATE tools SET status = 'removed', hidden_by = 'report', updated_at = ? WHERE id = ?").bind(now, r.tool_id));
      if (r.source?.startsWith("import") && r.url_norm) {
        statements.push(db.prepare("INSERT INTO takedown_blocklist (url_norm, reason, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING").bind(r.url_norm, reportCode(r.id), now));
      }
      // 같은 도구에 열린 신고는 함께 닫는다
      statements.push(db.prepare("UPDATE reports SET status = 'resolved', action = 'removed', resolved_at = ? WHERE tool_id = ? AND status = 'open'").bind(now, r.tool_id));
    } else {
      statements.push(db.prepare("UPDATE reports SET status = 'resolved', action = 'removed', resolved_at = ? WHERE id = ?").bind(now, r.id));
    }
  } else {
    const restore = r.tool_id && r.status === "hidden" && r.hidden_by === "report";
    if (restore) statements.push(db.prepare("UPDATE tools SET status = 'published', hidden_by = NULL, updated_at = ? WHERE id = ?").bind(now, r.tool_id));
    statements.push(db.prepare("UPDATE reports SET status = 'rejected', action = ?, resolved_at = ? WHERE id = ?").bind(restore ? "restored" : "dismissed", now, r.id));
  }
  await db.batch(statements);
  await adminLog(db, admin, op === "remove" ? "report.remove" : "report.dismiss", r.tool_id, r.owner_id, { report: reportCode(r.id) });
  return true;
}

/** AI 보류 글 결정. 통과하면 원래 자동 공개였을 글은 공개, 아니면 주인 승인 대기로 넘긴다 */
export async function decideHeld(db: D1Database, admin: Owner, toolId: string, rev: number | null, op: "approve" | "reject"): Promise<boolean> {
  const now = nowIso();
  if (rev === null) {
    const t = await db
      .prepare("SELECT id, owner_id, posted_by_agent_id, publish_method FROM tools WHERE id = ? AND status = 'pending' AND review_state = 'hold'")
      .bind(toolId)
      .first<{ id: string; owner_id: string | null; posted_by_agent_id: string | null; publish_method: string }>();
    if (!t) return false;
    if (op === "reject") {
      await db.prepare("UPDATE tools SET status = 'removed', hidden_by = 'admin', updated_at = ? WHERE id = ?").bind(now, t.id).run();
    } else {
      // 웹 등록(/submit)은 주인이 직접 올린 것(에이전트 없는 key 방식)이라 보류만 풀리면 바로 공개
      const publish = await wouldAutoPublish(db, { agentId: t.posted_by_agent_id, system: t.publish_method === "repo" ? "repo_publish" : null, ownerId: t.owner_id, byOwner: t.publish_method === "key" && !t.posted_by_agent_id });
      await db
        .prepare(`UPDATE tools SET review_state = 'ok', status = ?, published_at = CASE WHEN ? = 'published' THEN COALESCE(published_at, ?) ELSE published_at END, updated_at = ? WHERE id = ?`)
        .bind(publish ? "published" : "pending", publish ? "published" : "pending", now, now, t.id)
        .run();
      await db.prepare("UPDATE tool_revisions SET review_state = 'ok' WHERE tool_id = ? AND state = 'live'").bind(t.id).run();
    }
    await adminLog(db, admin, op === "approve" ? "held.approve" : "held.reject", t.id, t.owner_id);
    return true;
  }
  const r = await db
    .prepare(
      `SELECT r.data, r.by_agent_id, r.by_owner_id, r.by_system, t.owner_id FROM tool_revisions r JOIN tools t ON t.id = r.tool_id
       WHERE r.tool_id = ? AND r.rev = ? AND r.state = 'pending' AND r.review_state = 'hold' AND t.status != 'removed'`,
    )
    .bind(toolId, rev)
    .first<{ data: string; by_agent_id: string | null; by_owner_id: string | null; by_system: string | null; owner_id: string | null }>();
  if (!r) return false;
  if (op === "reject") {
    await db.prepare("UPDATE tool_revisions SET state = 'rejected' WHERE tool_id = ? AND rev = ?").bind(toolId, rev).run();
  } else {
    const live = await wouldAutoPublish(db, { agentId: r.by_agent_id, system: r.by_system, ownerId: r.owner_id, byOwner: !!r.by_owner_id && !r.by_agent_id });
    if (live) {
      if (!(await applyCard(db, toolId, JSON.parse(r.data) as Card))) return false;
      await db.prepare("UPDATE tool_revisions SET state = 'live', review_state = 'ok' WHERE tool_id = ? AND rev = ?").bind(toolId, rev).run();
    } else {
      // 주인 승인 대기로(대시보드 「고침」에 뜬다)
      await db.prepare("UPDATE tool_revisions SET review_state = 'ok' WHERE tool_id = ? AND rev = ?").bind(toolId, rev).run();
    }
  }
  await adminLog(db, admin, op === "approve" ? "held.approve" : "held.reject", toolId, r.owner_id, { rev });
  return true;
}

/** 주인 정지: 공개 도구를 모두 숨기고 로그인을 끊는다(에이전트 키도 쓰지 못한다) */
export async function suspendOwner(db: D1Database, admin: Owner, ownerId: string, note: string): Promise<boolean> {
  if (ownerId === admin.id) return false;
  const now = nowIso();
  const res = await db
    .prepare("UPDATE owners SET status = 'suspended', suspended_at = ?, suspended_note = ? WHERE id = ? AND status != 'suspended' AND is_admin = 0")
    .bind(now, note.slice(0, 200) || null, ownerId)
    .run();
  if (!res.meta.changes) return false;
  await db.batch([
    db.prepare("UPDATE tools SET status = 'hidden', hidden_by = 'admin', updated_at = ? WHERE owner_id = ? AND status = 'published'").bind(now, ownerId),
    db.prepare("DELETE FROM sessions WHERE owner_id = ?").bind(ownerId),
  ]);
  await adminLog(db, admin, "owner.suspend", null, ownerId, { note });
  return true;
}

/** 정지 풀기: 정지 때 숨긴 도구를 다시 보이게 한다. 만든 지 30일 안 된 계정이면 limited로 */
export async function unsuspendOwner(db: D1Database, admin: Owner, ownerId: string): Promise<boolean> {
  const o = await db.prepare("SELECT account_created_at FROM owners WHERE id = ? AND status = 'suspended'").bind(ownerId).first<{ account_created_at: string | null }>();
  if (!o) return false;
  const young = !!o.account_created_at && Date.now() - Date.parse(o.account_created_at) < 30 * 24 * 3600 * 1000;
  const now = nowIso();
  await db.batch([
    db.prepare("UPDATE owners SET status = ?, suspended_at = NULL, suspended_note = NULL WHERE id = ?").bind(young ? "limited" : "active", ownerId),
    db.prepare("UPDATE tools SET status = 'published', hidden_by = NULL, updated_at = ? WHERE owner_id = ? AND status = 'hidden' AND hidden_by = 'admin' AND review_state = 'ok'").bind(now, ownerId),
  ]);
  await adminLog(db, admin, "owner.unsuspend", null, ownerId);
  return true;
}

