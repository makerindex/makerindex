// 옥석 가리기(PLAN.md 21~24장): 보관·되돌리기, 기본 결과에서 빼기, 주인 안내, 들어오는 문
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { archiveNotice, markStillUsing, recheckLink, refreshArchive } from "../src/db/archive";
import { applyCard } from "../src/db/manage";
import { createAgent, type Owner } from "../src/db/owners";
import { createByAgent, agentFromKey } from "../src/db/publish";
import { searchTools } from "../src/db/tools";
import { checkCard } from "../src/lib/card";
import { nowIso } from "../src/lib/time";
import { startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
const U = Date.now().toString(36);
const DAY = 864e5;
const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();
const allow = async () => ({ verdict: "allow" as const, codes: [], judges: 0 });

async function addTool(key: string, over: { updated?: string; failSince?: string | null; ownerId?: string | null; tagline?: string } = {}) {
  const id = `tool_arch${U}${key}`;
  await ctx.env.DB.prepare(
    `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, status, publish_method, source, owner_id,
       link_fail_since, created_at, updated_at, published_at)
     VALUES (?, ?, ?, ?, 'Archives quietly for the archive test.', 'Tests.', 'script', ?, ?, 'free', 'published', 'key', 'agent', ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      `arch-${U}-${key}`,
      `Archtest ${U} ${key}`,
      over.tagline ?? `Archtest${U} tool ${key} for checking archive rules.`,
      `https://arch-${U}-${key}.example.com/`,
      `arch-${U}-${key}.example.com`,
      over.ownerId ?? null,
      over.failSince ?? null,
      over.updated ?? nowIso(),
      over.updated ?? nowIso(),
      over.updated ?? nowIso(),
    )
    .run();
  return id;
}

const row = (id: string) =>
  ctx.env.DB.prepare("SELECT archived_at, archive_reason, link_fail_since, still_using_at, status FROM tools WHERE id = ?").bind(id).first<{
    archived_at: string | null;
    archive_reason: string | null;
    link_fail_since: string | null;
    still_using_at: string | null;
    status: string;
  }>();

let ownerId = "";
beforeAll(async () => {
  ctx = await startApp();
  ownerId = `own_arch${U}`;
  await ctx.env.DB.prepare("INSERT INTO owners (id, display_name, github_login, status, created_at) VALUES (?, 'Arch', 'arch', 'active', ?)").bind(ownerId, nowIso()).run();
});
afterAll(async () => {
  const db = ctx.env.DB;
  await db.batch([
    db.prepare("DELETE FROM daily_stats WHERE tool_id IN (SELECT id FROM tools WHERE slug LIKE 'arch-%' OR owner_id = ?)").bind(ownerId),
    db.prepare("DELETE FROM tool_revisions WHERE tool_id IN (SELECT id FROM tools WHERE slug LIKE 'arch-%' OR owner_id = ?)").bind(ownerId),
    db.prepare("DELETE FROM tools WHERE slug LIKE 'arch-%' OR owner_id = ?").bind(ownerId),
    db.prepare("DELETE FROM activity_log WHERE owner_id = ?").bind(ownerId),
    db.prepare("DELETE FROM agents WHERE owner_id = ?").bind(ownerId),
    db.prepare("DELETE FROM quota_usage WHERE agent_id NOT IN (SELECT id FROM agents)"),
    db.prepare("DELETE FROM owners WHERE id = ?").bind(ownerId),
  ]);
  await ctx?.dispose();
});

describe("보관·되돌리기(예약 작업)", () => {
  it("링크 14일 넘게 안 열림·1년 조용함은 보관, 최근 넘어간 사람이 있거나 아직 이르면 그대로", async () => {
    const dead = await addTool("dead", { failSince: ago(15) });
    const fresh = await addTool("deadnew", { failSince: ago(5) });
    const quiet = await addTool("quiet", { updated: ago(400) });
    const used = await addTool("used", { updated: ago(400) });
    await ctx.env.DB.prepare("INSERT INTO daily_stats (tool_id, day, outbound_clicks) VALUES (?, ?, 2)").bind(used, ago(10).slice(0, 10)).run();

    await refreshArchive(ctx.env.DB);
    expect((await row(dead))?.archive_reason).toBe("link");
    expect((await row(fresh))?.archived_at).toBeNull();
    expect((await row(quiet))?.archive_reason).toBe("quiet");
    expect((await row(used))?.archived_at).toBeNull();
  });

  it("링크가 다시 열리면 다음 작업 때 돌아온다", async () => {
    const id = `tool_arch${U}dead`;
    await ctx.env.DB.prepare("UPDATE tools SET link_fail_since = NULL WHERE id = ?").bind(id).run();
    await refreshArchive(ctx.env.DB);
    expect((await row(id))?.archived_at).toBeNull();
  });

  it("「아직 쓰고 있어요」는 조용함 보관을 바로 풀고, 1년 동안 다시 보관하지 않는다", async () => {
    const id = `tool_arch${U}quiet`;
    await markStillUsing(ctx.env.DB, id);
    expect((await row(id))?.archived_at).toBeNull();
    await refreshArchive(ctx.env.DB);
    expect((await row(id))?.archived_at).toBeNull();
  });

  it("「지금 다시 확인」: 열리면 링크 보관을 풀고, 안 열리면 그대로", async () => {
    const id = await addTool("recheck", { failSince: ago(20) });
    await refreshArchive(ctx.env.DB);
    expect((await row(id))?.archive_reason).toBe("link");
    expect(await recheckLink(ctx.env.DB, id, "https://x.example.com", async () => new Response(null, { status: 500 }))).toBe(false);
    expect((await row(id))?.archive_reason).toBe("link");
    expect(await recheckLink(ctx.env.DB, id, "https://x.example.com", async () => new Response(null, { status: 200 }))).toBe(true);
    const r = await row(id);
    expect(r?.archived_at).toBeNull();
    expect(r?.link_fail_since).toBeNull();
  });

  it("카드를 고치면 조용함 보관이 바로 풀리고, 링크를 바꾸면 링크 확인을 처음부터", async () => {
    const quiet = await addTool("edit", { updated: ago(400) });
    const dead = await addTool("editlink", { failSince: ago(20) });
    await refreshArchive(ctx.env.DB);
    expect((await row(quiet))?.archive_reason).toBe("quiet");
    expect((await row(dead))?.archive_reason).toBe("link");

    const base = { what_it_does: "Archives quietly for the archive test.", who_for: "People who run the test suite.", kind: "script", pricing: "free" };
    const c1 = checkCard({ ...base, name: `Archtest ${U} edit`, tagline: "A new one-line summary after the edit.", url: `https://arch-${U}-edit.example.com/` });
    if (!c1.ok) throw new Error("card");
    await applyCard(ctx.env.DB, quiet, c1.card);
    expect((await row(quiet))?.archived_at).toBeNull();

    // 같은 링크로 글만 고치면 링크 보관은 그대로
    const c2 = checkCard({ ...base, name: `Archtest ${U} editlink`, tagline: "Only the text changed here.", url: `https://arch-${U}-editlink.example.com/` });
    if (!c2.ok) throw new Error("card");
    await applyCard(ctx.env.DB, dead, c2.card);
    expect((await row(dead))?.archive_reason).toBe("link");
    // 링크를 바꾸면 풀리고, 안 열림 기록도 지운다
    const c3 = checkCard({ ...base, name: `Archtest ${U} editlink`, tagline: "Only the text changed here.", url: `https://arch-${U}-moved.example.com/` });
    if (!c3.ok) throw new Error("card");
    await applyCard(ctx.env.DB, dead, c3.card);
    const r = await row(dead);
    expect(r?.archived_at).toBeNull();
    expect(r?.link_fail_since).toBeNull();
  });
});

describe("보관 예정 안내", () => {
  const base = { status: "published", archived_at: null, archive_reason: null, still_using_at: null, link_fail_since: null };
  it("조용함: 14일 전부터 D-n, 그 전이나 최근 쓰였으면 없음", () => {
    const now = new Date();
    expect(archiveNotice({ ...base, updated_at: ago(355) }, false, now)).toMatchObject({ state: "soon", reason: "quiet", daysLeft: 10 });
    expect(archiveNotice({ ...base, updated_at: ago(300) }, false, now)).toBeNull();
    expect(archiveNotice({ ...base, updated_at: ago(355) }, true, now)).toBeNull();
    expect(archiveNotice({ ...base, updated_at: ago(355), still_using_at: ago(30) }, false, now)).toBeNull();
  });
  it("링크: 처음 안 열린 날부터 14일 셈, 보관되면 보관됨", () => {
    expect(archiveNotice({ ...base, updated_at: nowIso(), link_fail_since: ago(8) }, true)).toMatchObject({ state: "soon", reason: "link", daysLeft: 6 });
    expect(archiveNotice({ ...base, updated_at: nowIso(), archived_at: ago(1), archive_reason: "link" }, false)).toMatchObject({ state: "archived", reason: "link" });
  });
});

describe("기본 결과에서 빼기·보관된 도구도 보기", () => {
  let archivedSlug = "";
  beforeAll(async () => {
    const id = await addTool("hidden", { failSince: ago(30), tagline: `Zebrafinch${U} archived sample.` });
    await addTool("visible", { tagline: `Zebrafinch${U} active sample.` });
    await refreshArchive(ctx.env.DB);
    archivedSlug = `arch-${U}-hidden`;
    expect((await row(id))?.archive_reason).toBe("link");
  });

  it("검색은 기본으로 빼고, 달라고 하면 맨 뒤에", async () => {
    const q = `zebrafinch${U}`;
    const plain = await searchTools(ctx.env.DB, { q });
    expect(plain.tools.map((t) => t.slug)).toEqual([`arch-${U}-visible`]);
    const all = await searchTools(ctx.env.DB, { q, includeArchived: true });
    expect(all.tools.map((t) => t.slug)).toEqual([`arch-${U}-visible`, archivedSlug]);
    expect(all.tools[1]?.archive_reason).toBe("link");
  });

  it("API: include_archived=true일 때만, 카드에 archived 표시", async () => {
    const q = `zebrafinch${U}`;
    const plain = (await (await ctx.fetchApp(`/api/v1/tools?q=${q}`)).json()) as { total: number };
    expect(plain.total).toBe(1);
    const all = (await (await ctx.fetchApp(`/api/v1/tools?q=${q}&include_archived=true`)).json()) as { total: number; tools: { slug: string; archived?: { reason: string } }[] };
    expect(all.total).toBe(2);
    expect(all.tools[1]?.archived?.reason).toBe("link");
  });

  it("도구 찾기 화면: 「보관된 도구도 보기」 칸과 보관 표시", async () => {
    const page = await (await ctx.fetchApp(`/ko/tools?q=zebrafinch${U}&archived=1`)).text();
    expect(page).toContain("보관된 도구도 보기");
    expect(page).toContain("보관됨 · 링크가 안 열림");
    expect(page).toContain('name="archived" value="1" checked');
  });

  it("보관된 도구 페이지는 남고, 보관 띠와 살아 있음 신호를 보여 준다", async () => {
    const res = await ctx.fetchApp(`/ko/tools/${archivedSlug}`);
    expect(res.status).toBe(200);
    const page = await res.text();
    expect(page).toContain("보관된 도구예요. 대표 링크가");
    expect(page).toContain("살아 있음 신호");
    expect(page).toContain("부터 안 열림");
    const en = await (await ctx.fetchApp(`/tools/${archivedSlug}`)).text();
    expect(en).toContain("This tool is archived.");
  });

  it("순위 원칙 페이지에 보관 기준이 있다", async () => {
    const page = await (await ctx.fetchApp("/ko/ranking")).text();
    expect(page).toContain('id="archive"');
    expect(page).toContain("14일 넘게");
  });
});

describe("들어오는 문", () => {
  it("같은 주인의 거의 같은 카드는 거절, 링크가 안 열리면 주인 승인 대기", async () => {
    const owner: Owner = { id: ownerId, display_name: "Arch", github_login: "arch", status: "active", is_admin: false, created_at: nowIso() };
    const made = await createAgent(ctx.env.DB, owner, `arch-${U}`, "Claude Code");
    if (!made.ok) throw new Error("agent");
    // 처음부터 바로 공개되게(승인된 횟수를 채움)
    await ctx.env.DB.prepare("UPDATE agents SET approved_count = 10 WHERE id = ?").bind(made.agent.id).run();
    const agent = await agentFromKey(ctx.env.DB, made.key);
    if (!agent) throw new Error("agent ctx");
    const input = (url: string, name = `Gatecheck ${U}`) => ({
      name,
      tagline: "Checks the front gate before a tool goes live.",
      what_it_does: "A sample tool used to test the front gate of the index.",
      who_for: "People who run the test suite.",
      kind: "script",
      url,
      pricing: "free",
    });

    const down = await createByAgent(ctx.env.DB, agent, input(`https://gate-${U}.example.com/`), allow, async () => false);
    expect(down).toMatchObject({ ok: true, state: "pending_approval", warnings: ["link_unreachable"] });

    const again = await createByAgent(ctx.env.DB, agent, input(`https://gate-${U}-2.example.com/`, `gatecheck-${U}!`), allow, async () => true);
    expect(again).toMatchObject({ ok: false, code: "similar_tool" });

    const other = await createByAgent(
      ctx.env.DB,
      agent,
      { ...input(`https://gate-${U}-3.example.com/`, `Other ${U}`), tagline: "A different tool with its own summary." },
      allow,
      async () => true,
    );
    expect(other).toMatchObject({ ok: true, state: "published" });
    const r = await ctx.env.DB.prepare("SELECT link_ok_at, link_fail_since FROM tools WHERE slug = ?").bind(other.ok ? other.slug : "").first<{ link_ok_at: string | null }>();
    expect(r?.link_ok_at).not.toBeNull();
  });
});

describe("주인 화면 안내", () => {
  it("보관 예정이면 대시보드 표와 관리 화면에 이유와 단추, 「아직 쓰고 있어요」를 누르면 사라짐", async () => {
    const id = await addTool("owned", { updated: ago(355), ownerId });
    const { createSession } = await import("../src/db/owners");
    const { token } = await createSession(ctx.env.DB, ownerId, "dev");
    const cookie = `mi_session=${token}`;
    const dash = await (await ctx.fetchApp("/ko/dashboard", { headers: { cookie } })).text();
    expect(dash).toContain("보관 예정 D-10");
    const slug = `arch-${U}-owned`;
    const manage = await (await ctx.fetchApp(`/ko/dashboard/tools/${slug}`, { headers: { cookie } })).text();
    expect(manage).toContain("10일 뒤 보관될 예정이에요");
    expect(manage).toContain(`action="/dashboard/tools/${slug}/still-using"`);

    const res = await ctx.fetchApp(`/dashboard/tools/${slug}/still-using`, {
      method: "POST",
      headers: { cookie, origin: "https://makerindex.test", "content-type": "application/x-www-form-urlencoded" },
      body: "hl=ko",
    });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toContain("done=still_using");
    expect((await row(id))?.still_using_at).not.toBeNull();
    const after = await (await ctx.fetchApp(`/ko/dashboard/tools/${slug}?done=still_using`, { headers: { cookie } })).text();
    expect(after).not.toContain("보관될 예정이에요");
    expect(after).toContain("1년 동안 다시 묻지 않아요");
  });
});
