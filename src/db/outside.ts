// 바깥 숫자 채우기(PLAN.md 22장 4번, 25장 3단계). 한 시간에 한 번(예약 작업) 오래된 것부터 조금씩, 도구마다 약 1주에 한 번.
// - GitHub: 공개 저장소의 별·마지막 푸시(GitHub REST API). 로그인 앱의 Client ID·Secret이 있으면 그걸로 불러 한도를 넓힌다.
// - npm: api.npmjs.org 지난주 내려받기. PyPI: pypistats.org 지난주 내려받기.
// 숫자는 보여 주기만 하고 순서·보관에는 쓰지 않는다. 바깥 서버가 안 되면(한도·고장) 그 도구는 건너뛰고 다음에 다시 본다.
import { nowIso } from "../lib/time";
import { githubRepo, packageOf, type PackageRef } from "../lib/outside";
import type { Fetcher } from "./links";

export const OUTSIDE_EVERY_DAYS = 7;
/** 한 번에 바깥에 물어보는 도구 수(도구 하나에 요청 최대 2개 — Worker 한 번의 요청 수 한도 안에서) */
export const OUTSIDE_PER_RUN = 15;
const UA = "MakerIndex (+https://makerindex.dev)";

type Got<T> = { ok: true; value: T | null } | { ok: false };

async function getJson(fetcher: Fetcher, url: string, headers: Record<string, string> = {}): Promise<{ status: number; body: unknown }> {
  const res = await fetcher(url, { headers: { "User-Agent": UA, Accept: "application/json", ...headers }, signal: AbortSignal.timeout(8_000) });
  let body: unknown = null;
  if (res.ok) body = await res.json().catch(() => null);
  return { status: res.status, body };
}

async function github(fetcher: Fetcher, repo: string, auth: string | undefined): Promise<Got<{ stars: number; pushed: string | null; full: string }>> {
  try {
    const r = await getJson(fetcher, `https://api.github.com/repos/${repo}`, { Accept: "application/vnd.github+json", ...(auth ? { Authorization: auth } : {}) });
    if (r.status === 404 || r.status === 451) return { ok: true, value: null }; // 없어졌거나 비공개
    const b = r.body as { stargazers_count?: unknown; pushed_at?: unknown; full_name?: unknown; private?: unknown } | null;
    if (r.status !== 200 || !b || typeof b.stargazers_count !== "number" || b.private === true) return { ok: false };
    return { ok: true, value: { stars: b.stargazers_count, pushed: typeof b.pushed_at === "string" ? b.pushed_at : null, full: typeof b.full_name === "string" ? b.full_name : repo } };
  } catch {
    return { ok: false };
  }
}

async function weekly(fetcher: Fetcher, p: PackageRef): Promise<Got<number>> {
  try {
    if (p.registry === "npm") {
      const r = await getJson(fetcher, `https://api.npmjs.org/downloads/point/last-week/${p.name}`);
      if (r.status === 404) return { ok: true, value: null };
      const n = (r.body as { downloads?: unknown } | null)?.downloads;
      return r.status === 200 && typeof n === "number" ? { ok: true, value: n } : { ok: false };
    }
    const r = await getJson(fetcher, `https://pypistats.org/api/packages/${encodeURIComponent(p.name.toLowerCase())}/recent`);
    if (r.status === 404) return { ok: true, value: null };
    const n = (r.body as { data?: { last_week?: unknown } } | null)?.data?.last_week;
    return r.status === 200 && typeof n === "number" ? { ok: true, value: n } : { ok: false };
  } catch {
    return { ok: false };
  }
}

export interface OutsideReport {
  checked: number;
  nothing: number;
  failed: number;
}

export async function refreshOutside(
  db: D1Database,
  o: { fetcher?: Fetcher; githubAuth?: string; now?: Date; perRun?: number } = {},
): Promise<OutsideReport> {
  const fetcher = o.fetcher ?? fetch;
  const nowDate = o.now ?? new Date();
  const now = nowIso(nowDate);
  const due = nowIso(new Date(nowDate.getTime() - OUTSIDE_EVERY_DAYS * 864e5));
  const perRun = o.perRun ?? OUTSIDE_PER_RUN;
  // 물어볼 것이 없는 도구(저장소·패키지 없음)도 섞여 있으니 넉넉히 읽고, 바깥에 묻는 수만 센다
  const { results } = await db
    .prepare(
      `SELECT id, url, repo_url, install FROM tools
       WHERE status = 'published' AND (outside_checked_at IS NULL OR outside_checked_at < ?)
       ORDER BY outside_checked_at IS NOT NULL, outside_checked_at LIMIT ?`,
    )
    .bind(due, perRun * 4)
    .all<{ id: string; url: string; repo_url: string | null; install: string | null }>();

  const report: OutsideReport = { checked: 0, nothing: 0, failed: 0 };
  const updates: D1PreparedStatement[] = [];
  let asked = 0;
  for (const t of results) {
    const repo = githubRepo(t.repo_url) ?? githubRepo(t.url);
    const pkg = packageOf(t.install);
    if (!repo && !pkg) {
      report.nothing++;
      updates.push(
        db.prepare("UPDATE tools SET gh_repo = NULL, gh_stars = NULL, gh_pushed_at = NULL, pkg_registry = NULL, pkg_name = NULL, pkg_weekly = NULL, outside_checked_at = ? WHERE id = ?").bind(now, t.id),
      );
      continue;
    }
    if (asked >= perRun) break;
    asked++;
    const [gh, pk] = await Promise.all([repo ? github(fetcher, repo, o.githubAuth) : null, pkg ? weekly(fetcher, pkg) : null]);
    if ((gh && !gh.ok) || (pk && !pk.ok)) {
      report.failed++; // 한도·고장: 고치지 않고 다음 차례에 다시
      continue;
    }
    const g = gh?.ok ? gh.value : null;
    const w = pk?.ok ? pk.value : null;
    report.checked++;
    updates.push(
      db
        .prepare("UPDATE tools SET gh_repo = ?, gh_stars = ?, gh_pushed_at = ?, pkg_registry = ?, pkg_name = ?, pkg_weekly = ?, outside_checked_at = ? WHERE id = ?")
        .bind(g ? repo : null, g?.stars ?? null, g?.pushed ?? null, w !== null && pkg ? pkg.registry : null, w !== null && pkg ? pkg.name : null, w, now, t.id),
    );
  }
  if (updates.length) await db.batch(updates);
  return report;
}

/** GitHub 로그인 앱 자격으로 부르면 한도가 시간당 5,000회로 넓어진다(앱 비밀은 이 요청에만 씀) */
export function githubAppAuth(id?: string, secret?: string): string | undefined {
  return id && secret ? `Basic ${btoa(`${id}:${secret}`)}` : undefined;
}
