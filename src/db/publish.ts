// 올리기·고치기·내리기(PLAN.md 6·9·15장). 키 방식(에이전트)과 저장소 방식(GitHub OIDC) 둘 다 여기로 온다.
// 모든 쓰기는 서버에서 「이 키·저장소의 주인이 이 도구의 주인인가」를 검사하고, activity_log에 남는다.
import { checkCard, slugify, type Card, type CardError } from "../lib/card";
import { sha256Hex } from "../lib/crypto";
import { newId } from "../lib/ids";
import type { GithubClaims } from "../lib/oidc";
import type { ReviewResult } from "../lib/review";
import { nowIso, utcDay } from "../lib/time";
import { normalizeUrl } from "../lib/url";
import { dailyQuota, logActivity, type Owner } from "./owners";

/** 에이전트마다 처음 3건은 주인이 승인 */
export const AUTO_PUBLISH_AFTER = 3;
/** 저장소 주인(GitHub 계정)별 하루 한도 */
export const REPO_DAILY_QUOTA = 10;

export interface AgentCtx {
  agent: { id: string; name: string; status: "active" | "paused" | "revoked"; approved_count: number; created_at: string };
  owner: Owner;
}

/** Authorization: Bearer mi_live_… → 에이전트와 그 주인 */
export async function agentFromKey(db: D1Database, key: string): Promise<AgentCtx | null> {
  if (!/^mi_live_[A-Za-z0-9]{32}$/.test(key)) return null;
  const row = await db
    .prepare(
      `SELECT a.id, a.name, a.status, a.approved_count, a.created_at,
              o.id AS o_id, o.display_name, o.github_login, o.status AS o_status, o.is_admin, o.created_at AS o_created
       FROM agents a JOIN owners o ON o.id = a.owner_id WHERE a.key_hash = ?`,
    )
    .bind(await sha256Hex(key))
    .first<Record<string, string | number | null>>();
  if (!row) return null;
  await db.prepare("UPDATE agents SET last_used_at = ? WHERE id = ?").bind(nowIso(), row.id).run();
  return {
    agent: { id: row.id as string, name: row.name as string, status: row.status as AgentCtx["agent"]["status"], approved_count: row.approved_count as number, created_at: row.created_at as string },
    owner: { id: row.o_id as string, display_name: row.display_name as string, github_login: row.github_login as string | null, status: row.o_status as Owner["status"], is_admin: row.is_admin === 1, created_at: row.o_created as string },
  };
}

export async function quotaInfo(db: D1Database, agent: AgentCtx["agent"]): Promise<{ limit: number; used: number; left: number }> {
  const limit = dailyQuota(agent.created_at);
  const row = await db.prepare("SELECT count FROM quota_usage WHERE agent_id = ? AND day = ?").bind(agent.id, utcDay()).first<{ count: number }>();
  const used = row?.count ?? 0;
  return { limit, used, left: Math.max(0, limit - used) };
}

/** 한도 안이면 1을 더하고 true. 동시에 두 요청이 와도 한도를 넘지 않게 조건부로 더한다 */
export async function takeQuota(db: D1Database, table: "quota_usage" | "repo_quota", keyCol: string, key: string, limit: number): Promise<boolean> {
  const day = utcDay();
  await db.prepare(`INSERT INTO ${table} (${keyCol}, day, count) VALUES (?, ?, 0) ON CONFLICT DO NOTHING`).bind(key, day).run();
  const res = await db.prepare(`UPDATE ${table} SET count = count + 1 WHERE ${keyCol} = ? AND day = ? AND count < ?`).bind(key, day, limit).run();
  return res.meta.changes > 0;
}

export const CARD_COLS = `name, tagline, what_it_does, who_for, kind, url, pricing, pricing_note, install, mcp_url, platforms, languages,
  open_source, license, repo_url, tags, original_lang, original_text, alternative_to`;

export type CardRow = Omit<Card, "platforms" | "languages" | "tags" | "open_source" | "alternative_to"> & { platforms: string; languages: string; tags: string; open_source: number; alternative_to?: string };

export function rowToCard(r: CardRow): Card {
  const list = (s: string) => {
    try {
      const v = JSON.parse(s);
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  };
  return { ...r, platforms: list(r.platforms), languages: list(r.languages), tags: list(r.tags), alternative_to: list(r.alternative_to ?? "[]"), open_source: r.open_source === 1 };
}

export function cardValues(card: Card) {
  return [
    card.name, card.tagline, card.what_it_does, card.who_for, card.kind, card.url, normalizeUrl(card.url), card.pricing, card.pricing_note,
    card.install, card.mcp_url, JSON.stringify(card.platforms), JSON.stringify(card.languages), card.open_source ? 1 : 0, card.license,
    card.repo_url, JSON.stringify(card.tags), card.original_lang, card.original_text, JSON.stringify(card.alternative_to ?? []),
  ];
}
export const CARD_SET = `name = ?, tagline = ?, what_it_does = ?, who_for = ?, kind = ?, url = ?, url_norm = ?, pricing = ?, pricing_note = ?,
  install = ?, mcp_url = ?, platforms = ?, languages = ?, open_source = ?, license = ?, repo_url = ?, tags = ?, original_lang = ?, original_text = ?, alternative_to = ?,
  link_fail_since = CASE WHEN url_norm = ?7 THEN link_fail_since ELSE NULL END,
  link_checked_at = CASE WHEN url_norm = ?7 THEN link_checked_at ELSE NULL END,
  archived_at = CASE WHEN archive_reason = 'quiet' OR (archive_reason = 'link' AND url_norm <> ?7) THEN NULL ELSE archived_at END,
  archive_reason = CASE WHEN archive_reason = 'quiet' OR (archive_reason = 'link' AND url_norm <> ?7) THEN NULL ELSE archive_reason END`;
// 위 네 줄(PLAN.md 21장): 카드를 고치면 「오래 조용함」 보관은 바로 풀리고, 대표 링크를 바꾸면 링크 확인을 처음부터 다시 한다.
// ?7은 url_norm 자리(앞의 20칸 중 7번째)를 다시 쓰는 것 — 칸 순서를 바꾸면 함께 고칠 것. 오른쪽 url_norm은 고치기 전 값이다.

/** 바뀐 칸 이름들(고침 승인 화면에 「한 줄 설명이 바뀜」처럼 보여 준다) */
export function changedFields(a: Card, b: Card): string[] {
  return (Object.keys(b) as (keyof Card)[]).filter((k) => JSON.stringify(a[k] ?? null) !== JSON.stringify(b[k] ?? null));
}

export async function uniqueSlug(db: D1Database, name: string): Promise<string> {
  const base = slugify(name);
  for (let i = 1; i < 50; i++) {
    const slug = i === 1 ? base : `${base.slice(0, 36)}-${i}`;
    const hit = await db.prepare("SELECT 1 FROM tools WHERE slug = ?").bind(slug).first();
    if (!hit) return slug;
  }
  return `${base.slice(0, 30)}-${newId("tool").slice(-6)}`;
}

/** 같은 링크(정리한 url)가 이미 있는가 — 있으면 「넘겨받기」로 안내(PLAN.md 9장) */
export async function linkTaken(db: D1Database, card: Card, exceptToolId?: string): Promise<{ slug: string; owner_id: string | null } | null> {
  return db
    .prepare("SELECT slug, owner_id FROM tools WHERE url_norm = ? AND status != 'removed' AND id != ?")
    .bind(normalizeUrl(card.url), exceptToolId ?? "")
    .first<{ slug: string; owner_id: string | null }>();
}

// ── 들어오는 문(PLAN.md 24장): 처음부터 덜 쌓이게 ──

/** 올리기 전에 대표 링크가 열리는지 바로 본다. 없으면(시험·내 PC) 건너뛴다 */
export type LinkProbe = (url: string) => Promise<boolean>;

const textKey = (s: string) => (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).join("");

/** 같은 주인의 거의 같은 카드: 이름이나 한 줄 설명이 글자·기호·대소문자만 다른 것. 있으면 그 slug */
export async function similarTool(db: D1Database, by: { col: "owner_id" | "github_repo_owner_id"; id: string }, card: Card, exceptToolId?: string): Promise<string | null> {
  const name = textKey(card.name);
  const tagline = textKey(card.tagline);
  const { results } = await db
    .prepare(`SELECT slug, name, tagline FROM tools WHERE ${by.col} = ? AND status != 'removed' AND id != ?`)
    .bind(by.id, exceptToolId ?? "")
    .all<{ slug: string; name: string; tagline: string }>();
  const hit = results.find((r) => (name && textKey(r.name) === name) || (tagline && textKey(r.tagline) === tagline));
  return hit?.slug ?? null;
}

/** 링크 확인 결과를 새 도구에 남긴다(안 열렸으면 그날부터 「안 열림」 — 주인 화면에 보관 예정으로 보인다) */
async function recordFirstCheck(db: D1Database, toolId: string, ok: boolean | null, now: string): Promise<void> {
  if (ok === null) return;
  await db
    .prepare(ok ? "UPDATE tools SET link_checked_at = ?1, link_ok_at = ?1 WHERE id = ?2" : "UPDATE tools SET link_checked_at = ?1, link_fail_since = ?1 WHERE id = ?2")
    .bind(now, toolId)
    .run();
}

export async function addRevision(db: D1Database, toolId: string, card: Card, by: { agent?: string; owner?: string; system?: string }, state: "live" | "pending", reviewState: "ok" | "hold") {
  // 승인을 기다리던 이전 고침은 새 고침으로 대체된다
  if (state === "pending") await db.prepare("UPDATE tool_revisions SET state = 'rejected' WHERE tool_id = ? AND state = 'pending'").bind(toolId).run();
  await db
    .prepare(
      `INSERT INTO tool_revisions (tool_id, rev, data, by_agent_id, by_owner_id, by_system, created_at, state, review_state)
       VALUES (?, (SELECT COALESCE(MAX(rev), 0) + 1 FROM tool_revisions WHERE tool_id = ?), ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(toolId, toolId, JSON.stringify(card), by.agent ?? null, by.owner ?? null, by.system ?? null, nowIso(), state, reviewState)
    .run();
}

export type WriteResult =
  | {
      ok: true;
      status: 201 | 200;
      slug: string;
      state: "published" | "pending_approval" | "held_for_review" | "hidden" | "unchanged";
      action: "created" | "updated" | "edit_pending" | "unchanged";
      /** link_unreachable: 올릴 때 대표 링크가 열리지 않아 주인 승인을 기다림 */
      warnings?: "link_unreachable"[];
    }
  | { ok: false; status: number; code: string; message: string; fields?: CardError[]; existing_slug?: string };

const fail = (status: number, code: string, message: string, extra: Partial<Extract<WriteResult, { ok: false }>> = {}): WriteResult => ({ ok: false, status, code, message, ...extra });

function rejectedByReview(review: ReviewResult): WriteResult {
  return fail(422, "review_rejected", "Automatic review rejected this card. If you think this is a mistake, change the text so it plainly describes the software.", {
    fields: review.codes.map((code) => ({ field: "", code, message: code })),
  });
}

function checkWriter(ctx: AgentCtx): WriteResult | null {
  if (ctx.owner.status === "suspended") return fail(403, "owner_suspended", "This agent's owner is suspended.");
  if (ctx.agent.status === "paused") return fail(403, "agent_paused", "This agent is paused by its owner.");
  if (ctx.agent.status === "revoked") return fail(401, "invalid_key", "This key was revoked.");
  return null;
}

/** 키 방식: 새 도구 올리기 */
export async function createByAgent(db: D1Database, ctx: AgentCtx, input: unknown, review: (card: Card) => Promise<ReviewResult>, probe?: LinkProbe): Promise<WriteResult> {
  const blocked = checkWriter(ctx);
  if (blocked) return blocked;
  const checked = checkCard(input);
  if (!checked.ok) return fail(422, "invalid_card", "Fix the fields listed and send again.", { fields: checked.errors });
  const card = checked.card;

  const taken = await linkTaken(db, card);
  if (taken) {
    if (taken.owner_id === ctx.owner.id) return fail(409, "already_listed", `This link is already listed as ${taken.slug}. Use PATCH /api/v1/tools/${taken.slug} to change it.`, { existing_slug: taken.slug });
    return fail(409, "duplicate_link", `This link is already listed as ${taken.slug}. If it is yours, its owner page will offer a way to claim it.`, { existing_slug: taken.slug });
  }
  const similar = await similarTool(db, { col: "owner_id", id: ctx.owner.id }, card);
  if (similar) {
    return fail(409, "similar_tool", `This owner already has a very similar tool (${similar}): the same name or one-line summary. To change it, use PATCH /api/v1/tools/${similar}. If it is a different tool, give it its own name and summary.`, { existing_slug: similar });
  }
  if (!(await takeQuota(db, "quota_usage", "agent_id", ctx.agent.id, dailyQuota(ctx.agent.created_at)))) {
    return fail(429, "quota_exceeded", "Daily limit reached for this agent. Try again tomorrow (UTC).");
  }

  const r = await review(card);
  if (r.verdict === "reject") {
    await logActivity(db, { actorType: "agent", actorId: ctx.agent.id, ownerId: ctx.owner.id, action: "tool.review_reject", detail: { name: card.name, codes: r.codes } });
    return rejectedByReview(r);
  }
  const hold = r.verdict === "hold";
  const needsOwner = ctx.owner.status === "limited" || ctx.agent.approved_count < AUTO_PUBLISH_AFTER;
  const linkOk = probe ? await probe(card.url) : null;
  const status = hold || needsOwner || linkOk === false ? "pending" : "published";

  const id = newId("tool");
  const slug = await uniqueSlug(db, card.name);
  const now = nowIso();
  try {
    await db
      .prepare(
        `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, pricing_note, install, mcp_url,
           platforms, languages, open_source, license, repo_url, tags, original_lang, original_text, alternative_to,
           status, ownership, owner_id, posted_by_agent_id, publish_method, source, written_by_ai, review_state, review_codes,
           published_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unverified', ?, ?, 'key', 'agent', 1, ?, ?, ?, ?, ?)`,
      )
      .bind(id, slug, ...cardValues(card), status, ctx.owner.id, ctx.agent.id, hold ? "hold" : "ok", r.codes.length ? JSON.stringify(r.codes) : null, status === "published" ? now : null, now, now)
      .run();
  } catch (e) {
    if (String(e).includes("UNIQUE")) return fail(409, "duplicate_link", "This link was just listed by someone else.");
    throw e;
  }
  await recordFirstCheck(db, id, linkOk, now);
  await addRevision(db, id, card, { agent: ctx.agent.id }, "live", hold ? "hold" : "ok");
  await logActivity(db, { actorType: "agent", actorId: ctx.agent.id, ownerId: ctx.owner.id, action: "tool.create", targetType: "tool", targetId: id, detail: { slug, status, review: r.verdict, link: linkOk } });
  return {
    ok: true,
    status: 201,
    slug,
    state: hold ? "held_for_review" : status === "published" ? "published" : "pending_approval",
    action: "created",
    ...(linkOk === false ? { warnings: ["link_unreachable" as const] } : {}),
  };
}

interface OwnedTool {
  id: string;
  slug: string;
  status: "pending" | "published" | "hidden" | "removed";
  owner_id: string | null;
  publish_method: string;
  review_state: "ok" | "hold";
}

async function findTool(db: D1Database, slug: string): Promise<(OwnedTool & { card: Card }) | null> {
  const row = await db
    .prepare(`SELECT id, slug, status, owner_id, publish_method, review_state, ${CARD_COLS} FROM tools WHERE slug = ? AND status != 'removed'`)
    .bind(slug)
    .first<OwnedTool & CardRow>();
  if (!row) return null;
  const { id, status, owner_id, publish_method, review_state, ...rest } = row;
  const { slug: _s, ...cardRow } = rest as CardRow & { slug: string };
  return { id, slug, status, owner_id, publish_method, review_state, card: rowToCard(cardRow as CardRow) };
}

/** 키 방식: 고치기. 바뀐 칸만 보내면 된다(null이면 선택 칸을 비움) */
export async function updateByAgent(db: D1Database, ctx: AgentCtx, slug: string, patch: unknown, review: (card: Card) => Promise<ReviewResult>): Promise<WriteResult> {
  const blocked = checkWriter(ctx);
  if (blocked) return blocked;
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) return fail(400, "invalid_body", "Send the changed fields as a JSON object.");
  const tool = await findTool(db, slug);
  if (!tool) return fail(404, "not_found", "No tool with this slug.");
  if (tool.owner_id !== ctx.owner.id) return fail(403, "not_your_tool", "Agents can change only their owner's tools.");
  if (tool.publish_method === "repo") return fail(409, "managed_by_repo", "This tool is updated from its GitHub repository. Change makerindex.json there instead.");

  const checked = checkCard({ ...tool.card, ...(patch as Record<string, unknown>) });
  if (!checked.ok) return fail(422, "invalid_card", "Fix the fields listed and send again.", { fields: checked.errors });
  const card = checked.card;
  const changed = changedFields(tool.card, card);
  if (changed.length === 0) return { ok: true, status: 200, slug, state: "unchanged", action: "unchanged" };

  const taken = await linkTaken(db, card, tool.id);
  if (taken) return fail(409, "duplicate_link", `This link is already listed as ${taken.slug}.`, { existing_slug: taken.slug });
  if (!(await takeQuota(db, "quota_usage", "agent_id", ctx.agent.id, dailyQuota(ctx.agent.created_at)))) {
    return fail(429, "quota_exceeded", "Daily limit reached for this agent. Try again tomorrow (UTC).");
  }
  const r = await review(card);
  if (r.verdict === "reject") {
    await logActivity(db, { actorType: "agent", actorId: ctx.agent.id, ownerId: ctx.owner.id, action: "tool.review_reject", targetType: "tool", targetId: tool.id, detail: { codes: r.codes } });
    return rejectedByReview(r);
  }
  const hold = r.verdict === "hold";
  const needsOwner = ctx.owner.status === "limited" || ctx.agent.approved_count < AUTO_PUBLISH_AFTER;
  const now = nowIso();

  // 아직 공개된 적 없는 도구(승인 대기)는 그 자리에서 고친다
  if (tool.status === "pending") {
    await db.prepare(`UPDATE tools SET ${CARD_SET}, review_state = ?, updated_at = ? WHERE id = ?`).bind(...cardValues(card), hold ? "hold" : tool.review_state, now, tool.id).run();
    await addRevision(db, tool.id, card, { agent: ctx.agent.id }, "live", hold ? "hold" : "ok");
    await logActivity(db, { actorType: "agent", actorId: ctx.agent.id, ownerId: ctx.owner.id, action: "tool.update", targetType: "tool", targetId: tool.id, detail: { changed } });
    return { ok: true, status: 200, slug, state: hold || tool.review_state === "hold" ? "held_for_review" : "pending_approval", action: "updated" };
  }
  // 공개(또는 숨김) 중인 도구: 승인이 필요하면 고침을 따로 두고, 지금 보이는 판은 그대로
  if (needsOwner || hold) {
    await addRevision(db, tool.id, card, { agent: ctx.agent.id }, "pending", hold ? "hold" : "ok");
    await logActivity(db, { actorType: "agent", actorId: ctx.agent.id, ownerId: ctx.owner.id, action: "tool.edit_pending", targetType: "tool", targetId: tool.id, detail: { changed, review: r.verdict } });
    return { ok: true, status: 200, slug, state: hold ? "held_for_review" : "pending_approval", action: "edit_pending" };
  }
  await db.prepare(`UPDATE tools SET ${CARD_SET}, updated_at = ? WHERE id = ?`).bind(...cardValues(card), now, tool.id).run();
  await addRevision(db, tool.id, card, { agent: ctx.agent.id }, "live", "ok");
  await logActivity(db, { actorType: "agent", actorId: ctx.agent.id, ownerId: ctx.owner.id, action: "tool.update", targetType: "tool", targetId: tool.id, detail: { changed } });
  return { ok: true, status: 200, slug, state: tool.status === "hidden" ? "hidden" : "published", action: "updated" };
}

/** 키 방식: 내리기(지우지 않고 숨김) */
export async function hideByAgent(db: D1Database, ctx: AgentCtx, slug: string): Promise<WriteResult> {
  const blocked = checkWriter(ctx);
  if (blocked) return blocked;
  const tool = await findTool(db, slug);
  if (!tool) return fail(404, "not_found", "No tool with this slug.");
  if (tool.owner_id !== ctx.owner.id) return fail(403, "not_your_tool", "Agents can change only their owner's tools.");
  if (tool.status !== "hidden") {
    await db.prepare("UPDATE tools SET status = 'hidden', hidden_by = 'owner', updated_at = ? WHERE id = ?").bind(nowIso(), tool.id).run();
    await db.prepare("UPDATE tool_revisions SET state = 'rejected' WHERE tool_id = ? AND state = 'pending'").bind(tool.id).run();
    await logActivity(db, { actorType: "agent", actorId: ctx.agent.id, ownerId: ctx.owner.id, action: "tool.hide", targetType: "tool", targetId: tool.id });
  }
  return { ok: true, status: 200, slug, state: "hidden", action: "updated" };
}

export async function pendingCount(db: D1Database, ownerId: string): Promise<number> {
  const row = await db
    .prepare(
      `SELECT (SELECT COUNT(*) FROM tools WHERE owner_id = ?1 AND status = 'pending')
            + (SELECT COUNT(*) FROM tool_revisions r JOIN tools t ON t.id = r.tool_id WHERE t.owner_id = ?1 AND r.state = 'pending') AS n`,
    )
    .bind(ownerId)
    .first<{ n: number }>();
  return row?.n ?? 0;
}

// ── 저장소 방식(GitHub OIDC) ──

export interface RepoOwnerAge {
  /** 저장소 주인(GitHub 계정)이 만든 지 30일이 안 됐으면 true, 모르면 null */
  young: boolean | null;
}

/**
 * 저장소 방식: makerindex.json을 받아 올리거나 고친다.
 * 저장소 주인 = 도구 주인이므로 소유 증명은 자동(verified). 저장소에 워크플로를 넣은 사람의 승인이 곧 사람 확인이다.
 */
export async function publishFromRepo(
  db: D1Database,
  claims: GithubClaims,
  input: unknown,
  review: (card: Card) => Promise<ReviewResult>,
  ownerAge: () => Promise<RepoOwnerAge>,
  probe?: LinkProbe,
): Promise<WriteResult> {
  if (claims.event_name === "pull_request" || claims.event_name === "pull_request_target" || claims.ref.startsWith("refs/pull/")) {
    return fail(403, "event_not_allowed", "Publish from a push, release or manual run on your repository, not from a pull request.");
  }
  const repo = claims.repository;
  const repoUrl = `https://github.com/${repo}`;
  const body = input && typeof input === "object" && !Array.isArray(input) ? { ...(input as Record<string, unknown>) } : input;
  if (body && typeof body === "object" && !Array.isArray(body)) {
    const given = (body as Record<string, unknown>).repo_url;
    if (given === undefined || given === null || given === "") (body as Record<string, unknown>).repo_url = repoUrl;
  }
  const checked = checkCard(body);
  if (!checked.ok) return fail(422, "invalid_card", "Fix the fields listed in makerindex.json and run again.", { fields: checked.errors });
  const card = checked.card;
  if (card.repo_url && normalizeUrl(card.repo_url) !== normalizeUrl(repoUrl)) {
    return fail(422, "invalid_card", "repo_url must be this repository.", { fields: [{ field: "repo_url", code: "repo_mismatch", message: `Use ${repoUrl} or leave it out.` }] });
  }

  const owner = await db
    .prepare("SELECT id, status FROM owners WHERE github_id = ?")
    .bind(claims.repository_owner_id)
    .first<{ id: string; status: Owner["status"] }>();
  if (owner?.status === "suspended") return fail(403, "owner_suspended", "This repository's owner is suspended.");

  const existing = await db
    .prepare(`SELECT id, slug, status, owner_id, publish_method, review_state, ${CARD_COLS} FROM tools WHERE lower(github_repo) = lower(?) AND status != 'removed'`)
    .bind(repo)
    .first<OwnedTool & CardRow>();
  const taken = await linkTaken(db, card, existing?.id);
  if (taken) return fail(409, "duplicate_link", `This link is already listed as ${taken.slug}. If it is yours, its owner page will offer a way to claim it.`, { existing_slug: taken.slug });

  const actor = { actorType: "repo" as const, actorId: repo, ownerId: owner?.id ?? null };
  const now = nowIso();

  if (existing) {
    const { id, slug, status, review_state, publish_method: _m, owner_id: _o, ...cardRow } = existing;
    const before = rowToCard(cardRow as unknown as CardRow);
    const changed = changedFields(before, card);
    if (changed.length === 0) return { ok: true, status: 200, slug, state: "unchanged", action: "unchanged" };
    if (!(await takeQuota(db, "repo_quota", "key", `gh:${claims.repository_owner_id}`, REPO_DAILY_QUOTA))) {
      return fail(429, "quota_exceeded", "Daily limit reached for this GitHub account. It runs again tomorrow (UTC).");
    }
    const r = await review(card);
    if (r.verdict === "reject") {
      await logActivity(db, { ...actor, action: "tool.review_reject", targetType: "tool", targetId: id, detail: { codes: r.codes } });
      return rejectedByReview(r);
    }
    const hold = r.verdict === "hold";
    if (hold && status !== "pending") {
      await addRevision(db, id, card, { system: "repo_publish" }, "pending", "hold");
      await logActivity(db, { ...actor, action: "tool.edit_pending", targetType: "tool", targetId: id, detail: { changed, review: r.verdict } });
      return { ok: true, status: 200, slug, state: "held_for_review", action: "edit_pending" };
    }
    await db
      .prepare(`UPDATE tools SET ${CARD_SET}, review_state = ?, owner_id = COALESCE(owner_id, ?), updated_at = ? WHERE id = ?`)
      .bind(...cardValues(card), hold ? "hold" : review_state, owner?.id ?? null, now, id)
      .run();
    await addRevision(db, id, card, { system: "repo_publish" }, "live", hold ? "hold" : "ok");
    await logActivity(db, { ...actor, action: "tool.update", targetType: "tool", targetId: id, detail: { changed, sha: claims.sha } });
    const state = status === "hidden" ? "hidden" : status === "pending" ? (hold || review_state === "hold" ? "held_for_review" : "pending_approval") : "published";
    return { ok: true, status: 200, slug, state, action: "updated" };
  }

  const similar = await similarTool(db, owner ? { col: "owner_id", id: owner.id } : { col: "github_repo_owner_id", id: claims.repository_owner_id }, card);
  if (similar) {
    return fail(409, "similar_tool", `This GitHub account already has a very similar tool listed (${similar}): the same name or one-line summary. If it is a different tool, give it its own name and summary in makerindex.json.`, { existing_slug: similar });
  }
  if (!(await takeQuota(db, "repo_quota", "key", `gh:${claims.repository_owner_id}`, REPO_DAILY_QUOTA))) {
    return fail(429, "quota_exceeded", "Daily limit reached for this GitHub account. It runs again tomorrow (UTC).");
  }
  const r = await review(card);
  if (r.verdict === "reject") {
    await logActivity(db, { ...actor, action: "tool.review_reject", detail: { name: card.name, codes: r.codes } });
    return rejectedByReview(r);
  }
  const hold = r.verdict === "hold";
  // 새 GitHub 계정(30일 미만)이나 나이를 알 수 없으면 주인 승인 대기
  const young = owner ? owner.status === "limited" : (await ownerAge()).young !== false;
  const linkOk = probe ? await probe(card.url) : null;
  const status = hold || young || linkOk === false ? "pending" : "published";
  const id = newId("tool");
  const slug = await uniqueSlug(db, card.name);
  try {
    await db
      .prepare(
        `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, pricing_note, install, mcp_url,
           platforms, languages, open_source, license, repo_url, tags, original_lang, original_text, alternative_to,
           status, ownership, verify_method, owner_id, github_repo, github_repo_owner_id, publish_method, source, source_url, written_by_ai,
           review_state, review_codes, published_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'verified', 'github_repo', ?, ?, ?, 'repo', 'repo', ?, 1, ?, ?, ?, ?, ?)`,
      )
      .bind(id, slug, ...cardValues(card), status, owner?.id ?? null, repo, claims.repository_owner_id, repoUrl, hold ? "hold" : "ok", r.codes.length ? JSON.stringify(r.codes) : null, status === "published" ? now : null, now, now)
      .run();
  } catch (e) {
    if (String(e).includes("UNIQUE")) return fail(409, "duplicate_link", "This repository or link was just listed.");
    throw e;
  }
  await recordFirstCheck(db, id, linkOk, now);
  await addRevision(db, id, card, { system: "repo_publish" }, "live", hold ? "hold" : "ok");
  await logActivity(db, { ...actor, action: "tool.create", targetType: "tool", targetId: id, detail: { slug, status, review: r.verdict, sha: claims.sha, link: linkOk } });
  return {
    ok: true,
    status: 201,
    slug,
    state: hold ? "held_for_review" : status === "published" ? "published" : "pending_approval",
    action: "created",
    ...(linkOk === false ? { warnings: ["link_unreachable" as const] } : {}),
  };
}

