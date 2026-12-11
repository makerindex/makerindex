// MCP 연결 조건(2026-12-11 대표 결정 「품질 점수」 2-A, migrations/0014).
// 한 시간에 한 번(예약 작업) 오래된 것부터 몇 개씩, 도구마다 약 1주에 한 번. 서버마다 요청 3번: initialize → notifications/initialized → tools/list.
// - 바로 연결(direct): 로그인 없이 도구 목록까지 받음
// - 로그인 필요(login): 401 — 잘못이 아니라 사실로 싣는다. 403은 봇 막기 화면도 돌려줘서 판단 불가로 둔다(12/11 토론, 대표 1-A)
// - 응답 없음(no_answer): 2번 연속 실패해야 붙인다. 한 번 실패는 그 전 상태를 그대로 둔다(일시 장애로 다투지 않게)
// - 판단이 안 서는 경우(인사는 됐는데 도구 목록이 JSON-RPC 오류, 405 등)는 아무것도 바꾸지 않는다
// 상대 서버가 보낸 글(도구 이름·설명)은 저장하지도 실행하지도 않는다. 받는 크기와 시간을 제한한다. 점수·순서에는 쓰지 않는다.
import { toolsHash } from "../lib/checks";
import { nowIso } from "../lib/time";
import { recordMcpTools } from "./checks";
import type { Fetcher } from "./links";

export const MCP_EVERY_DAYS = 7;
/** 한 번에 확인하는 서버 수(서버 하나에 요청 3번 — 같은 예약 작업의 바깥 숫자 요청과 합쳐 Worker 한도 안에서) */
export const MCP_PER_RUN = 5;
const MAX_BYTES = 512 * 1024;
const TIMEOUT_MS = 8_000;
// 어떤 점검인지, 어떻게 빼 달라고 하는지 적은 곳(/ranking#mcp-watch)
const UA = "MakerIndex MCP check (+https://makerindex.dev/ranking#mcp-watch)";
const PROTOCOL = "2025-06-18";
const NL = String.fromCharCode(10);

export type McpState = "direct" | "login" | "no_answer";
export type Probe = "direct" | "login" | "fail" | "unclear";

interface Step {
  status: number;
  session: string | null;
  /** 같은 id의 JSON-RPC 응답. 너무 크면 "big" */
  msg: { result?: unknown; error?: unknown } | "big" | null;
}

/** 본문을 조금씩 읽다가 id가 맞는 JSON-RPC 응답을 찾으면 멈춘다(SSE로 열어 둔 채 두는 서버가 있어서). */
async function readReply(res: Response, id: number): Promise<{ result?: unknown; error?: unknown } | "big" | null> {
  if (!res.body) return null;
  const sse = (res.headers.get("content-type") ?? "").includes("text/event-stream");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  const find = (): { result?: unknown; error?: unknown } | null => {
    const parts = sse
      ? text
          .split(NL)
          .filter((l) => l.startsWith("data:"))
          .map((l) => l.slice(5).trim())
      : [text];
    for (const p of parts) {
      try {
        const v = JSON.parse(p) as unknown;
        for (const m of Array.isArray(v) ? v : [v]) {
          if (m && typeof m === "object" && (m as { id?: unknown }).id === id) return m as { result?: unknown; error?: unknown };
        }
      } catch {
        /* 아직 덜 받음 */
      }
    }
    return null;
  };
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (value) {
        size += value.byteLength;
        text += decoder.decode(value, { stream: true });
        const m = find();
        if (m) return m;
        if (size > MAX_BYTES) return "big";
      }
      if (done) return find();
    }
  } finally {
    reader.cancel().catch(() => {});
  }
}

async function post(fetcher: Fetcher, url: string, body: Record<string, unknown>, session: string | null, initialized: boolean): Promise<Step> {
  const res = await fetcher(url, {
    method: "POST",
    redirect: "follow",
    headers: {
      "User-Agent": UA,
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      ...(session ? { "Mcp-Session-Id": session } : {}),
      ...(initialized ? { "MCP-Protocol-Version": PROTOCOL } : {}),
      // 우리 MCP를 확인할 때는 측정에서 점검으로 빼도록(src/db/usage.ts isSelfTest)
      ...(["makerindex.dev", "www.makerindex.dev"].includes(new URL(url).hostname.toLowerCase()) ?{ "x-makerindex-selftest": "mcp-connect" } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const id = typeof body.id === "number" ? body.id : null;
  if (id === null || res.status < 200 || res.status >= 300) {
    await res.body?.cancel().catch(() => {});
    return { status: res.status, session: res.headers.get("mcp-session-id"), msg: null };
  }
  return { status: res.status, session: res.headers.get("mcp-session-id"), msg: await readReply(res, id) };
}

const isLogin = (status: number) => status === 401;
/** 403: 로그인 요구인지 봇 막기인지 알 수 없다 */
const isBlocked = (status: number) => status === 403;
const isObject = (v: unknown) => typeof v === "object" && v !== null;

/** 한 서버의 연결 조건을 본다. 요청 최대 3번. */
export async function probeMcp(url: string, fetcher: Fetcher = fetch): Promise<Probe> {
  return (await probeMcpTools(url, fetcher)).probe;
}

/** 연결 조건 + 바로 연결되면 도구 목록의 지문(이름·설명·입력 모양의 해시. 글은 남기지 않는다. 「받기 전에 볼 것」, migrations/0016) */
export async function probeMcpTools(url: string, fetcher: Fetcher = fetch): Promise<{ probe: Probe; hash: string | null }> {
  let hash: string | null = null;
  const probe = await (async (): Promise<Probe> => {
  try {
    const init = await post(
      fetcher,
      url,
      { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: "makerindex-check", version: "1.0.0" } } },
      null,
      false,
    );
    if (isLogin(init.status)) return "login";
    if (isBlocked(init.status)) return "unclear";
    if (init.status === 405) return "unclear"; // 옛 SSE 방식 등 — 이 요청으로는 판단 못 함
    if (init.status < 200 || init.status >= 300 || init.msg === null || init.msg === "big" || !isObject(init.msg.result)) return "fail";
    const session = init.session;
    const ready = await post(fetcher, url, { jsonrpc: "2.0", method: "notifications/initialized" }, session, true);
    if (isLogin(ready.status)) return "login";
    if (isBlocked(ready.status)) return "unclear";
    const list = await post(fetcher, url, { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }, session, true);
    if (isLogin(list.status)) return "login";
    if (isBlocked(list.status)) return "unclear";
    if (list.status >= 200 && list.status < 300 && (list.msg === "big" || (list.msg !== null && isObject(list.msg.result)))) {
      if (list.msg !== "big") hash = await toolsHash(list.msg.result).catch(() => null);
      return "direct";
    }
    if (list.status >= 200 && list.status < 300 && list.msg !== null && list.msg !== "big" && list.msg.error !== undefined) return "unclear";
    return "fail";
  } catch {
    return "fail";
  }
  })();
  return { probe, hash };
}

export interface McpReport {
  checked: number;
  direct: number;
  login: number;
  no_answer: number;
  failed: number;
  unclear: number;
}

interface DueRow {
  id: string;
  mcp_url: string;
  mcp_state: McpState | null;
  mcp_state_at: string | null;
  mcp_fail_count: number;
  mcp_checked_url: string | null;
}

export async function checkMcpServers(
  db: D1Database,
  o: { fetcher?: Fetcher; now?: Date; perRun?: number } = {},
): Promise<McpReport> {
  const now = o.now ?? new Date();
  const before = new Date(now.getTime() - MCP_EVERY_DAYS * 864e5).toISOString();
  const { results } = await db
    .prepare(
      `SELECT id, mcp_url, mcp_state, mcp_state_at, mcp_fail_count, mcp_checked_url FROM tools
       WHERE status = 'published' AND archived_at IS NULL AND mcp_url IS NOT NULL AND mcp_url <> ''
         AND (mcp_checked_at IS NULL OR mcp_checked_at < ? OR mcp_checked_url IS NOT mcp_url)
       ORDER BY mcp_checked_at IS NOT NULL, mcp_checked_at LIMIT ?`,
    )
    .bind(before, o.perRun ?? MCP_PER_RUN)
    .all<DueRow>();
  const report: McpReport = { checked: 0, direct: 0, login: 0, no_answer: 0, failed: 0, unclear: 0 };
  for (const t of results) {
    const at = nowIso(now);
    const same = t.mcp_checked_url === t.mcp_url;
    // 이전 주소의 결과는 새 주소에 쓰지 않는다
    let state: McpState | null = same ? t.mcp_state : null;
    let stateAt: string | null = same ? t.mcp_state_at : null;
    let fails = same ? t.mcp_fail_count : 0;
    let probe: Probe = "fail";
    let hash: string | null = null;
    if (/^https:\/\//i.test(t.mcp_url)) ({ probe, hash } = await probeMcpTools(t.mcp_url, o.fetcher ?? fetch));
    else probe = "unclear";
    if (probe === "direct" || probe === "login") {
      state = probe;
      stateAt = at;
      fails = 0;
      report[probe]++;
    } else if (probe === "fail") {
      fails++;
      if (fails >= 2) {
        stateAt = at;
        state = "no_answer";
        report.no_answer++;
      } else report.failed++;
    } else report.unclear++;
    report.checked++;
    await db
      .prepare("UPDATE tools SET mcp_state = ?, mcp_state_at = ?, mcp_fail_count = ?, mcp_checked_at = ?, mcp_checked_url = ? WHERE id = ?")
      .bind(state, stateAt, fails, at, t.mcp_url, t.id)
      .run();
    if (probe === "direct" && hash) await recordMcpTools(db, t.id, t.mcp_url, hash, at);
  }
  return report;
}
