// 「받기 전에 볼 것」 사실 모으기(2026-12-11 대표 결정, migrations/0016, 규칙은 src/lib/checks.ts).
// 한 시간에 한 번(예약 작업) 오래된 것부터 몇 개씩, 도구마다 약 1주에 한 번. 공개 기록만 읽는다(키 없음. GitHub는 로그인 앱 자격으로 한도만 넓힘).
// - GitHub: 저장소·계정을 만든 날, 보관 여부, 공개된 보안 권고 수
// - 패키지: 설치 줄에 적힌 것. 없으면 저장소의 package.json·pyproject.toml에서 이름을 읽고, 레지스트리가 같은 저장소를 가리킬 때만 쓴다
//   (이름만 같은 남의 패키지 기록을 붙이지 않게)
// - npm: 지금 버전의 설치 스크립트·출처 증명. PyPI(12/12 대표 결정): 지금 버전이 소스 꾸러미뿐인지(받으면 빌드 코드가 돎)·파일 증명(attestations)
// - OSV: 지금 버전에 걸린 악성·취약점 신고 기록
// 「악성」 신고 기록이 있으면 경고 표시(malware_record)를 붙이고 관리자 신고 대기함에 올린다. 관리자가 정한 표시는 덮어쓰지 않는다.
// 바깥에서 받은 글은 실행하지 않고, 짧게 잘라 사실로만 싣는다. 점수·순서에는 쓰지 않는다.
import { RECORD_TOPIC, cautionTopics } from "../lib/cautions";
import { type ChecksData, type ChecksRow, repoOfNpmField, pyprojectName } from "../lib/checks";
import { newId } from "../lib/ids";
import { githubRepo, packageOf, type PackageRef } from "../lib/outside";
import { addHours, nowIso } from "../lib/time";
import type { Fetcher } from "./links";

export const CHECKS_EVERY_DAYS = 7;
/** 악성 신고 기록이 붙은 카드는 매일 다시 본다. 위쪽에서 잘못 올린 기록을 내리면(2026-05 OSV 157건) 하루 안에 따라 내리려고 */
export const FLAGGED_EVERY_DAYS = 1;
/** 한 번에 확인하는 도구 수(도구 하나에 요청 최대 9번 — Worker 한 번의 요청 수 한도 50 안에서) */
export const CHECKS_PER_RUN = 5;
export const OSV_REPORT_PREFIX = "[자동 점검] OSV 악성 신고 기록:";
const UA = "MakerIndex (+https://makerindex.dev)";
const NPM_NAME = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;
const PYPI_NAME = /^[A-Za-z0-9](?:[A-Za-z0-9._-]{0,98}[A-Za-z0-9])?$/;

type Res = { status: number; body: unknown };

async function get(fetcher: Fetcher, url: string, headers: Record<string, string> = {}, text = false): Promise<Res> {
  const res = await fetcher(url, { headers: { "User-Agent": UA, Accept: "application/json", ...headers }, signal: AbortSignal.timeout(8_000) });
  let body: unknown = null;
  if (res.ok) body = text ? await res.text().catch(() => null) : await res.json().catch(() => null);
  else await res.body?.cancel().catch(() => {});
  return { status: res.status, body };
}

const str = (v: unknown) => (typeof v === "string" ? v : null);
const clip = (s: string, n: number) => {
  const one = s.split(String.fromCharCode(10)).join(" ").split(String.fromCharCode(13)).join(" ").trim();
  return one.length > n ? `${one.slice(0, n - 1)}…` : one;
};

/** GitHub 사실. 저장소가 없으면 null, 한도·고장이면 "fail" */
async function githubFacts(fetcher: Fetcher, repo: string, auth: string | undefined): Promise<NonNullable<ChecksData["github"]> | null | "fail"> {
  const h = { Accept: "application/vnd.github+json", ...(auth ? { Authorization: auth } : {}) };
  const r = await get(fetcher, `https://api.github.com/repos/${repo}`, h);
  if (r.status === 404 || r.status === 451) return null;
  const b = r.body as { full_name?: unknown; created_at?: unknown; archived?: unknown; private?: unknown; owner?: { login?: unknown } } | null;
  if (r.status !== 200 || !b || b.private === true) return "fail";
  const owner = str(b.owner?.login);
  const [u, adv] = await Promise.all([
    owner ? get(fetcher, `https://api.github.com/users/${encodeURIComponent(owner)}`, h).catch(() => null) : null,
    get(fetcher, `https://api.github.com/repos/${repo}/security-advisories?per_page=100`, h).catch(() => null),
  ]);
  return {
    // 카드에 적힌 이름 그대로(저장소가 옮겨져 이름이 달라져도 카드와 맞춰 볼 수 있게)
    repo,
    created_at: str(b.created_at),
    owner_created_at: u?.status === 200 ? str((u.body as { created_at?: unknown } | null)?.created_at) : null,
    archived: b.archived === true,
    advisories: adv?.status === 200 && Array.isArray(adv.body) ? adv.body.filter((x) => (x as { state?: unknown } | null)?.state === "published").length : null,
  };
}

type Pkg = NonNullable<ChecksData["package"]>;

/** npm 지금 버전. 없으면(내려감) version null. 고장이면 "fail" */
async function npmLatest(fetcher: Fetcher, name: string): Promise<{ version: string | null; install_script: string | null; provenance: boolean; repo: string | null } | "fail"> {
  const r = await get(fetcher, `https://registry.npmjs.org/${name.startsWith("@") ? name.replace("/", "%2F") : name}/latest`);
  if (r.status === 404) return { version: null, install_script: null, provenance: false, repo: null };
  const b = r.body as { version?: unknown; scripts?: Record<string, unknown>; dist?: { attestations?: { provenance?: unknown } }; repository?: unknown } | null;
  if (r.status !== 200 || !b || typeof b.version !== "string") return "fail";
  const scripts = b.scripts && typeof b.scripts === "object" ? b.scripts : {};
  const hook = (["preinstall", "install", "postinstall"] as const).find((k) => typeof scripts[k] === "string" && (scripts[k] as string).trim());
  return {
    version: b.version,
    install_script: hook ? clip(`${hook}: ${scripts[hook] as string}`, 120) : null,
    provenance: Boolean(b.dist?.attestations?.provenance),
    repo: repoOfNpmField(b.repository),
  };
}

type PypiLatest = { version: string | null; repos: string[]; source_only: boolean; provenance: boolean };

/** PyPI 지금 버전. 파일 목록(urls)으로 「소스 꾸러미뿐」을, simple API의 파일별 provenance로 증명을 본다(PEP 740) */
async function pypiLatest(fetcher: Fetcher, name: string): Promise<PypiLatest | "fail"> {
  const r = await get(fetcher, `https://pypi.org/pypi/${encodeURIComponent(name)}/json`);
  if (r.status === 404) return { version: null, repos: [], source_only: false, provenance: false };
  const b = r.body as { info?: { version?: unknown; home_page?: unknown; project_urls?: unknown }; urls?: unknown } | null;
  const info = b?.info;
  if (r.status !== 200 || !info || typeof info.version !== "string") return "fail";
  const urls = [info.home_page, ...(info.project_urls && typeof info.project_urls === "object" ? Object.values(info.project_urls as Record<string, unknown>) : [])];
  const files = (Array.isArray(b?.urls) ? b.urls : []) as { packagetype?: unknown; filename?: unknown }[];
  const types = files.map((f) => str(f?.packagetype));
  const source_only = types.includes("sdist") && !types.includes("bdist_wheel");
  // 증명은 파일마다 붙는다. 지금 버전 파일 중 하나라도 붙어 있으면 「있음」. 못 읽으면 없는 것으로(사실을 지어내지 않게)
  let provenance = false;
  const names = new Set(files.map((f) => str(f?.filename)).filter((x): x is string => x !== null));
  if (names.size) {
    const simple = await get(fetcher, `https://pypi.org/simple/${encodeURIComponent(name.toLowerCase().replace(/[-_.]+/g, "-"))}/`, { Accept: "application/vnd.pypi.simple.v1+json" }).catch(() => null);
    const sfiles = simple?.status === 200 ? (simple.body as { files?: unknown } | null)?.files : null;
    if (Array.isArray(sfiles)) provenance = sfiles.some((f) => { const x = f as { filename?: unknown; provenance?: unknown } | null; return names.has(str(x?.filename) ?? "") && typeof x?.provenance === "string"; });
  }
  return { version: info.version, repos: urls.map((u) => githubRepo(str(u))).filter((x): x is string => x !== null), source_only, provenance };
}

/** 저장소에서 패키지 이름을 읽고, 레지스트리가 같은 저장소를 가리킬 때만 돌려준다 */
async function packageFromRepo(fetcher: Fetcher, repo: string): Promise<Pkg | null | "fail"> {
  const same = (x: string | null) => x !== null && x.toLowerCase() === repo.toLowerCase();
  const pj = await get(fetcher, `https://raw.githubusercontent.com/${repo}/HEAD/package.json`);
  if (pj.status === 200) {
    const b = pj.body as { name?: unknown; private?: unknown } | null;
    const name = str(b?.name)?.toLowerCase();
    if (name && b?.private !== true && NPM_NAME.test(name)) {
      const latest = await npmLatest(fetcher, name);
      if (latest === "fail") return "fail";
      if (latest.version && same(latest.repo)) return { registry: "npm", name, from: "repo", version: latest.version, install_script: latest.install_script, provenance: latest.provenance };
    }
    // 맞는 npm 패키지가 아니면(문서용 package.json 등) 파이썬 쪽도 본다
  } else if (pj.status !== 404) return "fail";
  const py = await get(fetcher, `https://raw.githubusercontent.com/${repo}/HEAD/pyproject.toml`, { Accept: "text/plain" }, true);
  if (py.status === 404) return null;
  if (py.status !== 200 || typeof py.body !== "string") return "fail";
  const name = pyprojectName(py.body.slice(0, 200_000));
  if (!name || !PYPI_NAME.test(name)) return null;
  const latest = await pypiLatest(fetcher, name);
  if (latest === "fail") return "fail";
  return latest.version && latest.repos.some(same) ? { registry: "pypi", name, from: "repo", version: latest.version, source_only: latest.source_only, provenance: latest.provenance } : null;
}

async function packageFromInstall(fetcher: Fetcher, p: PackageRef): Promise<Pkg | "fail"> {
  if (p.registry === "npm") {
    const latest = await npmLatest(fetcher, p.name);
    if (latest === "fail") return "fail";
    return { registry: "npm", name: p.name, from: "install", version: latest.version, install_script: latest.install_script, provenance: latest.provenance };
  }
  const latest = await pypiLatest(fetcher, p.name);
  if (latest === "fail") return "fail";
  return { registry: "pypi", name: p.name, from: "install", version: latest.version, source_only: latest.source_only, provenance: latest.provenance };
}

/** OSV: 지금 버전에 걸린 기록. 버전을 모르면(레지스트리에서 내려감) 「악성」 기록만 본다 */
async function osv(fetcher: Fetcher, p: Pkg): Promise<NonNullable<ChecksData["osv"]> | "fail"> {
  const res = await fetcher("https://api.osv.dev/v1/query", {
    method: "POST",
    headers: { "User-Agent": UA, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ package: { name: p.name, ecosystem: p.registry === "npm" ? "npm" : "PyPI" }, ...(p.version ? { version: p.version } : {}) }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) {
    await res.body?.cancel().catch(() => {});
    return "fail";
  }
  const b = (await res.json().catch(() => null)) as { vulns?: unknown } | null;
  if (!b || typeof b !== "object") return "fail";
  const vulns = Array.isArray(b.vulns) ? (b.vulns as { id?: unknown; summary?: unknown; published?: unknown; withdrawn?: unknown }[]) : [];
  const live = vulns.filter((v) => v && typeof v.id === "string" && !v.withdrawn);
  const malware = live
    .filter((v) => (v.id as string).startsWith("MAL-"))
    .slice(0, 5)
    .map((v) => ({ id: v.id as string, summary: clip(str(v.summary) ?? "", 160), published: str(v.published) }));
  return { malware, vulns: p.version ? live.length - live.filter((v) => (v.id as string).startsWith("MAL-")).length : 0 };
}

export interface ChecksReport {
  checked: number;
  nothing: number;
  failed: number;
  malware: number;
}

interface DueRow {
  id: string;
  url: string;
  repo_url: string | null;
  install: string | null;
  cautions: string | null;
  caution_by: string | null;
  had: number | null;
}

export async function refreshChecks(
  db: D1Database,
  o: { fetcher?: Fetcher; githubAuth?: string; now?: Date; perRun?: number } = {},
): Promise<ChecksReport> {
  const fetcher = o.fetcher ?? fetch;
  const nowDate = o.now ?? new Date();
  const now = nowIso(nowDate);
  const due = nowIso(new Date(nowDate.getTime() - CHECKS_EVERY_DAYS * 864e5));
  // 실패한 것은 하루 뒤에 다시(그동안 앞서 확인한 사실은 그대로 둔다)
  const retryAt = nowIso(new Date(nowDate.getTime() - (CHECKS_EVERY_DAYS - 1) * 864e5));
  const dueFlagged = nowIso(new Date(nowDate.getTime() - FLAGGED_EVERY_DAYS * 864e5));
  const perRun = o.perRun ?? CHECKS_PER_RUN;
  const { results } = await db
    .prepare(
      `SELECT t.id, t.url, t.repo_url, t.install, t.cautions, t.caution_by, c.malware AS had FROM tools t
       LEFT JOIN tool_checks c ON c.tool_id = t.id
       WHERE t.status = 'published' AND (c.checked_at IS NULL OR c.checked_at < ? OR (c.malware = 1 AND c.checked_at < ?))
       ORDER BY COALESCE(c.malware, 0) DESC, c.checked_at IS NOT NULL, c.checked_at LIMIT ?`,
    )
    .bind(due, dueFlagged, perRun * 4)
    .all<DueRow>();

  const report: ChecksReport = { checked: 0, nothing: 0, failed: 0, malware: 0 };
  const save = (id: string, facts: ChecksData, malware: boolean) =>
    db
      .prepare(
        `INSERT INTO tool_checks (tool_id, facts, malware, checked_at) VALUES (?, ?, ?, ?)
         ON CONFLICT (tool_id) DO UPDATE SET facts = excluded.facts, malware = excluded.malware, checked_at = excluded.checked_at`,
      )
      .bind(id, JSON.stringify(facts), malware ? 1 : 0, now)
      .run();
  const later = (id: string) =>
    db
      .prepare(`INSERT INTO tool_checks (tool_id, checked_at) VALUES (?, ?) ON CONFLICT (tool_id) DO UPDATE SET checked_at = excluded.checked_at`)
      .bind(id, retryAt)
      .run();

  let asked = 0;
  for (const t of results) {
    const repo = githubRepo(t.repo_url) ?? githubRepo(t.url);
    const cardPkg = packageOf(t.install);
    if (!repo && !cardPkg) {
      report.nothing++;
      await save(t.id, {}, false);
      await setRecordTopic(db, t, false, now, null);
      continue;
    }
    if (asked >= perRun) break;
    asked++;
    try {
      const facts: ChecksData = {};
      const gh = repo ? await githubFacts(fetcher, repo, o.githubAuth) : null;
      if (gh === "fail") throw new Error("github");
      if (gh) facts.github = gh;
      const pkg = cardPkg ? await packageFromInstall(fetcher, cardPkg) : gh && repo ? await packageFromRepo(fetcher, repo) : null;
      if (pkg === "fail") throw new Error("package");
      if (pkg) {
        facts.package = pkg;
        const records = await osv(fetcher, pkg);
        if (records === "fail") throw new Error("osv");
        facts.osv = records;
      }
      const malware = Boolean(facts.osv?.malware.length);
      await save(t.id, facts, malware);
      await setRecordTopic(db, t, malware, now, malware ? facts.osv!.malware[0]!.id : null);
      report.checked++;
      if (malware) report.malware++;
    } catch {
      report.failed++;
      await later(t.id);
    }
  }
  return report;
}

/** 경고 표시(malware_record)를 붙이거나 뗀다. 관리자가 정한 표시는 건드리지 않는다. 새로 붙을 때 관리자 신고 대기함에 올린다 */
async function setRecordTopic(db: D1Database, t: DueRow, malware: boolean, now: string, id: string | null): Promise<void> {
  if (t.caution_by === "admin") return;
  const topics = cautionTopics(t.cautions);
  const has = topics.includes(RECORD_TOPIC);
  if (malware === has) return;
  const next = malware ? [RECORD_TOPIC, ...topics] : topics.filter((x) => x !== RECORD_TOPIC);
  // 아직 AI가 검사하지 않은 카드(cautions NULL)는 뗄 것이 없으면 그대로 둔다
  await db.prepare("UPDATE tools SET cautions = ? WHERE id = ? AND (caution_by IS NULL OR caution_by = 'ai')").bind(JSON.stringify(next), t.id).run();
  if (!malware) return;
  const open = await db.prepare("SELECT 1 AS x FROM reports WHERE tool_id = ? AND status = 'open' AND note LIKE ? LIMIT 1").bind(t.id, `${OSV_REPORT_PREFIX}%`).first();
  if (open) return;
  await db
    .prepare("INSERT INTO reports (id, tool_id, kind, reporter_email, note, status, created_at, due_at, auto_hidden) VALUES (?, ?, 'other', NULL, ?, 'open', ?, ?, 0)")
    .bind(newId("rep"), t.id, `${OSV_REPORT_PREFIX} ${id ?? ""}`.trim(), now, addHours(now, 24))
    .run();
}

/** 도구 페이지·API용: 저장된 사실 한 줄. 표가 아직 없으면(운영 DB 바꿈 전) null */
export async function getChecks(db: D1Database, slug: string): Promise<ChecksRow | null> {
  try {
    return await db
      .prepare(
        `SELECT c.facts, c.checked_at, c.mcp_url, c.mcp_first_at, c.mcp_changed_at, c.mcp_seen_at
         FROM tool_checks c JOIN tools t ON t.id = c.tool_id WHERE t.slug = ?`,
      )
      .bind(slug)
      .first<ChecksRow>();
  } catch {
    return null;
  }
}

/** MCP 연결 확인 때 받은 도구 목록의 지문을 남긴다. 같은 주소에서 지문이 달라지면 바뀐 날을 적는다. 표가 없으면 조용히 넘어간다 */
export async function recordMcpTools(db: D1Database, toolId: string, url: string, hash: string, at: string): Promise<void> {
  try {
    await db
      .prepare(
        `INSERT INTO tool_checks (tool_id, mcp_url, mcp_hash, mcp_first_at, mcp_seen_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (tool_id) DO UPDATE SET
           mcp_changed_at = CASE
             WHEN tool_checks.mcp_url IS NOT excluded.mcp_url THEN NULL
             WHEN tool_checks.mcp_hash IS NOT NULL AND tool_checks.mcp_hash IS NOT excluded.mcp_hash THEN excluded.mcp_seen_at
             ELSE tool_checks.mcp_changed_at END,
           mcp_first_at = CASE
             WHEN tool_checks.mcp_url IS excluded.mcp_url AND tool_checks.mcp_first_at IS NOT NULL THEN tool_checks.mcp_first_at
             ELSE excluded.mcp_seen_at END,
           mcp_hash = excluded.mcp_hash, mcp_url = excluded.mcp_url, mcp_seen_at = excluded.mcp_seen_at`,
      )
      .bind(toolId, url, hash, at, at)
      .run();
    // 카드가 생기기 전에 같은 주소를 지켜본 기록이 있으면(migrations/0017), 처음 기록할 때 그 날짜를 이어 붙인다
    const w = await db
      .prepare("SELECT first_at, changed_at, hash FROM mcp_watch WHERE url = ? AND first_at IS NOT NULL")
      .bind(url)
      .first<{ first_at: string; changed_at: string | null; hash: string | null }>()
      .catch(() => null); // 표가 아직 없으면(운영 DB 바꿈 전) 건너뛴다
    if (w && w.first_at < at) {
      const changed = w.hash && w.hash !== hash ? at : w.changed_at;
      await db
        .prepare("UPDATE tool_checks SET mcp_first_at = ?, mcp_changed_at = ? WHERE tool_id = ? AND mcp_url = ? AND mcp_first_at = ?")
        .bind(w.first_at, changed, toolId, url, at)
        .run();
    }
  } catch (err) {
    console.error("mcp tools hash", err);
  }
}
