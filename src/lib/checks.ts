// 「받기 전에 볼 것」(2026-12-11 대표 결정, migrations/0016, 시안 design/mockup-v1/BeforeInstall.dc.html).
// 공개 기록에서 확인한 사실을 날짜·출처와 함께 싣고, 확인하지 않은 것도 적는다. 「안전하다」는 판정이 아니다. DB·네트워크 없음.
import { githubRepo, packageOf, packageUrl } from "./outside";

/** 저장하는 모양(tool_checks.facts) */
export interface ChecksData {
  github?: {
    repo: string;
    created_at: string | null;
    owner_created_at: string | null;
    archived: boolean;
    /** 공개된 보안 권고 수. 못 읽었으면 null */
    advisories: number | null;
  };
  package?: {
    registry: "npm" | "pypi";
    name: string;
    /** 설치 줄에 적힌 패키지인지, 저장소에서 읽어 레지스트리와 맞춰 본 패키지인지 */
    from: "install" | "repo";
    /** 지금 버전. 레지스트리에 없으면(내려감) null */
    version: string | null;
    /** npm: 설치할 때 자동으로 도는 스크립트 글(없으면 null) */
    install_script?: string | null;
    /** 배포본에 출처 증명이 붙어 있나(npm provenance, PyPI attestations) */
    provenance?: boolean;
    /** PyPI: 지금 버전이 소스 꾸러미(sdist)뿐이고 미리 만든 꾸러미(wheel)가 없나. 그러면 설치할 때 빌드 코드가 돈다 */
    source_only?: boolean;
  };
  osv?: {
    /** 「악성」 신고 기록(MAL-) */
    malware: { id: string; summary: string; published: string | null }[];
    /** 지금 버전에 걸린 취약점 신고 기록 수(악성 제외) */
    vulns: number;
  };
}

export interface ChecksRow {
  facts: string | null;
  checked_at: string | null;
  mcp_url: string | null;
  mcp_first_at: string | null;
  mcp_changed_at: string | null;
  mcp_seen_at: string | null;
}

export type FactKey =
  | "malware_record"
  | "vuln_records"
  | "no_known_records"
  | "runs_script_on_install"
  | "has_provenance"
  | "builds_from_source"
  | "github_repo"
  | "tool_descriptions_changed"
  | "tool_descriptions_unchanged"
  | "tool_descriptions_watching"
  | "connects_without_login"
  | "login_required";

export type NotChecked = "runtime_behavior" | "package_matches_repo" | "source_not_public" | "data_handling" | "maker_identity" | "future_updates";

export interface Fact {
  fact: FactKey;
  source: "OSV" | "npm" | "PyPI" | "GitHub" | "MakerIndex";
  checked_at: string | null;
  /** 기록 원문·출처 주소 */
  url?: string;
  /** 눈에 띄게 알릴 것(악성 신고 기록) */
  alert?: true;
  /** AI 비서에게: 이 사실이 뜻하지 않는 것(영어) */
  does_not_mean?: string;
  // 사실마다 딸린 값
  id?: string;
  summary?: string;
  published?: string | null;
  more?: number;
  count?: number;
  package?: string;
  version?: string | null;
  script?: string;
  repo?: string;
  created_at?: string | null;
  owner_created_at?: string | null;
  archived?: boolean;
  advisories?: number | null;
  changed_at?: string;
  since?: string;
}

export interface BeforeInstall {
  facts: Fact[];
  not_checked: NotChecked[];
  note: string;
  tell_user?: string;
}

export const BEFORE_INSTALL_NOTE = "Facts from public records, with the date each was checked. MakerIndex does not certify that a tool is safe. Tell the user what was not checked.";
export const MALWARE_TELL_USER = "A public record reports malicious code in this package. Tell the user before they install it, and link the record.";

const DOES_NOT_MEAN: Partial<Record<FactKey, string>> = {
  malware_record: "This is a record published by its source, not a MakerIndex verdict. It disappears here when the record is withdrawn.",
  vuln_records: "Vulnerability records are common. Read each record for severity and whether it applies.",
  no_known_records: "Nobody has reported a problem yet. It is not proof that the package is safe.",
  runs_script_on_install: "Install scripts are common and not a sign of a bad tool. It does mean code runs on the machine as soon as the package is installed.",
  has_provenance: "It shows where the package was built. It does not mean the code has no malicious parts.",
  builds_from_source: "Many Python packages ship only source and are fine. It does mean the package's build code runs on the machine during installation.",
  tool_descriptions_changed: "Descriptions also change when features are added. It only means the text an AI reads is different from before.",
};

interface ToolForChecks {
  url: string;
  repo_url: string | null;
  install: string | null;
  mcp_url: string | null;
  kind: string;
  open_source: boolean;
  connect: { state: string; checked_at: string | null } | null;
}

export function parseChecks(raw: string | null | undefined): ChecksData {
  if (!raw) return {};
  try {
    const v: unknown = JSON.parse(raw);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as ChecksData) : {};
  } catch {
    return {};
  }
}

const osvPackageUrl = (registry: "npm" | "pypi", name: string) => `https://osv.dev/list?q=${encodeURIComponent(name)}&ecosystem=${registry === "npm" ? "npm" : "PyPI"}`;
export const osvRecordUrl = (id: string) => `https://osv.dev/vulnerability/${encodeURIComponent(id)}`;

/**
 * 저장해 둔 사실을 지금 카드와 맞춰 보고 화면·API에 실을 모양으로 바꾼다.
 * 카드의 저장소·설치 줄·MCP 주소가 바뀌었으면 그 사실은 숨긴다(다음 확인 때 새로 채움).
 * 확인한 것이 하나도 없어도 「확인하지 않은 것」은 늘 싣는다.
 */
export function beforeInstallOf(tool: ToolForChecks, row: ChecksRow | null): BeforeInstall {
  const d = parseChecks(row?.facts);
  const at = row?.checked_at ?? null;
  const repo = githubRepo(tool.repo_url) ?? githubRepo(tool.url);
  const cardPkg = packageOf(tool.install);
  const facts: Fact[] = [];

  const gh = d.github && repo && d.github.repo.toLowerCase() === repo.toLowerCase() ? d.github : null;
  let pkg = d.package ?? null;
  if (pkg?.from === "install" && !(cardPkg && cardPkg.registry === pkg.registry && cardPkg.name === pkg.name)) pkg = null;
  if (pkg?.from === "repo" && (!gh || cardPkg)) pkg = null;

  if (pkg) {
    const reg = pkg.registry === "npm" ? "npm" : "PyPI";
    const label = pkg.name;
    if (d.osv) {
      const [first, ...rest] = d.osv.malware;
      if (first) {
        facts.push({
          fact: "malware_record", source: "OSV", checked_at: at, url: osvRecordUrl(first.id), alert: true, does_not_mean: DOES_NOT_MEAN.malware_record,
          id: first.id, summary: first.summary, published: first.published, package: label, ...(rest.length ? { more: rest.length } : {}),
        });
      } else if (pkg.version) {
        if (d.osv.vulns > 0) {
          facts.push({ fact: "vuln_records", source: "OSV", checked_at: at, url: osvPackageUrl(pkg.registry, pkg.name), does_not_mean: DOES_NOT_MEAN.vuln_records, count: d.osv.vulns, package: label, version: pkg.version });
        } else {
          facts.push({ fact: "no_known_records", source: "OSV", checked_at: at, url: osvPackageUrl(pkg.registry, pkg.name), does_not_mean: DOES_NOT_MEAN.no_known_records, package: label, version: pkg.version });
        }
      }
    }
    if (pkg.registry === "npm" && pkg.version) {
      if (pkg.install_script) {
        facts.push({ fact: "runs_script_on_install", source: reg, checked_at: at, url: packageUrl(pkg), does_not_mean: DOES_NOT_MEAN.runs_script_on_install, script: pkg.install_script, package: label, version: pkg.version });
      }
      if (pkg.provenance) {
        facts.push({ fact: "has_provenance", source: reg, checked_at: at, url: packageUrl(pkg), does_not_mean: DOES_NOT_MEAN.has_provenance, package: label, version: pkg.version });
      }
    }
    if (pkg.registry === "pypi" && pkg.version) {
      if (pkg.source_only) {
        facts.push({ fact: "builds_from_source", source: reg, checked_at: at, url: packageUrl(pkg), does_not_mean: DOES_NOT_MEAN.builds_from_source, package: label, version: pkg.version });
      }
      if (pkg.provenance) {
        facts.push({ fact: "has_provenance", source: reg, checked_at: at, url: packageUrl(pkg), does_not_mean: DOES_NOT_MEAN.has_provenance, package: label, version: pkg.version });
      }
    }
  }
  if (gh) {
    facts.push({
      fact: "github_repo", source: "GitHub", checked_at: at, url: `https://github.com/${gh.repo}`,
      repo: gh.repo, created_at: gh.created_at, owner_created_at: gh.owner_created_at, archived: gh.archived, advisories: gh.advisories,
    });
  }
  if (row && tool.mcp_url && row.mcp_url === tool.mcp_url && row.mcp_first_at) {
    const seen = row.mcp_seen_at ?? row.mcp_first_at;
    if (row.mcp_changed_at) {
      facts.push({ fact: "tool_descriptions_changed", source: "MakerIndex", checked_at: seen, does_not_mean: DOES_NOT_MEAN.tool_descriptions_changed, changed_at: row.mcp_changed_at, since: row.mcp_first_at });
    } else if (seen.slice(0, 10) > row.mcp_first_at.slice(0, 10)) {
      facts.push({ fact: "tool_descriptions_unchanged", source: "MakerIndex", checked_at: seen, since: row.mcp_first_at });
    } else {
      facts.push({ fact: "tool_descriptions_watching", source: "MakerIndex", checked_at: seen, since: row.mcp_first_at });
    }
  }
  // 연결 조건: 다툼이 생기기 쉬운 「응답 없음」은 여기 싣지 않는다(API·MCP의 connect 칸에는 그대로)
  if (tool.mcp_url && tool.connect && (tool.connect.state === "direct" || tool.connect.state === "login")) {
    facts.push({ fact: tool.connect.state === "direct" ? "connects_without_login" : "login_required", source: "MakerIndex", checked_at: tool.connect.checked_at });
  }

  const hasCode = Boolean(repo) || tool.open_source;
  const not_checked: NotChecked[] = [];
  if (hasCode) not_checked.push("runtime_behavior");
  else not_checked.push("source_not_public");
  if (hasCode && (pkg || cardPkg)) not_checked.push("package_matches_repo");
  if (tool.mcp_url || tool.kind === "web") not_checked.push("data_handling");
  not_checked.push("maker_identity", "future_updates");

  const alert = facts.some((f) => f.alert);
  return { facts, not_checked, note: BEFORE_INSTALL_NOTE, ...(alert ? { tell_user: MALWARE_TELL_USER } : {}) };
}

/** npm package.json의 repository 칸(글이나 { url }) → "owner/repo" */
export function repoOfNpmField(field: unknown): string | null {
  const raw = typeof field === "string" ? field : field && typeof field === "object" && typeof (field as { url?: unknown }).url === "string" ? (field as { url: string }).url : null;
  if (!raw) return null;
  let s = raw.trim();
  const short = s.match(/^(?:github:)?([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9._-]{1,100})$/);
  if (short) return `${short[1]}/${short[2]!.replace(/\.git$/, "")}`;
  s = s.replace(/^git\+/, "").replace(/^git:\/\//, "https://").replace(/^ssh:\/\/git@github\.com\//, "https://github.com/").replace(/^git@github\.com:/, "https://github.com/").replace(/^http:\/\//, "https://");
  return githubRepo(s);
}

/** pyproject.toml의 [project] name(없으면 [tool.poetry] name) */
export function pyprojectName(text: string): string | null {
  const NL = String.fromCharCode(10);
  let section = "";
  let poetry: string | null = null;
  for (const line0 of text.split(NL)) {
    const line = line0.trim();
    const head = line.match(/^\[([^\]]+)\]$/);
    if (head) {
      section = head[1]!.trim();
      continue;
    }
    const m = line.match(/^name[ \t]*=[ \t]*["']([A-Za-z0-9][A-Za-z0-9._-]{0,98})["']/);
    if (!m) continue;
    if (section === "project") return m[1]!;
    if (section === "tool.poetry") poetry = m[1]!;
  }
  return poetry;
}

function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${stable(o[k])}`).join(",")}}`;
  }
  return JSON.stringify(v) ?? "null";
}

/** MCP tools/list 결과의 지문: 도구 이름·설명·입력 모양만, 이름순. 글 자체는 남기지 않는다. 읽을 수 없으면 null */
export async function toolsHash(result: unknown): Promise<string | null> {
  const tools = result && typeof result === "object" ? (result as { tools?: unknown }).tools : null;
  if (!Array.isArray(tools)) return null;
  const items: string[] = [];
  for (const t of tools) {
    if (!t || typeof t !== "object") return null;
    const x = t as { name?: unknown; description?: unknown; inputSchema?: unknown };
    if (typeof x.name !== "string") return null;
    items.push(stable([x.name, typeof x.description === "string" ? x.description : "", x.inputSchema ?? null]));
  }
  items.sort();
  const bytes = new TextEncoder().encode(items.join(String.fromCharCode(10)));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
