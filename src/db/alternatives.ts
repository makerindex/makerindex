// 「X 대신 쓸 작은 도구」(12/10 대표 확정, 시안 design/mockup-v1/Alternatives.dc.html)
// 만든 사람이 카드의 alternative_to 칸에 적은 제품 이름으로 모은다.
// - 주인 확인된 공개 도구의 것만 센다(유명한 이름을 끌어다 노출만 늘리는 것을 막으려고).
// - 같은 이름(altKey가 같은 것)이 3개 이상일 때만 페이지가 생긴다. 그보다 적으면 페이지도 사이트맵도 없다.
// - 순서는 모음과 같은 규칙(주인 확인 먼저, 최근 갱신) — 모두 주인 확인된 도구라 결국 최근 갱신 순.
import { altKey } from "../lib/card";
import { COLUMNS, type PublicTool, type Row, toPublic } from "./tools";

export const MIN_ALT_TOOLS = 3;
const MAX_SCAN = 3000;

export interface AltSummary {
  key: string;
  /** 가장 많이 쓰인 표기(같으면 먼저 나온 것) */
  name: string;
  count: number;
  updated_at: string;
  slugs: string[];
}

export interface AltPage extends AltSummary {
  tools: PublicTool[];
}

async function candidates(db: D1Database): Promise<PublicTool[]> {
  const { results } = await db
    .prepare(
      `SELECT ${COLUMNS} FROM tools t WHERE t.status = 'published' AND t.archived_at IS NULL AND t.ownership = 'verified' AND t.alternative_to != '[]'
       ORDER BY t.updated_at DESC LIMIT ${MAX_SCAN}`,
    )
    .all<Row>();
  return results.map(toPublic);
}

/** 도구들을 이름 열쇠별로 묶는다(한 도구가 같은 이름을 두 번 적어도 한 번만) */
export function groupAlternatives(tools: PublicTool[]): Map<string, { names: Map<string, number>; tools: PublicTool[] }> {
  const out = new Map<string, { names: Map<string, number>; tools: PublicTool[] }>();
  for (const t of tools) {
    const seen = new Set<string>();
    for (const raw of t.alternative_to) {
      const name = raw.trim();
      const key = altKey(name);
      if (!key || seen.has(key) || key === altKey(t.name)) continue;
      seen.add(key);
      const g = out.get(key) ?? { names: new Map<string, number>(), tools: [] as PublicTool[] };
      g.names.set(name, (g.names.get(name) ?? 0) + 1);
      g.tools.push(t);
      out.set(key, g);
    }
  }
  return out;
}

function summarize(key: string, g: { names: Map<string, number>; tools: PublicTool[] }): AltSummary {
  let name = key;
  let best = 0;
  for (const [n, c] of g.names) {
    if (c > best) {
      best = c;
      name = n;
    }
  }
  return {
    key,
    name,
    count: g.tools.length,
    updated_at: g.tools.reduce((a, x) => (x.updated_at > a ? x.updated_at : a), ""),
    slugs: g.tools.map((x) => x.slug),
  };
}

/** 페이지가 있는(3개 이상) 「X 대신」 전체, 도구가 많은 순 */
export async function listAlternatives(db: D1Database): Promise<AltSummary[]> {
  const groups = groupAlternatives(await candidates(db));
  return [...groups.entries()]
    .filter(([, g]) => g.tools.length >= MIN_ALT_TOOLS)
    .map(([k, g]) => summarize(k, g))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}

/** 「X 대신」 한 페이지. 3개보다 적으면 page는 없고, 몇 개 모였는지(count)만 알려 준다 */
export async function getAlternatives(db: D1Database, key: string): Promise<{ page: AltPage | null; count: number; name: string }> {
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(key)) return { page: null, count: 0, name: key };
  const g = groupAlternatives(await candidates(db)).get(key);
  if (!g) return { page: null, count: 0, name: key };
  if (g.tools.length < MIN_ALT_TOOLS) return { page: null, count: g.tools.length, name: summarize(key, g).name };
  const tools = [...g.tools].sort((a, b) => Number(b.ownership === "verified") - Number(a.ownership === "verified") || (a.updated_at < b.updated_at ? 1 : -1));
  const s = summarize(key, { names: g.names, tools });
  return { page: { ...s, tools }, count: s.count, name: s.name };
}

/** 이 도구들 중 하나라도 들어간 「X 대신」 페이지(모음 페이지 아래 칩) */
export function alternativesWithAny(all: AltSummary[], slugs: string[], exceptKey?: string): AltSummary[] {
  const set = new Set(slugs);
  return all.filter((a) => a.key !== exceptKey && a.slugs.some((s) => set.has(s)));
}
