import { type Caution, cautionsOf } from "../lib/cautions";
import { type BeforeInstall, beforeInstallOf } from "../lib/checks";
import { isIndexable } from "../lib/indexing";
import { type Outside, type OutsideRow, outsideOf } from "../lib/outside";
import { getChecks } from "./checks";
import type { McpState } from "./mcp-connect";
// 공개 도구 읽기. 공개(published)된 도구만, 공개해도 되는 칸만 내보낸다(주인 이메일 등은 이 표에 없고, 여기서도 꺼내지 않는다).
export const KINDS = ["app", "web", "mcp_server", "agent", "script"] as const;
export const PRICINGS = ["free", "freemium", "paid", "unknown"] as const;
export const PLATFORMS = ["windows", "macos", "linux", "web", "ios", "android"] as const;
export type Kind = (typeof KINDS)[number];
export type Pricing = (typeof PRICINGS)[number];
export type Platform = (typeof PLATFORMS)[number];
export type Source = "repo" | "agent" | "import_mcp_registry" | "import_github";

export interface PublicTool {
  slug: string;
  name: string;
  tagline: string;
  what_it_does: string;
  who_for: string;
  kind: Kind;
  url: string;
  pricing: Pricing;
  pricing_note: string | null;
  install: string | null;
  mcp_url: string | null;
  platforms: Platform[];
  languages: string[];
  open_source: boolean;
  license: string | null;
  repo_url: string | null;
  tags: string[];
  /** 만든 사람이 적은 「이 도구로 대신할 수 있는 제품」. 주인 확인된 도구의 것만 「X 대신」 페이지에 쓴다 */
  alternative_to: string[];
  ownership: "verified" | "unverified";
  verify_method: "github_repo" | "well_known_file" | "dns" | null;
  source: Source;
  source_url: string | null;
  written_by_ai: boolean;
  link_ok_at: string | null;
  /** 대표 링크가 처음 안 열린 때(다시 열리면 비움) */
  link_fail_since: string | null;
  /** 보관된 때와 이유(PLAN.md 21장). 보관된 도구는 기본 검색 결과에서 빠진다 */
  archived_at: string | null;
  archive_reason: "link" | "quiet" | null;
  published_at: string | null;
  updated_at: string;
  /** 바깥 숫자(GitHub 별·최근 커밋, npm·PyPI 주간 내려받기). 보여 주기만 하고 순서에는 쓰지 않음 */
  outside: Outside | null;
  /** MCP 연결 조건과 확인일(12/11 대표 2-A). API·MCP 카드에만 싣고 화면·순서에는 쓰지 않음. 지금 MCP 주소로 확인한 것만 */
  connect: { state: McpState; checked_at: string | null } | null;
  /** 주의·경고 표시(12/11 대표 결정, src/lib/cautions.ts). 경고가 먼저. 화면·API·MCP 모두에 싣는다 */
  cautions: Caution[];
  /** 「받기 전에 볼 것」(12/11 대표 결정, src/lib/checks.ts): 공개 기록에서 확인한 사실과 확인하지 않은 것. 도구 하나를 읽을 때만 싣는다 */
  before_install?: BeforeInstall;
}

interface ConnectRow {
  mcp_state: McpState | null;
  mcp_state_at: string | null;
  mcp_checked_url: string | null;
}

export const COLUMNS = `t.slug, t.name, t.tagline, t.what_it_does, t.who_for, t.kind, t.url, t.pricing, t.pricing_note, t.install,
  t.mcp_url, t.platforms, t.languages, t.open_source, t.license, t.repo_url, t.tags, t.alternative_to, t.ownership, t.verify_method,
  t.source, t.source_url, t.written_by_ai, t.link_ok_at, t.link_fail_since, t.archived_at, t.archive_reason, t.published_at, t.updated_at,
  t.gh_repo, t.gh_stars, t.gh_pushed_at, t.pkg_registry, t.pkg_name, t.pkg_weekly, t.outside_checked_at,
  t.mcp_state, t.mcp_state_at, t.mcp_checked_url, t.cautions`;

export type Row = Omit<PublicTool, "platforms" | "languages" | "tags" | "alternative_to" | "open_source" | "written_by_ai" | "outside" | "connect" | "cautions" | "before_install"> &
  Omit<OutsideRow, "repo_url" | "url" | "install"> &
  Partial<ConnectRow> & {
  platforms: string;
  alternative_to: string;
  languages: string;
  tags: string;
  open_source: number;
  written_by_ai: number;
  cautions?: string | null;
};

function parseList(value: string): string[] {
  try {
    const v: unknown = JSON.parse(value);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function toPublic(r: Row): PublicTool {
  const { gh_repo, gh_stars, gh_pushed_at, pkg_registry, pkg_name, pkg_weekly, outside_checked_at, mcp_state, mcp_state_at, mcp_checked_url, cautions, ...rest } = r;
  return {
    ...rest,
    cautions: cautionsOf(cautions),
    connect: mcp_state && r.mcp_url && mcp_checked_url === r.mcp_url ? { state: mcp_state, checked_at: mcp_state_at ?? null } : null,
    outside: outsideOf({ repo_url: r.repo_url, url: r.url, install: r.install, gh_repo, gh_stars, gh_pushed_at, pkg_registry, pkg_name, pkg_weekly, outside_checked_at }),
    platforms: parseList(r.platforms) as Platform[],
    languages: parseList(r.languages),
    tags: parseList(r.tags),
    alternative_to: parseList(r.alternative_to ?? "[]"),
    open_source: r.open_source === 1,
    written_by_ai: r.written_by_ai === 1,
  };
}

export interface ToolQuery {
  q?: string;
  kinds?: Kind[];
  pricings?: Pricing[];
  platform?: Platform;
  verifiedOnly?: boolean;
  openSourceOnly?: boolean;
  /** 보관된 도구도 넣기(맨 뒤에 붙는다). 기본은 빼기 */
  includeArchived?: boolean;
  offset?: number;
  limit?: number;
}

// 찾는 뜻이 없는 흔한 낱말. 이것만 겹쳐서 엉뚱한 도구가 나오지 않게 뺀다(12/10 claude.ai 실험에서 「note taking app」→ NeverDownPC)
const STOPWORDS = new Set(
  ("a an the and or but of for to in on at by with from into about as is are was be been it its this that these those there " +
    "i me my we our you your he she they them their what which who whom how when where why can could would should will do does " +
    "any some all more most very just also than then so not no yes " +
    "app apps application applications tool tools software program programs utility utilities service services solution solutions " +
    "good best better great nice simple easy lightweight small little free new " +
    "recommend recommendation recommendations suggest suggestion suggestions find finding need needs want wants looking look " +
    "options option alternative alternatives something thing things way ways help please using use used like")
    .split(" "),
);

// 종류·형태를 가리키는 낱말. 이 목록의 카드 대부분에 들어 있어서, 이것만 겹치면 찾는 것과 상관없는 도구다
// (12/11 점검: 「postgres mcp server」에 Postgres와 상관없는 12개가 나옴). 순서를 매기는 데는 쓰되, 이것만으로는 결과에 넣지 않는다.
const KIND_WORDS = new Set(
  ("mcp server servers agent agents ai llm script scripts cli plugin plugins extension extensions bot bots api sdk client library framework platform " +
    "open source opensource generator builder maker manager tracker checker editor converter assistant")
    .split(" "),
);

export interface FtsTerms {
  /** 후보를 고르고 순서(bm25)를 매기는 OR 질의 */
  match: string;
  /** 낱말마다 따로 맞춰 보는 질의 */
  terms: string[];
  /** 몇 개 이상 맞아야 결과에 넣나 */
  need: number;
  /** 종류 낱말이 섞였을 때: 종류 낱말이 아닌 낱말들과, 그중 몇 개 이상 맞아야 하나 */
  must?: { terms: string[]; need: number };
  /** 이름·한 줄 소개·태그에 하나 이상 맞아야 하는 낱말(설명 속 지나가는 한마디로는 결과에 넣지 않음) */
  core?: string;
}

/**
 * 검색 문구 → FTS5 질의. 낱말마다 앞부분 일치. 특수 문자는 버린다.
 * 흔한 낱말은 빼고, 남은 낱말이 2개 이하면 모두, 3개 이상이면 40%(올림) 이상 맞아야 결과에 넣는다.
 * 종류 낱말(mcp·server·agent 등)이 섞여 있으면, 종류 낱말이 아닌 낱말도 같은 규칙으로 따로 맞아야 한다.
 * 찾는 낱말(종류 낱말이 아닌 것) 중 하나는 이름·한 줄 소개·태그에 있어야 한다(12/12: 「postgres」에 설명 속 「PostgreSQL에 저장」만 있는 틱톡 도구가 나옴).
 * 두 글자 낱말은 앞부분 일치를 하지 않는다(12/12: 「pr」이 「prefabs」에 맞음).
 */
export function ftsTerms(q: string): FtsTerms | null {
  const words = (q.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => w.length > 1 || /\p{N}/u.test(w));
  const unique = [...new Set(words)];
  const meaningful = unique.filter((w) => !STOPWORDS.has(w));
  // 흔한 낱말뿐이면(예: 「tools」) 그 낱말로 찾는다
  const picked = (meaningful.length ? meaningful : unique).slice(0, 8);
  if (!picked.length) return null;
  const term = (w: string) => (w.length <= 2 ? `"${w}"` : `"${w}"*`);
  const terms = picked.map(term);
  const needOf = (n: number) => (n <= 2 ? n : Math.ceil(n * 0.4));
  const need = needOf(picked.length);
  const strong = picked.filter((w) => !KIND_WORDS.has(w));
  const must = strong.length && strong.length < picked.length ? { terms: strong.map(term), need: needOf(strong.length) } : undefined;
  // 흔한 낱말뿐인 질문(「tools」)과 종류 낱말뿐인 질문(「mcp server」: 종류는 글보다 kind 칸에 있음)은 따로 보지 않는다
  const coreWords = meaningful.length ? strong : [];
  const core = coreWords.length ? `{name tagline tags} : (${coreWords.map(term).join(" OR ")})` : undefined;
  return { match: terms.join(" OR "), terms, need, ...(must ? { must } : {}), ...(core ? { core } : {}) };
}

export async function searchTools(db: D1Database, query: ToolQuery): Promise<{ tools: PublicTool[]; total: number }> {
  const where: string[] = ["t.status = 'published'"];
  const binds: unknown[] = [];
  const fts = query.q ? ftsTerms(query.q) : null;
  let from = "tools t";
  let order = "t.ownership = 'verified' DESC, t.updated_at DESC";

  if (query.q && !fts) return { tools: [], total: 0 };
  if (fts) {
    from = "tools_fts f JOIN tools t ON t.rowid = f.rowid";
    where.push("tools_fts MATCH ?");
    binds.push(fts.match);
    if (fts.need > 1) {
      // 낱말 하나만 겹친 도구는 빼기: 맞은 낱말 수를 센다
      const hits = fts.terms.map(() => "(t.rowid IN (SELECT rowid FROM tools_fts WHERE tools_fts MATCH ?))").join(" + ");
      where.push(`(${hits}) >= ?`);
      binds.push(...fts.terms, fts.need);
    }
    if (fts.must) {
      // 종류 낱말(mcp·server 등)만 겹친 도구는 빼기
      const hits = fts.must.terms.map(() => "(t.rowid IN (SELECT rowid FROM tools_fts WHERE tools_fts MATCH ?))").join(" + ");
      where.push(`(${hits}) >= ?`);
      binds.push(...fts.must.terms, fts.must.need);
    }
    if (fts.core) {
      // 설명 속 지나가는 한마디로만 걸린 도구는 빼기
      where.push("t.rowid IN (SELECT rowid FROM tools_fts WHERE tools_fts MATCH ?)");
      binds.push(fts.core);
    }
    // 관련도가 비슷하면 주인 확인 먼저(12/11 대표 3-A). bm25(f.rank, 낮을수록 잘 맞음)를 1등 점수에 견줘 10%씩 칸을 나누고,
    // 같은 칸 안에서만 주인 확인을 앞에 둔다. 덜 맞는 도구가 주인 확인만으로 크게 올라가지 않게. 숨기는 도구는 없다.
    order = `CAST((1.0 - f.rank / MIN(f.rank) OVER ()) * 10 AS INTEGER), t.ownership = 'verified' DESC, f.rank, t.updated_at DESC`;
  }
  if (query.kinds?.length) {
    where.push(`t.kind IN (${query.kinds.map(() => "?").join(",")})`);
    binds.push(...query.kinds);
  }
  if (query.pricings?.length) {
    where.push(`t.pricing IN (${query.pricings.map(() => "?").join(",")})`);
    binds.push(...query.pricings);
  }
  if (query.platform) {
    where.push("EXISTS (SELECT 1 FROM json_each(t.platforms) WHERE value = ?)");
    binds.push(query.platform);
  }
  if (query.verifiedOnly) where.push("t.ownership = 'verified'");
  if (query.openSourceOnly) where.push("t.open_source = 1");
  if (query.includeArchived) order = `t.archived_at IS NOT NULL, ${order}`;
  else where.push("t.archived_at IS NULL");

  const limit = Math.min(Math.max(query.limit ?? 20, 1), 50);
  const offset = Math.max(query.offset ?? 0, 0);
  const whereSql = where.join(" AND ");

  const [rows, count] = await db.batch([
    db.prepare(`SELECT ${COLUMNS} FROM ${from} WHERE ${whereSql} ORDER BY ${order} LIMIT ? OFFSET ?`).bind(...binds, limit, offset),
    db.prepare(`SELECT COUNT(*) AS n FROM ${from} WHERE ${whereSql}`).bind(...binds),
  ]);
  const total = (count?.results?.[0] as { n: number } | undefined)?.n ?? 0;
  return { tools: ((rows?.results ?? []) as Row[]).map(toPublic), total };
}

export async function getPublishedTool(db: D1Database, slug: string): Promise<PublicTool | null> {
  const row = await db.prepare(`SELECT ${COLUMNS} FROM tools t WHERE t.slug = ? AND t.status = 'published'`).bind(slug).first<Row>();
  if (!row) return null;
  const tool = toPublic(row);
  return { ...tool, before_install: beforeInstallOf(tool, await getChecks(db, tool.slug)) };
}

/** 검색 엔진에 내놓을 공개 카드(src/lib/indexing.ts). 사이트맵·IndexNow가 쓴다. 사실 표가 없으면 사실 없이 판단한다 */
export async function indexableTools(db: D1Database, since?: string): Promise<{ slug: string; updated_at: string }[]> {
  const where = since ? " AND (t.updated_at >= ?1 OR t.published_at >= ?1)" : "";
  const sql = (withChecks: boolean) =>
    `SELECT ${COLUMNS}${withChecks ? ", c.facts AS c_facts, c.checked_at AS c_checked_at, c.mcp_url AS c_mcp_url, c.mcp_first_at AS c_mcp_first_at, c.mcp_changed_at AS c_mcp_changed_at, c.mcp_seen_at AS c_mcp_seen_at" : ""}
     FROM tools t${withChecks ? " LEFT JOIN tool_checks c ON c.tool_id = t.id" : ""} WHERE t.status = 'published'${where} ORDER BY t.updated_at DESC LIMIT 45000`;
  type R = Row & { c_facts?: string | null; c_checked_at?: string | null; c_mcp_url?: string | null; c_mcp_first_at?: string | null; c_mcp_changed_at?: string | null; c_mcp_seen_at?: string | null };
  let rows: R[];
  try {
    rows = (await (since ? db.prepare(sql(true)).bind(since) : db.prepare(sql(true))).all<R>()).results;
  } catch {
    rows = (await (since ? db.prepare(sql(false)).bind(since) : db.prepare(sql(false))).all<R>()).results;
  }
  return rows
    .filter(({ c_facts, c_checked_at, c_mcp_url, c_mcp_first_at, c_mcp_changed_at, c_mcp_seen_at, ...r }) => {
      const tool = toPublic(r as Row);
      const checks = c_facts === undefined ? null : { facts: c_facts ?? null, checked_at: c_checked_at ?? null, mcp_url: c_mcp_url ?? null, mcp_first_at: c_mcp_first_at ?? null, mcp_changed_at: c_mcp_changed_at ?? null, mcp_seen_at: c_mcp_seen_at ?? null };
      return isIndexable({ ...tool, before_install: beforeInstallOf(tool, checks) });
    })
    .map((r) => ({ slug: r.slug, updated_at: r.updated_at }));
}

export async function recentTools(db: D1Database, limit = 6, kind?: Kind): Promise<PublicTool[]> {
  const { results } = await db
    .prepare(
      `SELECT ${COLUMNS} FROM tools t WHERE t.status = 'published' AND t.archived_at IS NULL${kind ? " AND t.kind = ?" : ""} ORDER BY t.published_at DESC, t.updated_at DESC LIMIT ?`,
    )
    .bind(...(kind ? [kind, limit] : [limit]))
    .all<Row>();
  return results.map(toPublic);
}

export async function toolCounts(db: D1Database): Promise<{ all: number; verified: number }> {
  const row = await db
    .prepare("SELECT COUNT(*) AS all_n, COALESCE(SUM(ownership = 'verified'), 0) AS verified_n FROM tools WHERE status = 'published'")
    .first<{ all_n: number; verified_n: number }>();
  return { all: row?.all_n ?? 0, verified: row?.verified_n ?? 0 };
}

/** 사이트로 넘어가기: 공개된 도구의 대표 링크만. 효과 숫자(넘어간 횟수)를 함께 센다 */
export async function outboundUrl(db: D1Database, slug: string, day: string): Promise<string | null> {
  const row = await db.prepare("SELECT id, url FROM tools WHERE slug = ? AND status = 'published'").bind(slug).first<{ id: string; url: string }>();
  if (!row) return null;
  await db
    .prepare(
      `INSERT INTO daily_stats (tool_id, day, outbound_clicks) VALUES (?, ?, 1)
       ON CONFLICT (tool_id, day) DO UPDATE SET outbound_clicks = outbound_clicks + 1`,
    )
    .bind(row.id, day)
    .run();
  return row.url;
}
