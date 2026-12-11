// 바깥 숫자(PLAN.md 22장 4번): 저장소·패키지 읽기, 채우기, 카드가 바뀌면 숨기기, 페이지·API에 보이기
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { refreshOutside } from "../src/db/outside";
import { githubRepo, outsideOf, packageOf } from "../src/lib/outside";
import { startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
const U = Date.now().toString(36);

async function addTool(key: string, o: { repo?: string | null; install?: string | null; url?: string; checked?: string | null }) {
  const id = `tool_out${U}${key}`;
  await ctx.env.DB.prepare(
    `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, install, repo_url, status, publish_method, source,
       outside_checked_at, created_at, updated_at, published_at)
     VALUES (?, ?, ?, 'Outside test tool for checking outside numbers.', 'Shows outside numbers for the outside test.', 'People who run the test suite.',
       'script', ?, ?, 'free', ?, ?, 'published', 'key', 'agent', ?, datetime('now'), datetime('now'), datetime('now'))`,
  )
    .bind(id, `out-${U}-${key}`, `Outtest ${U} ${key}`, o.url ?? `https://out-${U}-${key}.example.com/`, `out-${U}-${key}.example.com`, o.install ?? null, o.repo ?? null, o.checked ?? null)
    .run();
  return id;
}
const row = (id: string) =>
  ctx.env.DB.prepare("SELECT gh_repo, gh_stars, gh_pushed_at, pkg_registry, pkg_name, pkg_weekly, outside_checked_at FROM tools WHERE id = ?").bind(id).first<Record<string, unknown>>();

let calls: string[] = [];
let githubDown = false;
const fetcher = async (url: string) => {
  calls.push(url);
  if (url.startsWith("https://api.github.com/repos/")) {
    if (githubDown) return new Response("rate limited", { status: 403 });
    if (url.includes("/gone")) return new Response("{}", { status: 404 });
    return Response.json({ stargazers_count: 128, pushed_at: "2026-12-07T10:00:00Z", full_name: url.split("/repos/")[1], private: false });
  }
  if (url.startsWith("https://api.npmjs.org/downloads/point/last-week/")) return Response.json({ downloads: 4321 });
  if (url.startsWith("https://pypistats.org/api/packages/")) return Response.json({ data: { last_week: 87 } });
  return new Response(null, { status: 500 });
};

beforeAll(async () => {
  ctx = await startApp();
  // 다른 시험이 남긴 도구가 먼저 뽑히지 않게: 이 시험 도구 말고는 방금 확인한 것으로
  await ctx.env.DB.prepare("UPDATE tools SET outside_checked_at = datetime('now') WHERE outside_checked_at IS NULL").run();
});
afterAll(async () => {
  await ctx.env.DB.prepare("DELETE FROM tools WHERE id LIKE ?").bind(`tool_out${U}%`).run();
  await ctx?.dispose();
});

describe("저장소·패키지 읽기", () => {
  it("GitHub 주소에서 owner/repo", () => {
    expect(githubRepo("https://github.com/acme/tool")).toBe("acme/tool");
    expect(githubRepo("https://github.com/acme/tool.git")).toBe("acme/tool");
    expect(githubRepo("https://github.com/acme/tool/tree/main/docs")).toBe("acme/tool");
    expect(githubRepo("https://github.com/acme")).toBeNull();
    expect(githubRepo("https://github.com/orgs/acme")).toBeNull();
    expect(githubRepo("https://gitlab.com/acme/tool")).toBeNull();
  });
  it("설치 줄에서 npm·PyPI 이름(버전 표시는 뗌)", () => {
    expect(packageOf("npx -y @acme/notes-mcp@1.2.0")).toEqual({ registry: "npm", name: "@acme/notes-mcp" });
    expect(packageOf("npm install -g idle-ping")).toEqual({ registry: "npm", name: "idle-ping" });
    expect(packageOf("uvx notes-mcp")).toEqual({ registry: "pypi", name: "notes-mcp" });
    expect(packageOf("pip install Notes_Tool")).toEqual({ registry: "pypi", name: "Notes_Tool" });
    expect(packageOf("Download the installer from the site.")).toBeNull();
    expect(packageOf("npx --package=x y")).toBeNull();
  });
  it("카드의 저장소가 바뀌면 저장해 둔 숫자를 숨긴다", () => {
    const base = { url: "https://x.example.com/", install: null, gh_repo: "acme/tool", gh_stars: 5, gh_pushed_at: null, outside_checked_at: null };
    expect(outsideOf({ ...base, repo_url: "https://github.com/acme/tool" })?.github?.stars).toBe(5);
    expect(outsideOf({ ...base, repo_url: "https://github.com/acme/other" })).toBeNull();
  });
});

describe("바깥 숫자 채우기", () => {
  it("GitHub·npm·PyPI 숫자를 채우고, 물어볼 것이 없는 도구는 확인만 표시", async () => {
    const a = await addTool("gh", { repo: "https://github.com/acme/tool", install: "npx -y @acme/tool" });
    const b = await addTool("py", { install: "uvx acme-tool" });
    const c = await addTool("none", {});
    const r = await refreshOutside(ctx.env.DB, { fetcher });
    expect(r.checked).toBe(2);
    expect(await row(a)).toMatchObject({ gh_repo: "acme/tool", gh_stars: 128, gh_pushed_at: "2026-12-07T10:00:00Z", pkg_registry: "npm", pkg_name: "@acme/tool", pkg_weekly: 4321 });
    expect(await row(b)).toMatchObject({ gh_repo: null, pkg_registry: "pypi", pkg_name: "acme-tool", pkg_weekly: 87 });
    expect((await row(c))?.outside_checked_at).not.toBeNull();

    // 일주일 안에는 다시 묻지 않는다
    calls = [];
    await refreshOutside(ctx.env.DB, { fetcher });
    expect(calls).toHaveLength(0);
  });

  it("바깥 서버가 막히면 고치지 않고 다음에 다시, 저장소가 없어지면 숫자를 비운다", async () => {
    const d = await addTool("down", { repo: "https://github.com/acme/down" });
    githubDown = true;
    const r1 = await refreshOutside(ctx.env.DB, { fetcher });
    expect(r1.failed).toBe(1);
    expect((await row(d))?.outside_checked_at).toBeNull();
    githubDown = false;

    const g = await addTool("gone", { repo: "https://github.com/acme/gone" });
    await refreshOutside(ctx.env.DB, { fetcher });
    expect(await row(g)).toMatchObject({ gh_repo: null, gh_stars: null });
    expect((await row(g))?.outside_checked_at).not.toBeNull();
  });

  it("한 번에 묻는 도구 수를 지킨다", async () => {
    for (const k of ["m1", "m2", "m3"]) await addTool(k, { install: `npm i out-${k}` });
    calls = [];
    const r = await refreshOutside(ctx.env.DB, { fetcher, perRun: 2 });
    expect(r.checked).toBe(2);
    expect(calls).toHaveLength(2);
  });
});

describe("페이지·API", () => {
  it("공개 페이지 「살아 있음 신호」와 API 카드에 숫자와 출처 링크", async () => {
    const slug = `out-${U}-gh`;
    const page = await (await ctx.fetchApp(`/ko/tools/${slug}`)).text();
    expect(page).toContain("GitHub 최근 커밋");
    expect(page).toContain("별 128");
    expect(page).toContain("https://github.com/acme/tool");
    expect(page).toContain("npm 주간 내려받기 4,321");
    expect(page).toContain("https://www.npmjs.com/package/@acme/tool");
    const en = await (await ctx.fetchApp(`/tools/${slug}`)).text();
    expect(en).toContain("128 stars");

    const api = (await (await ctx.fetchApp(`/api/v1/tools/${slug}`)).json()) as { tool: { outside: { github: { stars: number }; package: { weekly_downloads: number } } } };
    expect(api.tool.outside.github.stars).toBe(128);
    expect(api.tool.outside.package.weekly_downloads).toBe(4321);
  });
});
