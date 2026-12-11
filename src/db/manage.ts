// 주인의 도구 관리(PLAN.md 4장 「도구 고치기·이력」): 직접 고치기, 판 이력, 예전 판으로 되돌리기, 내리기·다시 올리기.
// 관리 화면(대표)이 보류 글을 공개할 때도 여기 applyCard를 쓴다.
import { type Card, checkCard } from "../lib/card";
import type { ReviewResult } from "../lib/review";
import { nowIso } from "../lib/time";
import { AUTO_PUBLISH_AFTER, CARD_COLS, CARD_SET, type CardRow, addRevision, cardValues, changedFields, linkTaken, rowToCard } from "./publish";
import { type Owner, logActivity } from "./owners";
import type { ArchiveFacts } from "./archive";

export interface ManageTool {
  id: string;
  slug: string;
  name: string;
  status: "pending" | "published" | "hidden";
  ownership: "verified" | "unverified";
  verify_method: string | null;
  publish_method: "repo" | "key" | "import";
  github_repo: string | null;
  hidden_by: "owner" | "report" | "admin" | null;
  review_state: "ok" | "hold";
  card: Card;
  /** 보관 판단에 쓰는 사실들(PLAN.md 21장) */
  life: Omit<ArchiveFacts, "status">;
}

export interface RevisionRow {
  rev: number;
  created_at: string;
  state: "live" | "pending" | "rejected";
  review_state: "ok" | "hold";
  by: { kind: "agent" | "owner" | "repo" | "revert" | "admin" | "import"; name: string };
  changed: string[];
  current: boolean;
  /** 되돌리기 단추를 보여 줄지(지금 판이 아닌 예전 공개 판) */
  revertible: boolean;
  revertedFrom: number | null;
}

type ToolRow = Omit<ManageTool, "card" | "life"> & CardRow & Omit<ArchiveFacts, "status">;

async function loadTool(db: D1Database, where: string, ...binds: unknown[]): Promise<ManageTool | null> {
  const row = await db
    .prepare(
      `SELECT id, slug, status, ownership, verify_method, publish_method, github_repo, hidden_by, review_state,
              updated_at, link_fail_since, archived_at, archive_reason, still_using_at, ${CARD_COLS}
       FROM tools WHERE ${where} AND status != 'removed'`,
    )
    .bind(...binds)
    .first<ToolRow>();
  if (!row) return null;
  const { id, slug, status, ownership, verify_method, publish_method, github_repo, hidden_by, review_state, updated_at, link_fail_since, archived_at, archive_reason, still_using_at, ...cardRow } =
    row;
  const card = rowToCard(cardRow as CardRow);
  const life = { updated_at, link_fail_since, archived_at, archive_reason, still_using_at };
  return { id, slug, name: card.name, status, ownership, verify_method, publish_method, github_repo, hidden_by, review_state, card, life };
}

export const ownerToolBySlug = (db: D1Database, ownerId: string, slug: string) => loadTool(db, "slug = ? AND owner_id = ?", slug, ownerId);

/** 판 이력: 새 판이 위. 바뀐 칸은 바로 앞 공개 판과 비교한다 */
export async function toolRevisions(db: D1Database, tool: ManageTool): Promise<RevisionRow[]> {
  const { results } = await db
    .prepare(
      `SELECT r.rev, r.data, r.state, r.review_state, r.created_at, r.by_agent_id, r.by_owner_id, r.by_system, a.name AS agent_name, o.display_name AS owner_name
       FROM tool_revisions r LEFT JOIN agents a ON a.id = r.by_agent_id LEFT JOIN owners o ON o.id = r.by_owner_id
       WHERE r.tool_id = ? ORDER BY r.rev`,
    )
    .bind(tool.id)
    .all<{ rev: number; data: string; state: RevisionRow["state"]; review_state: RevisionRow["review_state"]; created_at: string; by_agent_id: string | null; by_owner_id: string | null; by_system: string | null; agent_name: string | null; owner_name: string | null }>();
  const liveRevs = results.filter((r) => r.state === "live").map((r) => r.rev);
  const currentRev = liveRevs.length ? Math.max(...liveRevs) : null;
  let prevLive: Card | null = null;
  const rows: RevisionRow[] = [];
  for (const r of results) {
    let card: Card | null = null;
    try {
      card = JSON.parse(r.data) as Card;
    } catch {
      /* 깨진 판은 바뀐 칸 없이 보여 준다 */
    }
    const sys = r.by_system ?? "";
    const revertedFrom = sys.startsWith("revert:") ? Number(sys.slice(7)) || null : null;
    const by: RevisionRow["by"] = revertedFrom
      ? { kind: "revert", name: r.owner_name ?? "" }
      : sys === "repo_publish"
        ? { kind: "repo", name: tool.github_repo ?? "" }
        : sys === "admin"
          ? { kind: "admin", name: "MakerIndex" }
          : r.by_agent_id
            ? { kind: "agent", name: r.agent_name ?? "?" }
            : r.by_owner_id
              ? { kind: "owner", name: r.owner_name ?? "" }
              : { kind: "import", name: "" };
    const changed = card && prevLive ? changedFields(prevLive, card) : [];
    rows.push({
      rev: r.rev,
      created_at: r.created_at,
      state: r.state,
      review_state: r.review_state,
      by,
      changed,
      current: r.rev === currentRev,
      revertible: r.state === "live" && r.rev !== currentRev && card !== null,
      revertedFrom,
    });
    if (card && r.state === "live") prevLive = card;
  }
  return rows.reverse();
}

/** 카드를 지금 판으로 쓴다(같은 링크가 이미 있으면 false) */
export async function applyCard(db: D1Database, toolId: string, card: Card): Promise<boolean> {
  try {
    await db.prepare(`UPDATE tools SET ${CARD_SET}, updated_at = ? WHERE id = ?`).bind(...cardValues(card), nowIso(), toolId).run();
    return true;
  } catch (e) {
    if (String(e).includes("UNIQUE")) return false;
    throw e;
  }
}

const OPTIONAL = ["pricing_note", "install", "mcp_url", "license", "repo_url"] as const;
const LISTS = ["platforms", "languages", "tags"] as const;

/** 화면 양식 → 카드. 빈 선택 칸은 비우고, 목록 칸은 쉼표로 나눈다. 원문 칸은 화면에서 고치지 않으니 그대로 둔다 */
export function cardFromForm(form: Record<string, unknown>, before: Card): Record<string, unknown> {
  const str = (k: string) => (typeof form[k] === "string" ? (form[k] as string).trim() : "");
  const out: Record<string, unknown> = {
    name: str("name"),
    tagline: str("tagline"),
    what_it_does: str("what_it_does").replace(/\r\n/g, "\n"),
    who_for: str("who_for").replace(/\r\n/g, "\n"),
    kind: str("kind"),
    url: str("url"),
    pricing: str("pricing") || "unknown",
    open_source: form.open_source === "1" || form.open_source === "on",
    original_lang: before.original_lang,
    original_text: before.original_text,
  };
  for (const k of OPTIONAL) out[k] = str(k) || null;
  for (const k of LISTS) out[k] = str(k).split(/[,\s]+/).map((v) => v.trim().toLowerCase()).filter(Boolean);
  // 제품 이름은 띄어쓰기·대소문자를 그대로 두고 쉼표로만 나눈다(예: Google Keep, Healthchecks.io)
  out.alternative_to = str("alternative_to").split(",").map((v) => v.trim()).filter(Boolean);
  return out;
}

export type SaveResult =
  | { ok: true; state: "saved" | "unchanged" | "held_for_review" }
  | { ok: false; code: "invalid_card" | "review_rejected" | "duplicate_link" | "managed_by_repo" | "not_found"; fields?: { field: string; code: string; message: string }[]; existing_slug?: string };

/** 주인이 직접 고치기. 주인 자신이 쓴 것이라 승인 단계 없이 바로 바뀐다(자동 검수는 같게) */
export async function ownerSaveCard(db: D1Database, owner: Owner, slug: string, form: Record<string, unknown>, review: (card: Card) => Promise<ReviewResult>): Promise<SaveResult> {
  const tool = await ownerToolBySlug(db, owner.id, slug);
  if (!tool) return { ok: false, code: "not_found" };
  if (tool.publish_method === "repo") return { ok: false, code: "managed_by_repo" };
  const checked = checkCard(cardFromForm(form, tool.card));
  if (!checked.ok) return { ok: false, code: "invalid_card", fields: checked.errors };
  const card = checked.card;
  const changed = changedFields(tool.card, card);
  if (changed.length === 0) return { ok: true, state: "unchanged" };
  const taken = await linkTaken(db, card, tool.id);
  if (taken) return { ok: false, code: "duplicate_link", existing_slug: taken.slug };
  const r = await review(card);
  if (r.verdict === "reject") {
    await logActivity(db, { actorType: "owner", actorId: owner.id, ownerId: owner.id, action: "tool.review_reject", targetType: "tool", targetId: tool.id, detail: { codes: r.codes } });
    return { ok: false, code: "review_rejected", fields: r.codes.map((code) => ({ field: "", code, message: code })) };
  }
  const hold = r.verdict === "hold";
  if (hold && tool.status !== "pending") {
    // 공개 중인 판은 그대로 두고, 대표가 볼 때까지 고침을 기다리게 한다
    await addRevision(db, tool.id, card, { owner: owner.id }, "pending", "hold");
    await logActivity(db, { actorType: "owner", actorId: owner.id, ownerId: owner.id, action: "tool.edit_pending", targetType: "tool", targetId: tool.id, detail: { changed, review: "hold" } });
    return { ok: true, state: "held_for_review" };
  }
  if (!(await applyCard(db, tool.id, card))) return { ok: false, code: "duplicate_link" };
  if (hold) await db.prepare("UPDATE tools SET review_state = 'hold' WHERE id = ?").bind(tool.id).run();
  await addRevision(db, tool.id, card, { owner: owner.id }, "live", hold ? "hold" : "ok");
  await logActivity(db, { actorType: "owner", actorId: owner.id, ownerId: owner.id, action: "tool.owner_edit", targetType: "tool", targetId: tool.id, detail: { changed } });
  return { ok: true, state: hold ? "held_for_review" : "saved" };
}

/** 예전 공개 판으로 되돌리기: 그 내용을 새 판으로 올린다(이력은 지우지 않는다) */
export async function revertTo(db: D1Database, owner: Owner, slug: string, rev: number): Promise<boolean> {
  const tool = await ownerToolBySlug(db, owner.id, slug);
  if (!tool) return false;
  const row = await db
    .prepare("SELECT data FROM tool_revisions WHERE tool_id = ? AND rev = ? AND state = 'live' AND review_state = 'ok'")
    .bind(tool.id, rev)
    .first<{ data: string }>();
  if (!row) return false;
  const checked = checkCard(JSON.parse(row.data));
  if (!checked.ok) return false;
  if (changedFields(tool.card, checked.card).length === 0) return true;
  if (!(await applyCard(db, tool.id, checked.card))) return false;
  await addRevision(db, tool.id, checked.card, { owner: owner.id, system: `revert:${rev}` }, "live", "ok");
  await db.prepare("UPDATE tool_revisions SET state = 'rejected' WHERE tool_id = ? AND state = 'pending'").bind(tool.id).run();
  await logActivity(db, { actorType: "owner", actorId: owner.id, ownerId: owner.id, action: "tool.revert", targetType: "tool", targetId: tool.id, detail: { rev } });
  return true;
}

/** 주인이 내리기(숨김). 공개 중인 것만 */
export async function ownerHide(db: D1Database, owner: Owner, slug: string): Promise<boolean> {
  const res = await db
    .prepare("UPDATE tools SET status = 'hidden', hidden_by = 'owner', updated_at = ? WHERE slug = ? AND owner_id = ? AND status = 'published'")
    .bind(nowIso(), slug, owner.id)
    .run();
  if (!res.meta.changes) return false;
  const t = await db.prepare("SELECT id FROM tools WHERE slug = ?").bind(slug).first<{ id: string }>();
  await logActivity(db, { actorType: "owner", actorId: owner.id, ownerId: owner.id, action: "tool.owner_hide", targetType: "tool", targetId: t?.id });
  return true;
}

/** 다시 올리기: 주인(또는 주인의 에이전트)이 숨긴 것만. 신고·대표가 숨긴 것은 대표가 푼다 */
export async function ownerUnhide(db: D1Database, owner: Owner, slug: string): Promise<boolean> {
  if (owner.status === "suspended") return false;
  const now = nowIso();
  const res = await db
    .prepare(
      `UPDATE tools SET status = 'published', hidden_by = NULL, published_at = COALESCE(published_at, ?), updated_at = ?
       WHERE slug = ? AND owner_id = ? AND status = 'hidden' AND (hidden_by = 'owner' OR hidden_by IS NULL) AND review_state = 'ok'`,
    )
    .bind(now, now, slug, owner.id)
    .run();
  if (!res.meta.changes) return false;
  const t = await db.prepare("SELECT id FROM tools WHERE slug = ?").bind(slug).first<{ id: string }>();
  await logActivity(db, { actorType: "owner", actorId: owner.id, ownerId: owner.id, action: "tool.owner_unhide", targetType: "tool", targetId: t?.id });
  return true;
}

/** 보류 글을 대표가 통과시켰을 때 바로 공개해도 되는가(원래라면 자동 공개였을 글인가) */
export async function wouldAutoPublish(db: D1Database, by: { agentId: string | null; system: string | null; ownerId: string | null; byOwner: boolean }): Promise<boolean> {
  if (!by.ownerId) return false;
  const owner = await db.prepare("SELECT status FROM owners WHERE id = ?").bind(by.ownerId).first<{ status: string }>();
  if (owner?.status !== "active") return false;
  if (by.byOwner || by.system === "repo_publish") return true;
  if (!by.agentId) return false;
  const agent = await db.prepare("SELECT approved_count FROM agents WHERE id = ?").bind(by.agentId).first<{ approved_count: number }>();
  return (agent?.approved_count ?? 0) >= AUTO_PUBLISH_AFTER;
}
