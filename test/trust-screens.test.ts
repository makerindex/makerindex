// 8단계 화면 시험: 도구 관리·주인 증명·신고·관리 화면, 공개 페이지·대시보드의 단추
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createSession } from "../src/db/owners";
import { addRevision } from "../src/db/publish";
import { stepCounts } from "../src/db/usage";
import { checkCard } from "../src/lib/card";
import { nowIso } from "../src/lib/time";
import { BASE, startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
let n = 0;
const uniq = () => `${Date.now().toString(36)}${(n++).toString(36)}`;
const realFetch = globalThis.fetch;
let startedAt = "";

async function owner(admin = false) {
  const id = `own_test${uniq()}`;
  await ctx.env.DB.prepare("INSERT INTO owners (id, display_name, github_id, github_login, status, is_admin, created_at) VALUES (?, ?, NULL, 'screen-tester', 'active', ?, ?)")
    .bind(id, `Screen ${id.slice(-4)}`, admin ? 1 : 0, nowIso())
    .run();
  const { token } = await createSession(ctx.env.DB, id, "github");
  return { id, cookie: `mi_session=${token}` };
}

async function tool(ownerId: string | null, o: { source?: string; ownership?: string } = {}) {
  const u = uniq();
  const id = `tool_test${u}`;
  const slug = `screen-${u}`;
  const r = checkCard({
    name: `Screen ${u}`,
    tagline: "Turns your screenshots into tidy notes you can search.",
    what_it_does: "Reads the text in screenshots and keeps it as searchable notes on your computer.",
    who_for: "People who take many screenshots at work.",
    kind: "app",
    url: `https://screen-${u}.example.com/`,
    pricing: "free",
  });
  if (!r.ok) throw new Error("card");
  const c = r.card;
  await ctx.env.DB.prepare(
    `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, status, ownership, owner_id, publish_method, source, created_at, updated_at, published_at)
     VALUES (?, ?, ?, ?, ?, ?, 'app', ?, ?, 'free', 'published', ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(id, slug, c.name, c.tagline, c.what_it_does, c.who_for, c.url, `screen-${u}.example.com`, o.ownership ?? "unverified", ownerId, o.source === "import_github" ? "import" : "key", o.source ?? "agent", nowIso(), nowIso(), nowIso())
    .run();
  await addRevision(ctx.env.DB, id, c, {}, "live", "ok");
  return { id, slug, card: c, host: `screen-${u}.example.com` };
}

const get = (path: string, cookie = "") => ctx.fetchApp(path, { headers: cookie ? { cookie } : {}, redirect: "manual" });
const post = (path: string, form: Record<string, string>, cookie = "", origin = BASE) =>
  ctx.fetchApp(path, { method: "POST", redirect: "manual", headers: { origin, cookie, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(form).toString() });
const status = async (id: string) => (await ctx.env.DB.prepare("SELECT status, owner_id, ownership, tagline FROM tools WHERE id = ?").bind(id).first<Record<string, string>>())!;

beforeAll(async () => {
  ctx = await startApp();
  startedAt = nowIso();
});
afterEach(() => vi.unstubAllGlobals());
afterAll(async () => {
  const db = ctx.env.DB;
  await db.batch([
    db.prepare("DELETE FROM tool_revisions WHERE tool_id LIKE 'tool_test%'"),
    db.prepare("DELETE FROM reports WHERE created_at >= ?").bind(startedAt),
    db.prepare("DELETE FROM verifications WHERE created_at >= ?").bind(startedAt),
    db.prepare("DELETE FROM tools WHERE id LIKE 'tool_test%'"),
    db.prepare("DELETE FROM activity_log WHERE at >= ?").bind(startedAt),
    db.prepare("DELETE FROM sessions WHERE owner_id LIKE 'own_test%'"),
    db.prepare("DELETE FROM owners WHERE id LIKE 'own_test%'"),
    db.prepare("DELETE FROM repo_quota"),
  ]);
  await ctx?.dispose();
});

describe("도구 관리 화면", () => {
  it("로그인·내 도구만, 시안대로 고치기·판 이력·내리기", async () => {
    const me = await owner();
    const t = await tool(me.id);
    expect((await get(`/ko/dashboard/tools/${t.slug}`)).status).toBe(302);
    const other = await owner();
    expect((await get(`/ko/dashboard/tools/${t.slug}`, other.cookie)).status).toBe(404);
    const res = await get(`/ko/dashboard/tools/${t.slug}`, me.cookie);
    expect(res.status).toBe(200);
    const body = await res.text();
    for (const s of [`${t.card.name} 관리`, "카드 고치기", "버전 기록", "처음 올림", "이 서비스 내리기", "소유자 확인하기", "통계 보기"]) expect(body).toContain(s);
  });

  it("저장·잘못된 칸·남의 사이트에서 온 요청", async () => {
    const me = await owner();
    const t = await tool(me.id);
    const form = { hl: "ko", name: t.card.name, url: t.card.url, tagline: "Turns screenshots into notes that you can search later.", what_it_does: t.card.what_it_does, who_for: t.card.who_for, kind: "app", pricing: "free", platforms: "windows", tags: "" };
    expect((await post(`/dashboard/tools/${t.slug}/edit`, form, me.cookie, "https://evil.example")).status).toBe(403);
    const ok = await post(`/dashboard/tools/${t.slug}/edit`, form, me.cookie);
    expect(ok.status).toBe(303);
    expect(ok.headers.get("location")).toBe(`/ko/dashboard/tools/${t.slug}?done=saved`);
    expect((await status(t.id)).tagline).toBe(form.tagline);
    expect(await (await get(ok.headers.get("location")!, me.cookie)).text()).toContain("저장했어요");
    const bad = await post(`/dashboard/tools/${t.slug}/edit`, { ...form, tagline: "short" }, me.cookie);
    expect(bad.status).toBe(422);
    const html = await bad.text();
    expect(html).toContain("아래를 고친 뒤 다시 저장해 주세요");
    expect(html).toMatch(/id="f-tagline" name="tagline" type="text" value="short" aria-invalid="true"/);
  });

  it("되돌리기·내리기·다시 공개", async () => {
    const me = await owner();
    const t = await tool(me.id);
    await post(`/dashboard/tools/${t.slug}/edit`, { hl: "en", name: t.card.name, url: t.card.url, tagline: "A different tagline that is long enough to pass.", what_it_does: t.card.what_it_does, who_for: t.card.who_for, kind: "app", pricing: "free", platforms: "", tags: "" }, me.cookie);
    const rv = await post(`/dashboard/tools/${t.slug}/revert/1`, { hl: "en" }, me.cookie);
    expect(rv.headers.get("location")).toBe(`/dashboard/tools/${t.slug}?done=reverted#history`);
    expect((await status(t.id)).tagline).toBe(t.card.tagline);
    expect((await (await get(`/dashboard/tools/${t.slug}`, me.cookie)).text())).toContain("Reverted to version 1");
    await post(`/dashboard/tools/${t.slug}/hide`, { hl: "ko" }, me.cookie);
    expect((await status(t.id)).status).toBe("hidden");
    expect(await (await get(`/ko/dashboard/tools/${t.slug}`, me.cookie)).text()).toContain("다시 공개하기");
    await post(`/dashboard/tools/${t.slug}/unhide`, { hl: "ko" }, me.cookie);
    expect((await status(t.id)).status).toBe("published");
  });
});

describe("주인 증명·넘겨받기 화면", () => {
  it("공개 페이지 → /claim → 로그인 → 넘겨받기 화면 → 확인 파일로 넘겨받음", async () => {
    const t = await tool(null, { source: "import_github" });
    const page = await (await get(`/ko/tools/${t.slug}`)).text();
    expect(page).toContain(`href="/ko/claim/${t.slug}"`);
    expect(page).toContain(`href="/ko/report?tool=${t.slug}&amp;kind=takedown"`);
    // 로그인 전: GitHub로 가기 전에 무엇을 확인하고 무엇을 하지 않는지 한 화면(12/12)
    const intro = await get(`/ko/claim/${t.slug}`);
    expect(intro.status).toBe(200);
    const introText = await intro.text();
    expect(introText).toContain("GitHub가 묻는 권한");
    expect(introText).toContain("하지 않는 것");
    expect(introText).toContain(`/auth/github?next=${encodeURIComponent(`/ko/claim/${t.slug}`)}`);
    const me = await owner();
    const go = await get(`/ko/claim/${t.slug}`, me.cookie);
    expect(go.headers.get("location")).toBe(`/ko/dashboard/tools/${t.slug}/verify?claim=1`);
    const screen = await (await get(go.headers.get("location")!, me.cookie)).text();
    expect(screen).toContain(`${t.card.name} 넘겨받기`);
    expect(screen).toContain(`https://${t.host}/.well-known/makerindex.txt`);
    expect(screen).toContain(`_makerindex.${t.host}`);
    expect(screen).toContain("홈페이지에 메타 태그 한 줄");
    expect(screen).toContain('&lt;meta name=&quot;makerindex-verify&quot; content=&quot;mi_v_');
    const line = /makerindex-verify=mi_v_[A-Za-z0-9]{16}/.exec(screen)?.[0];
    expect(line).toBeTruthy();
    vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      return url.startsWith(`https://${t.host}/`) ? new Response(`${line}\n`) : realFetch(input, init);
    });
    const done = await post(`/dashboard/tools/${t.slug}/verify/well_known_file`, { hl: "ko", claim: "1" }, me.cookie);
    expect(done.status).toBe(200);
    expect(await done.text()).toContain("넘겨받았어요");
    expect(await status(t.id)).toMatchObject({ owner_id: me.id, ownership: "verified" });
  });

  it("못 찾으면 까닭을 알려 주고, 남이 확인한 도구는 내림 요청으로 안내", async () => {
    const me = await owner();
    const t = await tool(me.id);
    vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      return url.startsWith(`https://${t.host}/`) ? new Response("nope", { status: 404 }) : realFetch(input, init);
    });
    const res = await post(`/dashboard/tools/${t.slug}/verify/well_known_file`, { hl: "ko" }, me.cookie);
    expect(await res.text()).toContain("아직 못 찾았어요.");
    const theirs = await tool((await owner()).id, { ownership: "verified" });
    expect(await (await get(`/ko/dashboard/tools/${theirs.slug}/verify`, me.cookie)).text()).toContain("이미 다른 소유자가 확인한 서비스예요");
  });
});

describe("신고 화면", () => {
  it("로그인 없이: 내림 요청은 이메일 필요, 접수되면 번호와 숨김 안내", async () => {
    const t = await tool(null, { source: "import_github" });
    const form = await (await get(`/ko/report?tool=${t.slug}&kind=takedown`)).text();
    expect(form).toContain("신고·게시 중단 요청");
    expect(form).toMatch(/value="takedown" required checked/);
    expect((await get("/ko/report?tool=no-such")).status).toBe(404);
    const noEmail = await post("/report", { hl: "ko", tool: t.slug, kind: "takedown", note: "mine", email: "" });
    expect(noEmail.status).toBe(422);
    expect(await noEmail.text()).toContain("게시 중단 요청은 답장받을 이메일이 꼭 필요해요");
    const ok = await post("/report", { hl: "ko", tool: t.slug, kind: "takedown", note: "mine", email: "maker@example.com" });
    const body = await ok.text();
    expect(body).toMatch(/접수 번호 R-[A-Z0-9]{4}/);
    expect(body).toContain("지금 목록·검색·AI 결과에서 숨겼어요");
    expect((await status(t.id)).status).toBe("hidden");
    expect((await post("/report", { hl: "ko", tool: t.slug, kind: "spam" }, "", "https://evil.example")).status).toBe(403);
  });
});

describe("관리 화면", () => {
  it("단계마다 최근 30일과 7일을 세고, 시험과 오래된 방문은 뺀다", async () => {
    const put = (day: string, what: string, source: string, n: number) => ctx.env.DB.prepare("INSERT OR REPLACE INTO usage_daily (day, channel, what, source, count) VALUES (?, 'web', ?, ?, ?)").bind(day, what, source, n).run();
    const now = new Date("2031-05-31T03:00:00Z");
    for (const [day, what, source, n] of [["2031-05-30", "pricing", "google", 3], ["2031-05-10", "pricing", "direct", 4], ["2031-04-20", "pricing", "direct", 50], ["2031-05-30", "pricing", "self", 9], ["2031-05-30", "pricing", "nosignal", 9], ["2031-05-31", "order_made", "in", 1]] as const) await put(day, what, source, n);
    const s = await stepCounts(ctx.env.DB, now);
    expect(s.map((x) => [x.label, x.month, x.week])).toEqual([["무료 점검 실행", 0, 0], ["조사 소개", 0, 0], ["샘플 리포트", 0, 0], ["요금", 7, 3], ["신청", 1, 1]]);
    await ctx.env.DB.prepare("DELETE FROM usage_daily WHERE day LIKE '2031-%'").run();
  });
  it("대표만, 신고를 문제없음으로 처리하면 다시 보인다", async () => {
    const t = await tool(null, { source: "import_github" });
    await post("/report", { hl: "ko", tool: t.slug, kind: "takedown", note: "please remove", email: "m@example.com" });
    const plain = await owner();
    expect((await get("/admin", plain.cookie)).status).toBe(404);
    expect((await get("/admin")).status).toBe(302);
    const boss = await owner(true);
    const page = await (await get("/admin", boss.cookie)).text();
    expect(page).toContain("신고·게시 중단 요청");
    expect(page).toContain(t.card.name);
    expect(page).toContain("「please remove」");
    expect(page).toContain("가져온 도구 · 자동으로 숨김");
    expect(page).toContain('class="admin-badge"');
    expect(page).toContain("점검에서 신청까지");
    const id = /\/admin\/reports\/(rep_[a-z0-9]+)\/dismiss/.exec(page.slice(page.indexOf(`href="/tools/${t.slug}"`)))?.[1];
    expect(id).toBeTruthy();
    expect((await post(`/admin/reports/${id}/dismiss`, {}, plain.cookie)).status).toBe(404);
    const done = await post(`/admin/reports/${id}/dismiss`, {}, boss.cookie);
    expect(done.headers.get("location")).toBe("/admin#reports");
    expect((await status(t.id)).status).toBe("published");
  });
  it("메일 칸: 연결이 없으면 버튼이 없고, 있으면 대표 주소로만 시험 메일을 보낸다", async () => {
    const plain = await owner(), boss = await owner(true), sent: { to: string; subject: string; text: string }[] = [];
    const off = await (await get("/admin", boss.cookie)).text();
    expect(off).toContain("메일 연결이 없어서");
    expect(off).not.toContain('action="/admin/mail-test"');
    expect((await post("/admin/mail-test", {}, boss.cookie)).status).toBe(502);
    ctx.env.EMAIL = { send: async (m: never) => void sent.push(m) };
    try {
      expect(await (await get("/admin", boss.cookie)).text()).toContain('action="/admin/mail-test"');
      expect((await post("/admin/mail-test", {}, plain.cookie)).status).toBe(404);
      expect((await post("/admin/mail-test", {}, boss.cookie, "https://evil.example")).status).toBe(403);
      expect(sent).toHaveLength(0);
      const r = await post("/admin/mail-test", { to: "someone@example.com" }, boss.cookie);
      expect([r.status, sent.length, sent[0]!.to, sent[0]!.subject]).toEqual([200, 1, "hello@makerindex.dev", "MakerIndex 시험 메일"]);
      expect(await r.text()).toContain("시험 메일을 보냈어요");
    } finally {
      delete ctx.env.EMAIL;
    }
  });
});

describe("대시보드 단추", () => {
  it("내 도구 표에 소유자 확인하기·고치기·이력·내리기", async () => {
    const me = await owner();
    const t = await tool(me.id);
    const body = await (await get("/ko/dashboard", me.cookie)).text();
    expect(body).toContain(`href="/ko/dashboard/tools/${t.slug}/verify"`);
    expect(body).toContain(`href="/ko/dashboard/tools/${t.slug}#history"`);
    expect(body).toContain("이력·되돌리기");
  });
});
