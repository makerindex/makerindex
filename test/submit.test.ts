// 웹 등록(/submit) 시험: 가짜 GitHub로 확인 → 초안 → 공개, 그리고 멈추는 경우들
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createSession } from "../src/db/owners";
import { nowIso } from "../src/lib/time";
import { BASE, startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
let n = 0;
const uniq = () => `${Date.now().toString(36)}${(n++).toString(36)}`;
const realFetch = globalThis.fetch;

beforeAll(async () => {
  ctx = await startApp();
});
afterEach(() => vi.unstubAllGlobals());
// 같은 DB를 다른 시험과 나눠 쓰므로 여기서 만든 도구·주인은 지운다(첫 화면 숫자 시험 등)
afterAll(async () => {
  const db = ctx.env.DB;
  const mine = "SELECT id FROM tools WHERE owner_id LIKE 'own_sub%' OR id LIKE 'tool_sub%'";
  await db.batch([
    db.prepare(`DELETE FROM tool_revisions WHERE tool_id IN (${mine})`),
    db.prepare(`DELETE FROM verifications WHERE tool_id IN (${mine})`),
    db.prepare("DELETE FROM tools WHERE owner_id LIKE 'own_sub%' OR id LIKE 'tool_sub%'"),
    db.prepare("DELETE FROM activity_log WHERE owner_id LIKE 'own_sub%'"),
    db.prepare("DELETE FROM sessions WHERE owner_id LIKE 'own_sub%'"),
    db.prepare("DELETE FROM owners WHERE id LIKE 'own_sub%'"),
  ]);
  await ctx?.dispose();
});

async function owner(githubId: string | null) {
  const id = `own_sub${uniq()}`;
  await ctx.env.DB.prepare("INSERT INTO owners (id, display_name, github_id, github_login, status, is_admin, created_at) VALUES (?, ?, ?, 'sub-maker', 'active', 0, ?)")
    .bind(id, "Sub Maker", githubId, nowIso())
    .run();
  const { token } = await createSession(ctx.env.DB, id, "github");
  return { id, cookie: `mi_session=${token}` };
}

const get = (path: string, cookie = "") => ctx.fetchApp(path, { headers: cookie ? { cookie } : {}, redirect: "manual" });
const post = (path: string, form: Record<string, string>, cookie = "", origin = BASE) =>
  ctx.fetchApp(path, { method: "POST", redirect: "manual", headers: { origin, cookie, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(form).toString() });

interface FakeRepo {
  ownerId: string;
  type?: "User" | "Organization";
  fork?: boolean;
  archived?: boolean;
  license?: string | null;
  readme?: string;
  homepage?: string;
}

/** api.github.com만 가짜로 답한다. 누리집은 열리는 것으로 */
function fakeGithub(repos: Record<string, FakeRepo>) {
  const seen: string[] = [];
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    seen.push(url);
    const m = url.match(/^https:\/\/api\.github\.com\/repos\/([^/]+\/[^/]+?)(\/readme)?$/);
    if (m) {
      const r = repos[m[1]!];
      if (!r) return new Response("{}", { status: 404 });
      if (m[2]) return r.readme ? new Response(r.readme) : new Response("", { status: 404 });
      return Response.json({
        full_name: m[1],
        html_url: `https://github.com/${m[1]}`,
        description: "Keeps your notes in sync between devices without a server.",
        homepage: r.homepage ?? "",
        private: false,
        archived: !!r.archived,
        fork: !!r.fork,
        pushed_at: "2026-12-01T00:00:00Z",
        topics: ["notes"],
        language: "TypeScript",
        license: r.license === null ? null : { spdx_id: r.license ?? "MIT" },
        owner: { id: Number(r.ownerId), type: r.type ?? "User" },
      });
    }
    if (url.startsWith("https://sub-home-")) return new Response("ok");
    return realFetch(input, init);
  });
  return seen;
}

const README = "# Sync notes\n\nSync notes keeps markdown notes in sync between your laptop and phone using a folder you already have. It works offline and merges edits.";

describe("웹 등록 화면", () => {
  it("로그인 전에는 GitHub 로그인 안내, 로그인 뒤에는 주소 칸", async () => {
    const anon = await (await get("/ko/submit")).text();
    expect(anon).toContain("먼저 GitHub로 로그인해 주세요");
    expect(anon).toContain("/auth/github?next=%2Fko%2Fsubmit");
    const me = await owner(`9${Date.now() % 1e8}`);
    const en = await (await get("/submit", me.cookie)).text();
    expect(en).toContain("Publish a tool from its GitHub repository");
    expect(en).toContain('action="/submit/check"');
    expect(en).toContain("Logged in as GitHub @sub-maker");
  });

  it("내 저장소면 확인 통과 → 초안 → 공개하면 주인 확인됨으로 바로 올라간다", async () => {
    const gh = `7${Date.now() % 1e8}`;
    const me = await owner(gh);
    const u = uniq();
    const repo = `submaker${u}/sync-notes-${u}`;
    fakeGithub({ [repo]: { ownerId: gh, readme: README, homepage: `https://sub-home-${u}.example` } });

    expect((await post("/submit/check", { hl: "ko", repo: `https://github.com/${repo}` }, me.cookie, "https://evil.example")).status).toBe(403);
    const check = await post("/submit/check", { hl: "ko", repo: `github.com/${repo}` }, me.cookie);
    expect(check.status).toBe(200);
    const screen = await check.text();
    expect(screen).toContain("확인 통과");
    expect(screen).toContain("@sub-maker = 저장소 주인");
    expect(screen).toContain("라이선스 MIT");
    expect(screen).toContain("공개하면 주인 확인됨");
    // 시험 환경엔 AI가 없어 직접 채우는 초안
    expect(screen).toContain("AI가 이 README로 초안을 쓰지 못했어요");
    expect(screen).toContain(`<option value="https://sub-home-${u}.example" selected>`);

    const form = {
      hl: "ko",
      repo: `https://github.com/${repo}`,
      name: `Sync Notes ${u}`,
      kind: "app",
      tagline: "Keeps markdown notes in sync between laptop and phone.",
      what_it_does: "Sync Notes keeps a folder of markdown notes in sync between devices and merges edits made offline.",
      who_for: "People who write notes on more than one device.",
      pricing: "free",
      url: `https://sub-home-${u}.example`,
      tags: "notes",
    };
    const bad = await post("/submit/publish", { ...form, tagline: "short" }, me.cookie);
    expect(bad.status).toBe(422);
    expect(await bad.text()).toContain("아래 표시된 칸을 고친 뒤");

    const done = await post("/submit/publish", form, me.cookie);
    expect(done.status).toBe(200);
    expect(await done.text()).toContain("공개했어요");
    const row = await ctx.env.DB.prepare("SELECT slug, status, ownership, verify_method, owner_id, github_repo, github_repo_owner_id, publish_method, license, repo_url, url FROM tools WHERE owner_id = ?")
      .bind(me.id)
      .first<Record<string, string>>();
    expect(row).toMatchObject({ status: "published", ownership: "verified", verify_method: "github_repo", github_repo: repo, github_repo_owner_id: gh, publish_method: "key", license: "MIT", repo_url: `https://github.com/${repo}` });
    const page = await (await get(`/tools/${row!.slug}`)).text();
    expect(page).toContain(`Sync Notes ${u}`);

    // 같은 저장소를 다시 넣으면 「이미 내 도구」
    const again = await post("/submit/check", { hl: "ko", repo: `https://github.com/${repo}` }, me.cookie);
    expect(await again.text()).toContain("이미 내 도구로 올라와 있어요");
  });

  it("멈추는 경우: 단체 저장소 · 남의 저장소 · 포크 · README 없음 · 잘못된 주소", async () => {
    const gh = `5${Date.now() % 1e8}`;
    const me = await owner(gh);
    const u = uniq();
    fakeGithub({
      [`org${u}/tool`]: { ownerId: "123", type: "Organization", readme: README },
      [`other${u}/tool`]: { ownerId: "456", readme: README },
      [`me${u}/forked`]: { ownerId: gh, fork: true, readme: README },
      [`me${u}/bare`]: { ownerId: gh },
    });
    const say = async (repo: string) => (await post("/submit/check", { hl: "ko", repo }, me.cookie)).text();
    const org = await say(`https://github.com/org${u}/tool`);
    expect(org).toContain("단체(조직) 계정의 저장소예요");
    expect(org).toContain("다른 방법으로 올리기");
    expect(await say(`https://github.com/other${u}/tool`)).toContain("내 저장소가 아니에요");
    expect(await say(`https://github.com/me${u}/forked`)).toContain("포크한 저장소예요");
    expect(await say(`https://github.com/me${u}/bare`)).toContain("README가 없어요");
    expect(await say("https://gitlab.com/a/b")).toContain("GitHub 저장소 주소가 아니에요");
    expect(await say(`https://github.com/none${u}/missing`)).toContain("공개 저장소를 찾지 못했어요");
  });

  it("이미 목록에 있는 저장소(가져온 카드)는 넘겨받기로 안내", async () => {
    const gh = `3${Date.now() % 1e8}`;
    const me = await owner(gh);
    const u = uniq();
    const repo = `taken${u}/thing`;
    await ctx.env.DB.prepare(
      `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, repo_url, status, ownership, publish_method, source, created_at, updated_at)
       VALUES (?, ?, 'Taken Thing', 'An imported tool that is already listed.', 'This tool was imported from a public list and is already in the index.', 'People who test things.', 'app', ?, ?, 'free', ?, 'published', 'unverified', 'import', 'import_mcp_registry', ?, ?)`,
    )
      .bind(`tool_sub${u}`, `taken-${u}`, `https://github.com/${repo}`, `github.com/${repo}`, `https://github.com/${repo}`, nowIso(), nowIso())
      .run();
    fakeGithub({ [repo]: { ownerId: gh, readme: README } });
    const res = await (await post("/submit/check", { hl: "ko", repo: `https://github.com/${repo}` }, me.cookie)).text();
    expect(res).toContain("이미 목록에 있어요");
    expect(res).toContain(`/ko/claim/taken-${u}`);
  });

  it("GitHub 로그인이 아닌 계정·로그인 안 한 POST", async () => {
    const me = await owner(null);
    expect(await (await post("/submit/check", { hl: "en", repo: "https://github.com/a/b" }, me.cookie)).text()).toContain("This account is not a GitHub login");
    const anon = await post("/submit/check", { hl: "en", repo: "https://github.com/a/b" });
    expect(anon.status).toBe(303);
    expect(anon.headers.get("location")).toContain("/auth/github");
  });
});

describe("새 계정", () => {
  it("만든 지 30일 안 된 GitHub 계정이면 보류 목록으로(관리자가 풀면 공개)", async () => {
    const gh = `2${Date.now() % 1e8}`;
    const me = await owner(gh);
    await ctx.env.DB.prepare("UPDATE owners SET status = 'limited' WHERE id = ?").bind(me.id).run();
    const u = uniq();
    const repo = `young${u}/tiny-tool`;
    fakeGithub({ [repo]: { ownerId: gh, readme: README } });
    const res = await post("/submit/publish", {
      hl: "ko",
      repo: `https://github.com/${repo}`,
      name: `Tiny Tool ${u}`,
      kind: "script",
      tagline: "Renames photo files by the date they were taken.",
      what_it_does: "Tiny Tool reads the date inside each photo and renames the files so they sort in the order they were taken.",
      who_for: "People who keep many photos in folders.",
      pricing: "free",
      url: `https://github.com/${repo}`,
    }, me.cookie);
    expect(await res.text()).toContain("검토를 기다려요");
    const row = await ctx.env.DB.prepare("SELECT status, review_state, review_codes FROM tools WHERE owner_id = ?").bind(me.id).first<Record<string, string>>();
    expect(row).toMatchObject({ status: "pending", review_state: "hold" });
    expect(row!.review_codes).toContain("new_account");
  });
});
