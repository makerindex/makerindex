// 무료 점검 결과를 주소 없이 연구 통계에 쓴다(2026-12-17 대표 결정, 개편안 할 일 76, migrations/0022_check_stats.sql).
// 고르는 칸이나 빼기 버튼은 두지 않고 처리방침·약관에 적는다(12/17 대표). 지워 달라는 메일은 관리 화면의 도메인 지우기로.
// 주소·페이지 내용·IP는 남기지 않는다. 항목별 상태(ok/no/na), 날짜, 도메인을 비밀 키로 바꾼 값만.
// 비밀 키는 Worker가 처음 쓸 때 무작위로 만들어 DB에 넣는다. 사람은 보지도 넣지도 않는다.
// 표가 아직 없으면(마이그레이션 전) 조용히 건너뛴다: 점검 자체는 늘 된다.
import type { FindCheckResult } from "./find-check";

export const STATS_KEEP_DAYS = 365;

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

/** 같은 사이트로 셀 도메인: 소문자, 앞의 www. 뺌 */
export const statsDomain = (url: string): string => new URL(url).hostname.toLowerCase().replace(/^www\./, "");

async function key(db: D1Database): Promise<CryptoKey> {
  const fresh = hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
  await db.prepare("INSERT OR IGNORE INTO check_stats_key (name, secret) VALUES ('site', ?)").bind(fresh).run();
  const row = await db.prepare("SELECT secret FROM check_stats_key WHERE name = 'site'").first<{ secret: string }>();
  if (!row) throw new Error("no stats key");
  return crypto.subtle.importKey("raw", enc.encode(row.secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}
const sign = async (k: CryptoKey, text: string) => hex(await crypto.subtle.sign("HMAC", k, enc.encode(text)));

/** 저장할 내용: 상태만. 확인한 내용(facts)·주소는 넣지 않는다 */
export function statsItems(r: FindCheckResult) {
  const states = (xs: { key: string; state: string }[] | undefined) => Object.fromEntries((xs ?? []).map((x) => [x.key, x.state]));
  return { page: states(r.items), security: states(r.security), scrape: states(r.scrape) };
}

/** 저장하면 그 줄의 번호를, 못 하면 null을 돌려준다 */
export async function saveCheckStats(db: D1Database, r: FindCheckResult, day: string, now = new Date()): Promise<number | null> {
  try {
    const k = await key(db);
    const site = await sign(k, `site:${statsDomain(r.final ?? r.url)}`);
    const row = await db
      .prepare("INSERT INTO check_stats (day, site, platform, items, created_at) VALUES (?, ?, ?, ?, ?) RETURNING id")
      .bind(day, site, r.platform ? 1 : 0, JSON.stringify(statsItems(r)), now.toISOString())
      .first<{ id: number }>();
    return row?.id ?? null;
  } catch (err) {
    console.error("check_stats", err instanceof Error ? err.message : err);
    return null;
  }
}

/** 메일로 도메인을 알려 준 사람의 기록을 모두 지운다(관리 화면). 지운 수를 돌려준다 */
export async function forgetCheckStats(db: D1Database, domain: string): Promise<number> {
  const site = await sign(await key(db), `site:${domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[/?#].*$/, "").replace(/^www\./, "")}`);
  const res = await db.prepare("DELETE FROM check_stats WHERE site = ?").bind(site).run();
  return res.meta.changes ?? 0;
}
