// 웹 등록(/submit) 시험: 가짜 GitHub·가짜 사이트로 확인 → 초안 → 공개, 그리고 멈추는 경우들
// 12/12: 주소 한 줄(사이트·단체 저장소는 「직접 올림」으로 공개 → 주인 확인 화면), 이미 있으면 「내 도구예요」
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
    if (url.startsWith("https://sub-site-")) return new Response(SITE_HTML, { headers: { "content-type": "text/html; charset=utf-8" } });
    if (url.startsWith("https://sub-down-")) return new Response("gone", { status: 404 });
    return realFetch(input, init);
  });
  return seen;
}

const SITE_HTML = `<!doctype html><html><head><title>Tidy Logs — readable server logs</title>
<meta name="description" content="Tidy Logs groups noisy server logs into short summaries you can read in a minute.">
<script>window.secret = "ignore me"</script><style>body{color:red}</style></head>
<body><h1>Tidy Logs</h1><p>Paste a log file and Tidy Logs folds repeated lines into counted groups, so a whole day fits on one screen.</p></body></html>`;
const README = "# Sync notes\n\nSync notes keeps markdown notes in sync between your laptop and phone using a folder you already have. It works offline and merges edits.";

describe("웹 등록 화면", () => {
  it("로그인 전에는 GitHub 로그인 안내, 로그인 뒤에는 주소 칸", async () => {
    const anon = await (await get("/ko/submit")).text();
    expect(anon).toContain("먼저 GitHub로 로그인해 주세요");
    expect(anon).toContain("/auth/github?next=%2Fko%2Fsubmit");
    const me = await owner(`9${Date.now() % 1e8}`);
    const en = await (await get("/submit", me.cookie)).text();
    expect(en).toContain("Publish your tool with one address");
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
    expect(screen).toContain("AI가 초안을 쓰지 못했어요");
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

  it("미리 채운 링크(/submit?url=…): 로그인 전엔 로그인 뒤 같은 주소로 돌아오고, 로그인 뒤엔 칸이 채워진다", async () => {
    const anon = await (await get("/ko/submit?url=https%3A%2F%2Fexample.com%2Fapp")).text();
    expect(anon).toContain(`/auth/github?next=${encodeURIComponent("/ko/submit?url=https%3A%2F%2Fexample.com%2Fapp")}`);
    const me = await owner(`8${Date.now() % 1e8}`);
    const filled = await (await get("/ko/submit?url=https%3A%2F%2Fexample.com%2Fapp", me.cookie)).text();
    expect(filled).toContain('value="https://example.com/app"');
    // 위 메뉴의 「내 도구 올리기」, 첫 화면 주소 칸, 만드는 사람 페이지 첫 칸
    expect(filled).toContain('class="btn-publish" href="/ko/submit" aria-current="page"');
    const home = await (await get("/ko")).text();
    expect(home).toContain('formaction="/ko/submit" formmethod="get"');
    expect(home).toContain('name="url"');
    const makers = await (await get("/makers")).text();
    expect(makers).toContain('id="mk-url" name="url"');
    expect(makers).toContain("Publish your tool");
  });

  it("사이트 주소: 홈페이지로 초안 → 「직접 올림」으로 공개 → 바로 주인 확인 화면(메타 태그)", async () => {
    const me = await owner(`6${Date.now() % 1e8}`);
    const u = uniq();
    const site = `https://sub-site-${u}.example/`;
    fakeGithub({});
    const check = await post("/submit/check", { hl: "ko", repo: `sub-site-${u}.example` }, me.cookie);
    expect(check.status).toBe(200);
    const screen = await check.text();
    expect(screen).toContain("사이트가 열려요");
    expect(screen).toContain("Tidy Logs — readable server logs");
    expect(screen).toContain("공개하면 「직접 올림 · 주인 확인 전」");
    expect(screen).toContain("남이 만든 도구는 올리지 마세요");
    expect(screen).toContain(`<input type="hidden" name="repo" value="${site}">`);
    expect(screen).toContain(`<option value="${site}" selected>`);
    // AI가 없으면 제목·설명으로 채운 초안(스크립트 글은 재료에 들어가지 않는다)
    expect(screen).toContain('value="Tidy Logs"');
    expect(screen).not.toContain("ignore me");

    const form = {
      hl: "ko",
      repo: site,
      name: `Tidy Logs ${u}`,
      kind: "web",
      tagline: "Groups noisy server logs into short summaries you can read.",
      what_it_does: "Tidy Logs folds repeated lines of a server log into counted groups, so a day of logs fits on one screen.",
      who_for: "People who read server logs to find problems.",
      pricing: "unknown",
      url: site,
    };
    const done = await post("/submit/publish", form, me.cookie);
    expect(done.status).toBe(303);
    const row = await ctx.env.DB.prepare("SELECT slug, status, ownership, verify_method, owner_id, github_repo, repo_url, source, url FROM tools WHERE owner_id = ?")
      .bind(me.id)
      .first<Record<string, string | null>>();
    expect(row).toMatchObject({ status: "published", ownership: "unverified", verify_method: null, github_repo: null, repo_url: null, source: "agent", url: site });
    expect(done.headers.get("location")).toBe(`/ko/dashboard/tools/${row!.slug}/verify?posted=1`);
    const verify = await (await get(done.headers.get("location")!, me.cookie)).text();
    expect(verify).toContain("공개됐어요. 이제 내 것이라는 확인 한 줄만 남았어요");
    expect(verify).toContain("홈페이지에 메타 태그 한 줄");
    expect(verify).not.toContain("저장소에 파일 하나");
    const pub = await (await get(`/ko/tools/${row!.slug}`)).text();
    expect(pub).toContain("올린 사람이 직접 등록한 카드예요");
    // 같은 주소를 다시 넣으면 내 카드라 관리 화면으로
    const again = await (await post("/submit/check", { hl: "ko", repo: site }, me.cookie)).text();
    expect(again).toContain("이미 내 도구로 올라와 있어요");
    // 다른 사람이 같은 주소를 넣으면 「내 도구예요」(넘겨받기)
    const other = await owner(`6${(Date.now() + 1) % 1e8}`);
    const theirs = await (await post("/submit/check", { hl: "ko", repo: site }, other.cookie)).text();
    expect(theirs).toContain("이미 목록에 있는 도구예요");
    expect(theirs).toContain(`href="/ko/claim/${row!.slug}">내 도구예요</a>`);
  });

  it("단체 저장소: README로 초안 → 「직접 올림」 공개, 확인 화면에 저장소 파일 방법", async () => {
    const me = await owner(`4${Date.now() % 1e8}`);
    const u = uniq();
    const repo = `suborg${u}/team-tool`;
    fakeGithub({ [repo]: { ownerId: "999", type: "Organization", readme: README } });
    const screen = await (await post("/submit/check", { hl: "ko", repo: `https://github.com/${repo}` }, me.cookie)).text();
    expect(screen).toContain("단체·다른 계정의 저장소");
    expect(screen).toContain("공개하면 「직접 올림 · 주인 확인 전」");
    const done = await post("/submit/publish", {
      hl: "ko",
      repo: `https://github.com/${repo}`,
      name: `Team Tool ${u}`,
      kind: "app",
      tagline: "Keeps markdown notes in sync between a team's laptops.",
      what_it_does: "Team Tool keeps a shared folder of markdown notes in sync between laptops and merges edits made offline.",
      who_for: "Teams that share notes across several laptops.",
      pricing: "free",
      url: `https://github.com/${repo}`,
    }, me.cookie);
    expect(done.status).toBe(303);
    const row = await ctx.env.DB.prepare("SELECT slug, ownership, github_repo, repo_url FROM tools WHERE owner_id = ?").bind(me.id).first<Record<string, string | null>>();
    expect(row).toMatchObject({ ownership: "unverified", github_repo: null, repo_url: `https://github.com/${repo}` });
    const verify = await (await get(done.headers.get("location")!, me.cookie)).text();
    expect(verify).toContain("저장소에 파일 하나");
    expect(verify).toContain(".well-known/makerindex.txt");
  });

  it("멈추는 경우: 포크 · README 없음 · 잘못된 주소 · 열리지 않는 사이트 · 없는 저장소", async () => {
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
    expect(await say(`https://github.com/other${u}/tool`)).toContain("단체·다른 계정의 저장소");
    expect(await say(`https://github.com/me${u}/forked`)).toContain("포크한 저장소예요");
    expect(await say(`https://github.com/me${u}/bare`)).toContain("README가 없어요");
    for (const bad of ["ftp://a.example/x", "https://localhost/app", "https://127.0.0.1/", "https://github.com/orgs/foo", "not an address"]) expect(await say(bad)).toContain("쓸 수 있는 주소가 아니에요");
    expect(await say(`https://sub-down-${u}.example/`)).toContain("사이트가 열리지 않았어요");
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
    expect(res).toContain("이미 목록에 있는 도구예요");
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
