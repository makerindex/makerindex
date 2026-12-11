// 바깥 숫자(PLAN.md 22장 4번): 카드에서 GitHub 저장소와 패키지 이름을 읽어 낸다. DB·네트워크 없음.

/** github.com/owner/repo 주소에서 "owner/repo" */
export function githubRepo(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(/^https:\/\/(?:www\.)?github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\/([A-Za-z0-9._-]{1,100}?)(?:\.git)?(?:[/?#].*)?$/);
  if (!m) return null;
  const [, owner, repo] = m;
  if (["orgs", "topics", "features", "marketplace", "sponsors", "apps", "settings"].includes(owner!.toLowerCase())) return null;
  return `${owner}/${repo}`;
}

export interface PackageRef {
  registry: "npm" | "pypi";
  name: string;
}

const NPM_NAME = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;
const PYPI_NAME = /^[A-Za-z0-9](?:[A-Za-z0-9._-]{0,98}[A-Za-z0-9])?$/;

/** 설치 줄(npx·npm i·uvx·pip install 등)에서 패키지 이름. 버전 표시(@1.2, ==1.2)는 뗀다 */
export function packageOf(install: string | null | undefined): PackageRef | null {
  if (!install) return null;
  const npm = install.match(/\b(?:npx(?:\s+(?:-y|--yes))?|npm\s+(?:i|install|add)(?:\s+(?:-g|--global))?|pnpm\s+(?:add|dlx)(?:\s+-g)?|bunx)\s+(@?[^\s@]+(?:\/[^\s@]+)?)/);
  if (npm) {
    const name = npm[1]!.toLowerCase();
    if (NPM_NAME.test(name) && !name.startsWith("-")) return { registry: "npm", name };
  }
  const py = install.match(/\b(?:uvx|pipx\s+(?:install|run)|pip3?\s+install|uv\s+(?:tool\s+install|pip\s+install|add))\s+([A-Za-z0-9][A-Za-z0-9._-]*)/);
  if (py) {
    const name = py[1]!;
    if (PYPI_NAME.test(name)) return { registry: "pypi", name };
  }
  return null;
}

export interface Outside {
  github: { repo: string; url: string; stars: number; last_push: string | null } | null;
  package: { registry: "npm" | "pypi"; name: string; url: string; weekly_downloads: number } | null;
  checked_at: string | null;
}

export interface OutsideRow {
  repo_url: string | null;
  url: string;
  install: string | null;
  gh_repo?: string | null;
  gh_stars?: number | null;
  gh_pushed_at?: string | null;
  pkg_registry?: "npm" | "pypi" | null;
  pkg_name?: string | null;
  pkg_weekly?: number | null;
  outside_checked_at?: string | null;
}

export const packageUrl = (p: PackageRef) => (p.registry === "npm" ? `https://www.npmjs.com/package/${p.name}` : `https://pypi.org/project/${p.name}/`);

/**
 * 저장해 둔 숫자를 지금 카드와 맞춰 본다. 카드의 저장소·설치 줄이 바뀌었으면 그 숫자는 숨긴다(다음 확인 때 새로 채움).
 * 보여 줄 숫자가 하나도 없으면 null.
 */
export function outsideOf(r: OutsideRow): Outside | null {
  const repo = githubRepo(r.repo_url) ?? githubRepo(r.url);
  const pkg = packageOf(r.install);
  const github =
    repo && r.gh_repo && r.gh_repo.toLowerCase() === repo.toLowerCase() && typeof r.gh_stars === "number"
      ? { repo: r.gh_repo, url: `https://github.com/${r.gh_repo}`, stars: r.gh_stars, last_push: r.gh_pushed_at ?? null }
      : null;
  const pack =
    pkg && r.pkg_registry === pkg.registry && r.pkg_name === pkg.name && typeof r.pkg_weekly === "number"
      ? { registry: pkg.registry, name: pkg.name, url: packageUrl(pkg), weekly_downloads: r.pkg_weekly }
      : null;
  if (!github && !pack) return null;
  return { github, package: pack, checked_at: r.outside_checked_at ?? null };
}
