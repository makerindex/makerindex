// 신뢰: 옥석 가리기(PLAN.md 21장, 12/10 확정). 도구를 지우지 않고 「현역」·「보관」 두 칸으로 나눈다.
// 보관된 도구는 페이지는 남고, AI 검색·도구 찾기·모음의 기본 결과에서만 빠진다.
// 보관 조건(어느 하나):
//   link  — 대표 링크가 14일 넘게 계속 안 열림(매주 확인, link_fail_since)
//   quiet — 카드가 365일 동안 그대로 + 최근 90일 동안 사이트로 넘어간 사람 0 + 「아직 쓰고 있어요」를 365일 안에 누른 적 없음
// 돌아오는 조건(자동): 링크가 다시 열림 / 카드를 고침 / 「아직 쓰고 있어요」 / 다시 쓰임(넘어간 사람이 생김)
import { linkAlive, type Fetcher } from "./links";
import { nowIso, utcDay } from "../lib/time";

export const LINK_DAYS = 14;
export const QUIET_DAYS = 365;
export const CLICK_DAYS = 90;
export const NOTICE_DAYS = 14;

const DAY_MS = 864e5;
export type ArchiveReason = "link" | "quiet";

const ago = (now: Date, days: number) => new Date(now.getTime() - days * DAY_MS);

/** 최근 90일 동안 사이트로 넘어간 사람이 있었는지 — SQL 조각(tools 줄 이름은 tools) */
const CLICKED = (dayParam: string) =>
  `EXISTS (SELECT 1 FROM daily_stats s WHERE s.tool_id = tools.id AND s.day >= ${dayParam} AND s.outbound_clicks > 0)`;

/** 하루 한 번(링크 확인 뒤): 돌아올 도구는 돌려놓고, 조건에 걸린 도구는 보관한다 */
export async function refreshArchive(db: D1Database, now = new Date()): Promise<{ archived: number; revived: number }> {
  const at = nowIso(now);
  const linkBefore = ago(now, LINK_DAYS).toISOString();
  const quietBefore = ago(now, QUIET_DAYS).toISOString();
  const clickDay = utcDay(ago(now, CLICK_DAYS));
  const [revived, link, quiet] = await db.batch([
    db
      .prepare(
        `UPDATE tools SET archived_at = NULL, archive_reason = NULL
         WHERE archived_at IS NOT NULL AND (
           (archive_reason = 'link' AND link_fail_since IS NULL)
           OR (archive_reason = 'quiet' AND (updated_at > ?1 OR COALESCE(still_using_at, '') > ?1 OR ${CLICKED("?2")}))
         )`,
      )
      .bind(quietBefore, clickDay),
    db
      .prepare(
        `UPDATE tools SET archived_at = ?, archive_reason = 'link'
         WHERE status = 'published' AND archived_at IS NULL AND link_fail_since IS NOT NULL AND link_fail_since <= ?`,
      )
      .bind(at, linkBefore),
    db
      .prepare(
        `UPDATE tools SET archived_at = ?1, archive_reason = 'quiet'
         WHERE status = 'published' AND archived_at IS NULL AND updated_at <= ?2
           AND (still_using_at IS NULL OR still_using_at <= ?2) AND NOT ${CLICKED("?3")}`,
      )
      .bind(at, quietBefore, clickDay),
  ]);
  return { archived: (link?.meta.changes ?? 0) + (quiet?.meta.changes ?? 0), revived: revived?.meta.changes ?? 0 };
}

export interface ArchiveFacts {
  status: string;
  updated_at: string;
  link_fail_since: string | null;
  archived_at: string | null;
  archive_reason: ArchiveReason | null;
  still_using_at: string | null;
}

/** 주인 화면에 보여 줄 상태: 보관됨 / 보관 예정(D-n) / 없음 */
export type ArchiveNotice =
  | { state: "archived"; reason: ArchiveReason; since: string }
  | { state: "soon"; reason: ArchiveReason; at: string; daysLeft: number; failSince?: string }
  | null;

export function archiveNotice(t: ArchiveFacts, clickedRecently: boolean, now = new Date()): ArchiveNotice {
  if (t.archived_at && t.archive_reason) return { state: "archived", reason: t.archive_reason, since: t.archived_at };
  if (t.status !== "published") return null;
  const left = (atMs: number) => Math.max(0, Math.ceil((atMs - now.getTime()) / DAY_MS));
  if (t.link_fail_since) {
    const atMs = new Date(t.link_fail_since).getTime() + LINK_DAYS * DAY_MS;
    return { state: "soon", reason: "link", at: new Date(atMs).toISOString(), daysLeft: left(atMs), failSince: t.link_fail_since };
  }
  if (clickedRecently) return null;
  const start = Math.max(new Date(t.updated_at).getTime(), t.still_using_at ? new Date(t.still_using_at).getTime() : 0);
  const atMs = start + QUIET_DAYS * DAY_MS;
  if (atMs - now.getTime() > NOTICE_DAYS * DAY_MS) return null;
  return { state: "soon", reason: "quiet", at: new Date(atMs).toISOString(), daysLeft: left(atMs) };
}

/** 주인 도구들 중 최근 90일 동안 사이트로 넘어간 사람이 있었던 도구 id */
export async function recentlyClicked(db: D1Database, toolIds: string[], now = new Date()): Promise<Set<string>> {
  if (!toolIds.length) return new Set();
  const { results } = await db
    .prepare(
      `SELECT DISTINCT tool_id FROM daily_stats WHERE day >= ? AND outbound_clicks > 0 AND tool_id IN (${toolIds.map(() => "?").join(",")})`,
    )
    .bind(utcDay(ago(now, CLICK_DAYS)), ...toolIds)
    .all<{ tool_id: string }>();
  return new Set(results.map((r) => r.tool_id));
}

/** 「아직 쓰고 있어요」: 오래 조용함 시계를 다시 시작하고, 그 이유로 보관됐다면 바로 돌려놓는다. 링크 문제는 넘길 수 없다 */
export async function markStillUsing(db: D1Database, toolId: string, now = new Date()): Promise<void> {
  await db
    .prepare(
      `UPDATE tools SET still_using_at = ?,
         archived_at = CASE WHEN archive_reason = 'quiet' THEN NULL ELSE archived_at END,
         archive_reason = CASE WHEN archive_reason = 'quiet' THEN NULL ELSE archive_reason END
       WHERE id = ?`,
    )
    .bind(nowIso(now), toolId)
    .run();
}

/** 「지금 다시 확인」: 대표 링크를 바로 열어 보고, 열리면 링크 문제를 지우고 그 이유의 보관을 푼다 */
export async function recheckLink(db: D1Database, toolId: string, url: string, fetcher: Fetcher = fetch, now = new Date()): Promise<boolean> {
  const ok = await linkAlive(url, fetcher);
  const at = nowIso(now);
  if (ok) {
    await db
      .prepare(
        `UPDATE tools SET link_checked_at = ?1, link_ok_at = ?1, link_fail_since = NULL,
           archived_at = CASE WHEN archive_reason = 'link' THEN NULL ELSE archived_at END,
           archive_reason = CASE WHEN archive_reason = 'link' THEN NULL ELSE archive_reason END
         WHERE id = ?2`,
      )
      .bind(at, toolId)
      .run();
  } else {
    await db.prepare("UPDATE tools SET link_checked_at = ?, link_fail_since = COALESCE(link_fail_since, ?) WHERE id = ?").bind(at, at, toolId).run();
  }
  return ok;
}
