// 카드 없는 원격 MCP 서버 미리 지켜보기(2026-12-11 대표 결정 5번, migrations/0017, 규칙은 /ranking#mcp-watch).
// - 찾기: 공식 MCP 레지스트리를 조금씩 넘기며 원격 주소(streamable-http, https, 주소에 빈칸 표시 없음, 필수 헤더 없음)를 모은다. 1,000개까지.
// - 보기: 주마다 한 번, 인사·준비 알림·도구 목록 요청 3번(src/db/mcp-connect.ts probeMcpTools와 같음). 도구는 절대 실행하지 않는다.
//   도구 설명의 지문만 남기고, 바뀐 때만 기록(mcp_watch_log)에 한 줄 적는다.
// - 로그인을 요구하면(401) 「로그인 필요」로 적고 다시 묻지 않는다. 4번 연속 답이 없거나 판단이 안 서면 그만 본다.
// - 같은 주소로 우리 카드가 생기면 카드 쪽 확인(매주 연결 조건)으로 넘기고 여기서는 그만 본다. 지켜본 날짜는 카드로 이어진다.
// - 운영자가 빼 달라면 src/data/mcp-watch-optout.ts에 호스트를 적어 배포한다. 다음 차례에 줄과 기록을 지운다.
// 화면에는 보이지 않는다. 점수·순서에 쓰지 않는다.
import { WATCH_OPT_OUT } from "../data/mcp-watch-optout";
import { nowIso } from "../lib/time";
import type { Fetcher } from "./links";
import { REGISTRY, UA, str } from "./imports";
import { type Probe, probeMcpTools } from "./mcp-connect";

/** 지켜보는(그만 보지 않은) 서버 수의 상한. 대표 결정: 1,000개에서 시작 */
export const WATCH_MAX = 1000;
export const WATCH_EVERY_DAYS = 7;
/** 한 번(한 시간)에 확인하는 서버 수. 12 × 168시간 ≈ 주 2,000개라 1,000개를 한 주 안에 돈다 */
export const WATCH_PER_RUN = 12;
/** 한 번에 넘기는 레지스트리 페이지 수 */
export const WATCH_PAGES = 5;
const PAGE_SIZE = 100;
/** 연속 실패·판단 불가가 이만큼이면 그만 본다 */
const GIVE_UP = 4;
const SOURCE = "mcp_watch";

interface Remote {
  type?: unknown;
  url?: unknown;
  headers?: { isRequired?: unknown }[] | null;
}
interface Entry {
  server?: { name?: unknown; remotes?: Remote[] | null };
  _meta?: Record<string, { status?: unknown; isLatest?: unknown } | undefined>;
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
};

/** 지켜볼 수 있는 원격 주소인가 */
export function watchableUrl(r: Remote): string | null {
  if (r.type !== "streamable-http") return null; // 옛 SSE 방식은 이 요청으로 판단이 안 선다
  const url = str(r.url);
  if (!url || url.length > 300 || !/^https:\/\//i.test(url) || /[{}\s]/.test(url)) return null;
  if ((r.headers ?? []).some((h) => h?.isRequired === true)) return null; // 키를 넣어야만 답하는 곳
  const host = hostOf(url);
  if (!host || host === "makerindex.dev" || host.endsWith(".makerindex.dev") || host === "localhost") return null;
  return url;
}

export interface WatchReport {
  pages: number;
  added: number;
  checked: number;
  first: number;
  changed: number;
  login: number;
  no_answer: number;
  given_up: number;
  carded: number;
  opted_out: number;
  stopped?: string;
}

interface State {
  cursor: string | null;
  since: string | null;
  scan_started: string | null;
}

async function loadState(db: D1Database): Promise<State> {
  return (await db.prepare("SELECT cursor, since, scan_started FROM import_state WHERE source = ?").bind(SOURCE).first<State>()) ?? { cursor: null, since: null, scan_started: null };
}
async function saveState(db: D1Database, s: State, now: string): Promise<void> {
  await db
    .prepare(
      `INSERT INTO import_state (source, cursor, since, scan_started, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (source) DO UPDATE SET cursor = excluded.cursor, since = excluded.since, scan_started = excluded.scan_started, updated_at = excluded.updated_at`,
    )
    .bind(SOURCE, s.cursor, s.since, s.scan_started, now)
    .run();
}

/** 레지스트리를 몇 페이지 넘기며 지켜볼 주소를 더한다(상한까지) */
async function discover(db: D1Database, fetcher: Fetcher, now: string, report: WatchReport, o: { pages: number; max: number; optOut: readonly string[] }) {
  const active = await db.prepare("SELECT COUNT(*) AS n FROM mcp_watch WHERE stopped IS NULL").first<{ n: number }>();
  let room = o.max - (active?.n ?? 0);
  if (room <= 0) return;
  const state = await loadState(db);
  for (let page = 0; page < o.pages && room > 0; page++) {
    const url = new URL(REGISTRY);
    url.searchParams.set("limit", String(PAGE_SIZE));
    if (state.cursor) url.searchParams.set("cursor", state.cursor);
    if (state.since) url.searchParams.set("updated_since", state.since);
    let body: { servers?: Entry[]; metadata?: { nextCursor?: unknown } };
    try {
      const res = await fetcher(url.toString(), { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(10_000) });
      if (!res.ok) {
        report.stopped = `registry_${res.status}`;
        break;
      }
      body = (await res.json()) as typeof body;
    } catch {
      report.stopped = "registry_unreachable";
      break;
    }
    report.pages++;
    if (!state.cursor) state.scan_started = now;
    for (const e of body.servers ?? []) {
      const m = e._meta?.["io.modelcontextprotocol.registry/official"] ?? {};
      const name = str(e.server?.name);
      if (!name || m.status !== "active" || m.isLatest !== true) continue;
      for (const r of e.server?.remotes ?? []) {
        const u = watchableUrl(r);
        if (!u || o.optOut.includes(hostOf(u)) || room <= 0) continue;
        const ins = await db.prepare("INSERT OR IGNORE INTO mcp_watch (url, name, added_at) VALUES (?, ?, ?)").bind(u, name.slice(0, 200), now).run();
        if (ins.meta.changes > 0) {
          report.added++;
          room--;
        }
      }
    }
    const next = str(body.metadata?.nextCursor);
    if (next) state.cursor = next;
    else {
      // 끝까지 읽음: 다음부터는 이번 훑기 시작 뒤에 바뀐 것만
      state.cursor = null;
      state.since = state.scan_started ?? now;
      state.scan_started = null;
      await saveState(db, state, now);
      break;
    }
    await saveState(db, state, now);
  }
}

interface Row {
  url: string;
  state: "direct" | "login" | "no_answer" | null;
  hash: string | null;
  first_at: string | null;
  fail_count: number;
}

const log = (db: D1Database, url: string, at: string, event: string, hash: string | null = null) =>
  db.prepare("INSERT INTO mcp_watch_log (url, at, event, hash) VALUES (?, ?, ?, ?)").bind(url, at, event, hash).run();

/** 한 번 돌리기: 빼 달라는 곳 지우기 → 레지스트리에서 더 찾기 → 차례가 된 서버 확인 */
export async function watchMcpServers(
  db: D1Database,
  o: { fetcher?: Fetcher; now?: Date; perRun?: number; pages?: number; max?: number; optOut?: readonly string[] } = {},
): Promise<WatchReport> {
  const fetcher = o.fetcher ?? fetch;
  const nowDate = o.now ?? new Date();
  const now = nowIso(nowDate);
  const optOut = o.optOut ?? WATCH_OPT_OUT;
  const report: WatchReport = { pages: 0, added: 0, checked: 0, first: 0, changed: 0, login: 0, no_answer: 0, given_up: 0, carded: 0, opted_out: 0 };
  try {
    await db.prepare("SELECT 1 FROM mcp_watch LIMIT 1").first();
  } catch {
    return { ...report, stopped: "no_table" }; // 운영 DB 바꿈(0017) 전
  }

  // 빼 달라는 곳: 줄과 기록을 지운다
  for (const host of optOut) {
    const { results } = await db.prepare("SELECT url FROM mcp_watch").all<{ url: string }>();
    for (const r of results.filter((x) => hostOf(x.url) === host)) {
      await db.batch([db.prepare("DELETE FROM mcp_watch_log WHERE url = ?").bind(r.url), db.prepare("DELETE FROM mcp_watch WHERE url = ?").bind(r.url)]);
      report.opted_out++;
    }
  }

  await discover(db, fetcher, now, report, { pages: o.pages ?? WATCH_PAGES, max: o.max ?? WATCH_MAX, optOut });

  const before = nowIso(new Date(nowDate.getTime() - WATCH_EVERY_DAYS * 864e5));
  const { results } = await db
    .prepare(
      `SELECT url, state, hash, first_at, fail_count FROM mcp_watch
       WHERE stopped IS NULL AND (checked_at IS NULL OR checked_at < ?)
       ORDER BY checked_at IS NOT NULL, checked_at LIMIT ?`,
    )
    .bind(before, o.perRun ?? WATCH_PER_RUN)
    .all<Row>();

  for (const w of results) {
    // 같은 주소로 우리 카드가 생겼으면 카드 쪽 확인으로 넘긴다
    const card = await db.prepare("SELECT 1 AS x FROM tools WHERE mcp_url = ? AND status = 'published' LIMIT 1").bind(w.url).first();
    if (card) {
      await db.prepare("UPDATE mcp_watch SET stopped = 'carded' WHERE url = ?").bind(w.url).run();
      report.carded++;
      continue;
    }
    let probe: Probe;
    let hash: string | null;
    ({ probe, hash } = await probeMcpTools(w.url, fetcher));
    report.checked++;
    let state = w.state;
    let fails = w.fail_count;
    let stopped: string | null = null;
    const set: Record<string, string | number | null> = {};
    if (probe === "direct") {
      if (state === "no_answer") await log(db, w.url, now, "back");
      state = "direct";
      fails = 0;
      if (hash) {
        set.seen_at = now;
        set.hash = hash;
        if (!w.hash) {
          if (!w.first_at) set.first_at = now;
          await log(db, w.url, now, "first", hash);
          report.first++;
        } else if (w.hash !== hash) {
          set.changed_at = now;
          await log(db, w.url, now, "changed", hash);
          await db.prepare("UPDATE mcp_watch SET changes = changes + 1 WHERE url = ?").bind(w.url).run();
          report.changed++;
        }
      }
    } else if (probe === "login") {
      // 로그인 없이 답하는 곳만 본다. 다시 묻지 않는다
      state = "login";
      stopped = "login";
      await log(db, w.url, now, "login");
      report.login++;
    } else {
      fails++;
      if (probe === "fail" && fails >= 2 && state !== "no_answer") {
        state = "no_answer";
        await log(db, w.url, now, "no_answer");
        report.no_answer++;
      }
      if (fails >= GIVE_UP) {
        stopped = "no_answer";
        report.given_up++;
      }
    }
    const cols = Object.keys(set);
    await db
      .prepare(`UPDATE mcp_watch SET state = ?, fail_count = ?, checked_at = ?, stopped = ?${cols.map((c) => `, ${c} = ?`).join("")} WHERE url = ?`)
      .bind(state, fails, now, stopped, ...cols.map((c) => set[c]), w.url)
      .run();
  }
  return report;
}
