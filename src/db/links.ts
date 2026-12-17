// 링크 확인: 하루 한 번(예약 작업) 일주일 넘게 확인하지 않은 공개 도구의 대표 링크를 연다.
// 막힌 것처럼 보여도(401·403·405·429) 사이트가 살아 있는 것으로 본다 — 봇을 막는 사이트가 많아서.
import { nowIso } from "../lib/time";
import { cleanupAsks, cleanupCheckStats, cleanupOrders, cleanupSearchLinks } from "./keep";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

export async function linkAlive(url: string, fetcher: Fetcher = fetch): Promise<boolean> {
  try {
    const res = await fetcher(url, {
      method: "GET",
      redirect: "follow",
      headers: { "User-Agent": "MakerIndex link check (+https://makerindex.dev/ranking)" },
      signal: AbortSignal.timeout(8000),
    });
    try {
      await res.body?.cancel();
    } catch {
      /* 본문은 읽지 않는다 */
    }
    return res.status < 400 || [401, 403, 405, 429].includes(res.status);
  } catch {
    return false;
  }
}

export async function checkLinks(db: D1Database, limit = 20, fetcher: Fetcher = fetch, now = new Date()): Promise<{ checked: number; broken: number }> {
  const before = new Date(now.getTime() - WEEK_MS).toISOString();
  const { results } = await db
    .prepare(
      `SELECT id, url FROM tools WHERE status = 'published' AND (link_checked_at IS NULL OR link_checked_at < ?)
       ORDER BY link_checked_at IS NOT NULL, link_checked_at LIMIT ?`,
    )
    .bind(before, limit)
    .all<{ id: string; url: string }>();
  let broken = 0;
  for (const t of results) {
    const ok = await linkAlive(t.url, fetcher);
    const at = nowIso(now);
    if (ok) {
      await db.prepare("UPDATE tools SET link_checked_at = ?, link_ok_at = ?, link_fail_since = NULL WHERE id = ?").bind(at, at, t.id).run();
    } else {
      broken++;
      await db.prepare("UPDATE tools SET link_checked_at = ?, link_fail_since = COALESCE(link_fail_since, ?) WHERE id = ?").bind(at, at, t.id).run();
    }
  }
  return { checked: results.length, broken };
}

/** 하루 한 번 정리(개인정보 처리방침의 보관 기간): 지난 한도 기록 7일, 끝난 로그인 정보, 처리 1년 지난 신고의 답장 이메일, 180일 지난 빈 검색, 400일 지난 쓰임 숫자 */
export async function cleanup(db: D1Database, now = new Date()): Promise<void> {
  // 표를 아직 만들지 않은 DB에서도 나머지 정리는 그대로 돈다
  for (const clean of [cleanupAsks, cleanupOrders, cleanupSearchLinks, cleanupCheckStats]) await clean(db, now).catch((err) => console.error(clean.name, err instanceof Error ? err.message : err));
  const day7 = new Date(now.getTime() - 7 * 864e5).toISOString().slice(0, 10);
  const year = new Date(now.getTime() - 365 * 864e5).toISOString();
  const day180 = new Date(now.getTime() - 180 * 864e5).toISOString().slice(0, 10);
  await db.batch([
    db.prepare("DELETE FROM repo_quota WHERE day < ?").bind(day7),
    db.prepare("DELETE FROM quota_usage WHERE day < ?").bind(day7),
    db.prepare("DELETE FROM empty_searches WHERE day < ?").bind(day180),
    db.prepare("DELETE FROM usage_daily WHERE day < ?").bind(new Date(now.getTime() - 400 * 864e5).toISOString().slice(0, 10)),
    db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now.toISOString()),
    db.prepare("UPDATE reports SET reporter_email = NULL WHERE reporter_email IS NOT NULL AND resolved_at IS NOT NULL AND resolved_at < ?").bind(year),
  ]);
}
