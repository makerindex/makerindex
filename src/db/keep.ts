// 보관 기간이 정해진 자료를 매일 지운다: 무료 점검의 AI 답(free-ask.ts), 조사 고객의 검색 자료 연결(search-link.ts), 조사 주문(orders.ts).
// links.ts의 매일 정리에서 부른다. 다른 파일을 불러오지 않게 따로 둔다(서로 불러오면 시작할 때 멈춘다).

/** 개인정보 처리방침에 적은 기간과 같게 */
export const KEEP_DAYS = 30;
const before = (now: Date) => new Date(now.getTime() - KEEP_DAYS * 864e5).toISOString();

/** 무료 점검의 질문과 답. 한 달에 쓴 돈의 합계는 남긴다(누가 물었는지는 없음) */
export async function cleanupAsks(db: D1Database, now = new Date()): Promise<void> {
  const old = before(now);
  await db.batch([
    db.prepare("DELETE FROM free_answers WHERE ask_id IN (SELECT id FROM free_asks WHERE created_at <= ?)").bind(old),
    db.prepare("DELETE FROM free_asks WHERE created_at <= ?").bind(old),
  ]);
}

/** 무료 점검의 통계(주소 없음, 할 일 76). 1년 뒤 지운다(check-stats.ts STATS_KEEP_DAYS와 같게) */
export async function cleanupCheckStats(db: D1Database, now = new Date()): Promise<void> {
  await db.prepare("DELETE FROM check_stats WHERE created_at <= ?").bind(new Date(now.getTime() - 365 * 864e5).toISOString()).run();
}

/** 검색 자료 연결 링크와 읽은 숫자. 리포트에 쓴 숫자는 리포트와 함께 따로 보관한다 */
export async function cleanupSearchLinks(db: D1Database, now = new Date()): Promise<void> {
  await db.prepare("DELETE FROM search_links WHERE created_at <= ?").bind(before(now)).run();
}

/** 조사 주문: 결제하지 않은 신청은 30일, 리포트와 조사 내용은 끝난 뒤 1년(윤년에도 리포트에 적은 날까지는 열리게 366일), 결제 기록은 5년(전자상거래법) */
export async function cleanupOrders(db: D1Database, now = new Date()): Promise<void> {
  const ago = (days: number) => new Date(now.getTime() - days * 864e5).toISOString();
  const over = "SELECT id FROM orders WHERE COALESCE(refunded_at, done_at) <= ?";
  await db.batch([
    db.prepare(`DELETE FROM order_report_answers WHERE order_id IN (${over})`).bind(ago(366)),
    db.prepare(`DELETE FROM order_reports WHERE order_id IN (${over})`).bind(ago(366)),
    db.prepare("DELETE FROM orders WHERE state = 'draft' AND trouble IS NULL AND updated_at <= ?").bind(before(now)),
    db.prepare("UPDATE orders SET token = 'old-' || id, aliases = '[]', about = '', who = '', needs = '[]', rivals = '[]', questions = '[]', report_url = NULL, owner_token = NULL, owner_proof = NULL, owner_agreed_at = NULL, search_token = NULL, launched = NULL WHERE token NOT LIKE 'old-%' AND COALESCE(refunded_at, done_at) <= ?").bind(ago(366)),
    db.prepare("DELETE FROM orders WHERE COALESCE(paid_at, updated_at) <= ?").bind(ago(365 * 5 + 2)),
  ]);
}
