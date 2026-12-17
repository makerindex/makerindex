// 8단계 시험(화면 뒤 코드): 주인 증명·넘겨받기, 신고·내림, 대표 관리(신고·AI 보류·정지), 주인의 도구 관리(고치기·이력·되돌리기·내리기)
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { decideHeld, resolveReport, suspendOwner, unsuspendOwner, adminOverview } from "../src/db/admin";
import { ownerHide, ownerSaveCard, ownerToolBySlug, ownerUnhide, revertTo, toolRevisions } from "../src/db/manage";
import { createSession, pendingTools, type Owner } from "../src/db/owners";
import { addRevision } from "../src/db/publish";
import { cleanNote, createReport, ipBucket } from "../src/db/reports";
import { utcDay } from "../src/lib/time";
import { hasMetaToken, runVerification, siteHost, verificationToken } from "../src/db/verify";
import { checkCard } from "../src/lib/card";
import type { ReviewResult } from "../src/lib/review";
import { sha256Hex } from "../src/lib/crypto";
import { nowIso } from "../src/lib/time";
import { startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
let n = 0;
const uniq = () => `${Date.now().toString(36)}${(n++).toString(36)}`;
const realFetch = globalThis.fetch;
const allow = async (): Promise<ReviewResult> => ({ verdict: "allow", codes: [], judges: 0 });
const holdIt = async (): Promise<ReviewResult> => ({ verdict: "hold", codes: ["judges_disagree"], judges: 2 });

async function newOwner(o: { status?: Owner["status"]; githubId?: string; admin?: boolean } = {}): Promise<Owner> {
  const id = `own_test${uniq()}`;
  const status = o.status ?? "active";
  await ctx.env.DB.prepare("INSERT INTO owners (id, display_name, github_id, github_login, status, is_admin, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(id, `Tester ${id.slice(-4)}`, o.githubId ?? null, "tester", status, o.admin ? 1 : 0, nowIso())
    .run();
  return { id, display_name: `Tester ${id.slice(-4)}`, github_login: "tester", status, is_admin: !!o.admin, created_at: nowIso() };
}

async function newAgent(owner: Owner, approved = 0): Promise<string> {
  const id = `agt_test${uniq()}`;
  await ctx.env.DB.prepare("INSERT INTO agents (id, owner_id, name, key_hash, key_prefix, approved_count, created_at) VALUES (?, ?, ?, ?, 'mi_live_x', ?, ?)")
    .bind(id, owner.id, `bot-${id.slice(-4)}`, await sha256Hex(id), approved, nowIso())
    .run();
  return id;
}

interface ToolOpts {
  owner?: Owner | null;
  status?: string;
  ownership?: string;
  source?: string;
  method?: string;
  agentId?: string | null;
  review?: "ok" | "hold";
  repoUrl?: string | null;
  githubRepo?: string | null;
}
async function newTool(o: ToolOpts = {}) {
  const u = uniq();
  const slug = `trust-${u}`;
  const id = `tool_test${u}`;
  const card = checkCard({
    name: `Trust ${u}`,
    tagline: "Keeps a short list of the things you copied today.",
    what_it_does: "Saves everything you copy into a small searchable list on your computer.",
    who_for: "People who copy and paste a lot at work.",
    kind: "app",
    url: `https://site-${u}.example.com/`,
    pricing: "free",
    repo_url: o.repoUrl ?? null,
  });
  if (!card.ok) throw new Error(JSON.stringify(card.errors));
  const c = card.card;
  await ctx.env.DB.prepare(
    `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, repo_url, status, ownership, owner_id, posted_by_agent_id,
       github_repo, publish_method, source, review_state, created_at, updated_at, published_at)
     VALUES (?, ?, ?, ?, ?, ?, 'app', ?, ?, 'free', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id, slug, c.name, c.tagline, c.what_it_does, c.who_for, c.url, `site-${u}.example.com`, c.repo_url, o.status ?? "published", o.ownership ?? "unverified",
      o.owner === undefined ? null : o.owner?.id ?? null, o.agentId ?? null, o.githubRepo ?? null, o.method ?? "key", o.source ?? "agent", o.review ?? "ok", nowIso(), nowIso(), nowIso(),
    )
    .run();
  await addRevision(ctx.env.DB, id, c, o.agentId ? { agent: o.agentId } : {}, "live", o.review ?? "ok");
  return { id, slug, card: c, host: `site-${u}.example.com` };
}
const toolRow = (id: string) =>
  ctx.env.DB.prepare("SELECT status, ownership, owner_id, verify_method, hidden_by, review_state, tagline FROM tools WHERE id = ?").bind(id).first<Record<string, string | null>>();

/** 바깥 요청 흉내: 주소별 답 */
function stubFetch(routes: Record<string, () => Response>) {
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    for (const [prefix, res] of Object.entries(routes)) if (url.startsWith(prefix)) return res();
    return realFetch(input, init);
  });
}

let startedAt = "";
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
    db.prepare("DELETE FROM takedown_blocklist WHERE created_at >= ?").bind(startedAt),
    db.prepare("DELETE FROM tools WHERE id LIKE 'tool_test%'"),
    db.prepare("DELETE FROM activity_log WHERE at >= ?").bind(startedAt),
    db.prepare("DELETE FROM sessions WHERE owner_id LIKE 'own_test%'"),
    db.prepare("DELETE FROM agents WHERE id LIKE 'agt_test%'"),
    db.prepare("DELETE FROM owners WHERE id LIKE 'own_test%'"),
    db.prepare("DELETE FROM repo_quota"),
  ]);
  await ctx?.dispose();
});

describe("주인 증명·넘겨받기", () => {
  it("확인 파일·DNS는 공개 https 주소에만", () => {
    expect(siteHost("https://Example.com/app")).toBe("example.com");
    expect(siteHost("https://127.0.0.1/")).toBeNull();
    expect(siteHost("https://localhost/")).toBeNull();
    expect(siteHost("http://example.com/")).toBeNull();
  });

  it("확인 파일로 넘겨받기: 주인이 바뀌고, 전 주인에게 알리고, 전 주인 에이전트의 고침은 버린다", async () => {
    const old = await newOwner();
    const agent = await newAgent(old);
    const me = await newOwner();
    const t = await newTool({ owner: old, agentId: agent });
    await addRevision(ctx.env.DB, t.id, { ...t.card, tagline: "A pending change from the old owner's agent here." }, { agent }, "pending", "ok");
    const { token } = await verificationToken(ctx.env.DB, me.id, t.id);
    expect((await verificationToken(ctx.env.DB, me.id, t.id)).token).toBe(token); // 7일 안에는 같은 문자
    stubFetch({ [`https://${t.host}/.well-known/makerindex.txt`]: () => new Response(`# hello\nmakerindex-verify=${token}\n`) });
    const r = await runVerification(ctx.env.DB, ctx.env, me, t.slug, "well_known_file");
    expect(r).toEqual({ ok: true, claimed: true, method: "well_known_file" });
    expect(await toolRow(t.id)).toMatchObject({ owner_id: me.id, ownership: "verified", verify_method: "well_known_file" });
    const pending = await ctx.env.DB.prepare("SELECT COUNT(*) AS n FROM tool_revisions WHERE tool_id = ? AND state = 'pending'").bind(t.id).first<{ n: number }>();
    expect(pending?.n).toBe(0);
    const told = await ctx.env.DB.prepare("SELECT action FROM activity_log WHERE owner_id = ? AND target_id = ?").bind(old.id, t.id).first<{ action: string }>();
    expect(told?.action).toBe("tool.claimed_away");
    // 이제 남이 확인한 도구라 다른 사람은 넘겨받을 수 없다
    const other = await newOwner();
    expect(await runVerification(ctx.env.DB, ctx.env, other, t.slug, "well_known_file")).toMatchObject({ ok: false, code: "verified_other" });
  });

  it("파일이 없거나 줄이 다르면 실패(다시 할 수 있게 그대로)", async () => {
    const me = await newOwner();
    const t = await newTool({ owner: me });
    stubFetch({ [`https://${t.host}/`]: () => new Response("not here", { status: 404 }) });
    expect(await runVerification(ctx.env.DB, ctx.env, me, t.slug, "well_known_file")).toMatchObject({ ok: false, code: "file_missing" });
    stubFetch({ [`https://${t.host}/`]: () => new Response("makerindex-verify=someone-else") });
    expect(await runVerification(ctx.env.DB, ctx.env, me, t.slug, "well_known_file")).toMatchObject({ ok: false, code: "file_no_token" });
    expect((await toolRow(t.id))?.ownership).toBe("unverified");
  });

  it("DNS TXT 기록으로 확인(내 도구 → 주인 확인됨)", async () => {
    const me = await newOwner();
    const t = await newTool({ owner: me });
    const { token } = await verificationToken(ctx.env.DB, me.id, t.id);
    stubFetch({ "https://cloudflare-dns.com/dns-query": () => Response.json({ Answer: [{ type: 16, data: `"makerindex-verify=" "${token}"` }] }) });
    expect(await runVerification(ctx.env.DB, ctx.env, me, t.slug, "dns")).toEqual({ ok: true, claimed: false, method: "dns" });
    expect((await toolRow(t.id))?.verify_method).toBe("dns");
  });

  it("GitHub 저장소: 내 계정(숫자 id)이 주인인 개인 저장소만", async () => {
    const me = await newOwner({ githubId: "777001" });
    const t1 = await newTool({ owner: null, repoUrl: "https://github.com/me-dev/clip" });
    stubFetch({ "https://api.github.com/repos/me-dev/clip": () => Response.json({ owner: { id: 777002, type: "User" } }) });
    expect(await runVerification(ctx.env.DB, ctx.env, me, t1.slug, "github_repo")).toMatchObject({ ok: false, code: "github_not_owner" });
    stubFetch({ "https://api.github.com/repos/me-dev/clip": () => Response.json({ owner: { id: 777001, type: "Organization" } }) });
    expect(await runVerification(ctx.env.DB, ctx.env, me, t1.slug, "github_repo")).toMatchObject({ ok: false, code: "github_not_owner" });
    stubFetch({ "https://api.github.com/repos/me-dev/clip": () => Response.json({ owner: { id: 777001, type: "User" } }) });
    expect(await runVerification(ctx.env.DB, ctx.env, me, t1.slug, "github_repo")).toEqual({ ok: true, claimed: true, method: "github_repo" });
    const t2 = await newTool({ owner: me });
    expect(await runVerification(ctx.env.DB, ctx.env, me, t2.slug, "github_repo")).toMatchObject({ ok: false, code: "no_github_repo" });
  });

  it("메타 태그(12/12): 홈페이지 <head>의 태그로 확인, 표에는 사이트 갈래(well_known_file)로 적고 실제 방법은 기록에", async () => {
    const me = await newOwner();
    const t = await newTool({ owner: me });
    const { token } = await verificationToken(ctx.env.DB, me.id, t.id);
    // 다른 사이트로 넘어가면 인정하지 않는다
    stubFetch({ [`https://${t.host}/`]: () => Object.defineProperty(new Response(`<meta name="makerindex-verify" content="${token}">`), "url", { value: "https://elsewhere.example/" }) });
    expect(await runVerification(ctx.env.DB, ctx.env, me, t.slug, "meta_tag")).toMatchObject({ ok: false, code: "meta_missing" });
    stubFetch({ [`https://${t.host}/`]: () => new Response("<html><head><title>x</title></head></html>") });
    expect(await runVerification(ctx.env.DB, ctx.env, me, t.slug, "meta_tag")).toMatchObject({ ok: false, code: "meta_missing" });
    stubFetch({ [`https://${t.host}/`]: () => new Response(`<html><head><meta content='${token}' NAME=makerindex-verify /></head></html>`) });
    expect(await runVerification(ctx.env.DB, ctx.env, me, t.slug, "meta_tag")).toEqual({ ok: true, claimed: false, method: "well_known_file" });
    expect((await toolRow(t.id))?.verify_method).toBe("well_known_file");
    const log = await ctx.env.DB.prepare("SELECT detail FROM activity_log WHERE target_id = ? AND action = 'tool.verify'").bind(t.id).first<{ detail: string }>();
    expect(JSON.parse(log!.detail)).toMatchObject({ method: "well_known_file", via: "meta_tag" });
  });

  it("메타 태그 읽기: 속성 순서·따옴표 자유, 다른 이름·다른 값은 아님", () => {
    expect(hasMetaToken('<meta name="makerindex-verify" content="mi_v_a">', "mi_v_a")).toBe(true);
    expect(hasMetaToken('<META CONTENT="makerindex-verify=mi_v_a" name="makerindex-verify">', "mi_v_a")).toBe(true);
    expect(hasMetaToken('<meta name="makerindex-verify" content="mi_v_b">', "mi_v_a")).toBe(false);
    expect(hasMetaToken('<meta name="google-site-verification" content="mi_v_a">', "mi_v_a")).toBe(false);
    expect(hasMetaToken("<p>makerindex-verify mi_v_a</p>", "mi_v_a")).toBe(false);
  });

  it("저장소 파일(12/12): 단체 저장소도 기본 브랜치의 .well-known/makerindex.txt로 넘겨받기", async () => {
    const me = await newOwner({ githubId: "778001" });
    const t = await newTool({ owner: null, repoUrl: "https://github.com/some-org/thing", source: "import_github", method: "import" });
    const raw = "https://raw.githubusercontent.com/some-org/thing/HEAD/.well-known/makerindex.txt";
    stubFetch({ [raw]: () => new Response("Not Found", { status: 404 }) });
    expect(await runVerification(ctx.env.DB, ctx.env, me, t.slug, "repo_file")).toMatchObject({ ok: false, code: "repo_file_missing" });
    stubFetch({ [raw]: () => new Response("makerindex-verify=someone-else\n") });
    expect(await runVerification(ctx.env.DB, ctx.env, me, t.slug, "repo_file")).toMatchObject({ ok: false, code: "file_no_token" });
    const { token } = await verificationToken(ctx.env.DB, me.id, t.id);
    stubFetch({ [raw]: () => new Response(`# MakerIndex\nmakerindex-verify=${token}\n`) });
    expect(await runVerification(ctx.env.DB, ctx.env, me, t.slug, "repo_file")).toEqual({ ok: true, claimed: true, method: "github_repo" });
    expect(await toolRow(t.id)).toMatchObject({ owner_id: me.id, ownership: "verified", verify_method: "github_repo" });
    // 저장소가 없는 카드는 이 방법을 못 쓴다
    const bare = await newTool({ owner: me });
    expect(await runVerification(ctx.env.DB, ctx.env, me, bare.slug, "repo_file")).toMatchObject({ ok: false, code: "no_github_repo" });
  });

  it("API: 빈 요청이면 방법 안내, method를 보내면 확인", async () => {
    const me = await newOwner();
    const key = `mi_live_${"V".repeat(8)}${uniq().padEnd(24, "0").slice(0, 24)}`;
    await ctx.env.DB.prepare("INSERT INTO agents (id, owner_id, name, key_hash, key_prefix, created_at) VALUES (?, ?, 'verifier', ?, 'mi_live_V', ?)")
      .bind(`agt_test${uniq()}`, me.id, await sha256Hex(key), nowIso())
      .run();
    const t = await newTool({ owner: null, source: "import_github", method: "import" });
    const call = (body?: unknown) =>
      ctx.fetchApp(`/api/v1/tools/${t.slug}/verify`, { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: body === undefined ? "" : JSON.stringify(body) });
    const info = (await (await call()).json()) as { claim: boolean; methods: { well_known_file: { file_url: string; content: string }; dns: { name: string } } };
    expect(info.claim).toBe(true);
    expect(info.methods.well_known_file.file_url).toBe(`https://${t.host}/.well-known/makerindex.txt`);
    expect(info.methods.dns.name).toBe(`_makerindex.${t.host}`);
    expect((info.methods as unknown as { meta_tag: { tag: string } }).meta_tag.tag).toMatch(/^<meta name="makerindex-verify" content="mi_v_[A-Za-z0-9]{16}">$/);
    stubFetch({ [info.methods.well_known_file.file_url]: () => new Response(info.methods.well_known_file.content) });
    const res = await call({ method: "well_known_file" });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ verified: true, claimed: true });
    expect((await call({ method: "magic" })).status).toBe(400);
  });
});

describe("신고·내림 요청", () => {
  it("가져온(미확인) 도구에 내림 요청 → 바로 숨김, 주인 확인된 도구는 그대로", async () => {
    const t = await newTool({ owner: null, source: "import_github", method: "import" });
    expect(await createReport(ctx.env.DB, { slug: t.slug, kind: "takedown", note: "mine", email: "" }, "k1")).toMatchObject({ ok: false, code: "email_required" });
    const r = await createReport(ctx.env.DB, { slug: t.slug, kind: "takedown", note: "I made this.​", email: "maker@example.com" }, "k1");
    expect(r).toMatchObject({ ok: true, autoHidden: true });
    expect(await toolRow(t.id)).toMatchObject({ status: "hidden", hidden_by: "report" });
    const owner = await newOwner();
    const v = await newTool({ owner, ownership: "verified" });
    expect(await createReport(ctx.env.DB, { slug: v.slug, kind: "takedown", note: "", email: "x@example.com" }, "k1")).toMatchObject({ ok: true, autoHidden: false });
    expect((await toolRow(v.id))?.status).toBe("published");
    // 주인에게는 종류만 알린다
    const told = await ctx.env.DB.prepare("SELECT detail FROM activity_log WHERE owner_id = ? AND action = 'tool.reported'").bind(owner.id).first<{ detail: string }>();
    expect(told?.detail).not.toContain("example.com");
  });

  it("바로 숨기기는 사이트 전체에서 하루 20건까지. 넘으면 접수만 하고 대표가 본다", async () => {
    await ctx.env.DB.prepare("INSERT INTO repo_quota (key, day, count) VALUES ('autohide:all', ?, 20) ON CONFLICT (key, day) DO UPDATE SET count = 20").bind(utcDay()).run();
    const t = await newTool({ owner: null, source: "import_github", method: "import" });
    const r = await createReport(ctx.env.DB, { slug: t.slug, kind: "takedown", note: "", email: "maker@example.com" }, "cap-key");
    expect(r).toMatchObject({ ok: true, autoHidden: false });
    expect((await toolRow(t.id))?.status).toBe("published");
    await ctx.env.DB.prepare("DELETE FROM repo_quota WHERE key = 'autohide:all'").run();
  });

  it("IPv6는 앞 64비트로 묶어 센다(주소를 바꿔 가며 한도를 넘지 못하게)", () => {
    expect(ipBucket("203.0.113.9")).toBe("203.0.113.9");
    expect(ipBucket("2001:db8:1:2:aaaa:bbbb:cccc:dddd")).toBe("2001:db8:1:2::/64");
    expect(ipBucket("2001:0db8:0001:0002::1")).toBe("2001:db8:1:2::/64");
    expect(ipBucket("2001:db8::1")).toBe("2001:db8:0:0::/64");
    expect(ipBucket("::1")).toBe("0:0:0:0::/64");
    expect(ipBucket(undefined)).toBe("unknown");
  });

  it("글 정리·같은 곳에서 하루 5건까지", async () => {
    expect(cleanNote("a‮b\u0000c\r\nd")).toBe("abc\nd");
    const t = await newTool({ owner: null });
    for (let i = 0; i < 5; i++) expect((await createReport(ctx.env.DB, { slug: t.slug, kind: "spam", note: "", email: "" }, "quota-key")).ok).toBe(true);
    expect(await createReport(ctx.env.DB, { slug: t.slug, kind: "spam", note: "", email: "" }, "quota-key")).toMatchObject({ ok: false, code: "too_many_reports" });
  });

  it("API: 키 없이 접수", async () => {
    const t = await newTool({ owner: null });
    const send = (body: unknown) => ctx.fetchApp("/api/v1/reports", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.9" }, body: JSON.stringify(body) });
    const res = await send({ tool: t.slug, kind: "wrong_info", note: "Price is wrong." });
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ status: "open", auto_hidden: false });
    expect((await send({ tool: t.slug, kind: "bad" })).status).toBe(400);
    expect((await send({ tool: "no-such-tool", kind: "spam" })).status).toBe(404);
    // 다른 사이트가 사전 확인 없이 보낼 수 있는 형식(text/plain에 글자만 덧붙인 것)은 받지 않는다
    const sneaky = await ctx.fetchApp("/api/v1/reports", { method: "POST", headers: { "content-type": "text/plain; x=application/json", "cf-connecting-ip": "203.0.113.9" }, body: JSON.stringify({ tool: t.slug, kind: "spam" }) });
    expect(sneaky.status).toBe(415);
  });
});

describe("대표 관리", () => {
  it("신고: 문제없음이면 다시 보이기, 내림 확정이면 지우고 가져온 링크는 막기", async () => {
    const admin = await newOwner({ admin: true });
    const t = await newTool({ owner: null, source: "import_github", method: "import" });
    const r1 = await createReport(ctx.env.DB, { slug: t.slug, kind: "takedown", note: "", email: "a@example.com" }, "adm1");
    if (!r1.ok) throw new Error();
    const overview = await adminOverview(ctx.env.DB);
    expect(overview.reports.some((r) => r.id === r1.id && r.auto_hidden === 1)).toBe(true);
    expect(await resolveReport(ctx.env.DB, admin, r1.id, "dismiss")).toBe(true);
    expect(await toolRow(t.id)).toMatchObject({ status: "published", hidden_by: null });
    expect(await resolveReport(ctx.env.DB, admin, r1.id, "dismiss")).toBe(false); // 이미 닫힘

    const r2 = await createReport(ctx.env.DB, { slug: t.slug, kind: "malware", note: "", email: "" }, "adm1");
    if (!r2.ok) throw new Error();
    expect(await resolveReport(ctx.env.DB, admin, r2.id, "remove")).toBe(true);
    expect((await toolRow(t.id))?.status).toBe("removed");
    const blocked = await ctx.env.DB.prepare("SELECT reason FROM takedown_blocklist WHERE url_norm = ?").bind(`${t.host}`).first<{ reason: string }>();
    expect(blocked?.reason).toMatch(/^R-/);
  });

  it("AI 보류: 원래 자동 공개였을 글은 공개, 아니면 주인 승인 대기로", async () => {
    const admin = await newOwner({ admin: true });
    const owner = await newOwner();
    const trusted = await newAgent(owner, 3);
    const fresh = await newAgent(owner, 0);
    const a = await newTool({ owner, agentId: trusted, status: "pending", review: "hold" });
    const b = await newTool({ owner, agentId: fresh, status: "pending", review: "hold" });
    const held = (await adminOverview(ctx.env.DB)).held.map((h) => h.tool_id);
    expect(held).toEqual(expect.arrayContaining([a.id, b.id]));
    expect(await pendingTools(ctx.env.DB, owner.id)).toHaveLength(0); // 보류 중엔 주인에게도 안 보인다
    await decideHeld(ctx.env.DB, admin, a.id, null, "approve");
    await decideHeld(ctx.env.DB, admin, b.id, null, "approve");
    expect(await toolRow(a.id)).toMatchObject({ status: "published", review_state: "ok" });
    expect(await toolRow(b.id)).toMatchObject({ status: "pending", review_state: "ok" });
    expect((await pendingTools(ctx.env.DB, owner.id)).map((p) => p.id)).toContain(b.id);

    const c = await newTool({ owner, agentId: trusted, status: "pending", review: "hold" });
    await decideHeld(ctx.env.DB, admin, c.id, null, "reject");
    expect((await toolRow(c.id))?.status).toBe("removed");

    // 고친 글 보류 → 통과하면 바로 바뀐다(믿는 에이전트)
    await addRevision(ctx.env.DB, a.id, { ...a.card, tagline: "A held change that the admin lets through now." }, { agent: trusted }, "pending", "hold");
    const rev = (await adminOverview(ctx.env.DB)).held.find((h) => h.tool_id === a.id && h.type === "edit")?.rev;
    expect(rev).toBe(2);
    expect(await decideHeld(ctx.env.DB, admin, a.id, rev!, "approve")).toBe(true);
    expect((await toolRow(a.id))?.tagline).toBe("A held change that the admin lets through now.");
  });

  it("정지: 공개 도구를 숨기고 로그인을 끊는다, 풀면 되돌린다. 대표 자신은 정지 못 함", async () => {
    const admin = await newOwner({ admin: true });
    const owner = await newOwner();
    const t = await newTool({ owner });
    const own = await newTool({ owner, status: "hidden" });
    await ctx.env.DB.prepare("UPDATE tools SET hidden_by = 'owner' WHERE id = ?").bind(own.id).run();
    await createSession(ctx.env.DB, owner.id, "github");
    expect(await suspendOwner(ctx.env.DB, admin, admin.id, "self")).toBe(false);
    expect(await suspendOwner(ctx.env.DB, admin, owner.id, "spam reports")).toBe(true);
    expect(await toolRow(t.id)).toMatchObject({ status: "hidden", hidden_by: "admin" });
    const sessions = await ctx.env.DB.prepare("SELECT COUNT(*) AS n FROM sessions WHERE owner_id = ?").bind(owner.id).first<{ n: number }>();
    expect(sessions?.n).toBe(0);
    expect((await adminOverview(ctx.env.DB)).suspended.map((s) => s.id)).toContain(owner.id);
    expect(await unsuspendOwner(ctx.env.DB, admin, owner.id)).toBe(true);
    expect((await toolRow(t.id))?.status).toBe("published");
    expect((await toolRow(own.id))?.status).toBe("hidden"); // 주인이 숨긴 것은 그대로
  });
});

describe("주인의 도구 관리", () => {
  it("직접 고치기 → 새 판, 이력에 바뀐 칸, 예전 판으로 되돌리기", async () => {
    const owner = await newOwner();
    const t = await newTool({ owner });
    const form = { ...t.card, platforms: "windows, macos", languages: "en", tags: "clipboard", tagline: "Remembers what you copied so you can paste it again later.", open_source: "" } as Record<string, unknown>;
    expect(await ownerSaveCard(ctx.env.DB, owner, t.slug, form, allow)).toEqual({ ok: true, state: "saved" });
    expect((await toolRow(t.id))?.tagline).toBe("Remembers what you copied so you can paste it again later.");
    expect(await ownerSaveCard(ctx.env.DB, owner, t.slug, form, allow)).toEqual({ ok: true, state: "unchanged" });
    expect(await ownerSaveCard(ctx.env.DB, owner, t.slug, { ...form, tagline: "short" }, allow)).toMatchObject({ ok: false, code: "invalid_card" });

    const tool = await ownerToolBySlug(ctx.env.DB, owner.id, t.slug);
    const revs = await toolRevisions(ctx.env.DB, tool!);
    expect(revs.map((r) => r.rev)).toEqual([2, 1]);
    expect(revs[0]).toMatchObject({ current: true, revertible: false, by: { kind: "owner" } });
    expect(revs[0]!.changed).toEqual(expect.arrayContaining(["tagline", "platforms"]));
    expect(revs[1]).toMatchObject({ current: false, revertible: true });

    expect(await revertTo(ctx.env.DB, owner, t.slug, 1)).toBe(true);
    expect((await toolRow(t.id))?.tagline).toBe(t.card.tagline);
    const after = await toolRevisions(ctx.env.DB, (await ownerToolBySlug(ctx.env.DB, owner.id, t.slug))!);
    expect(after[0]).toMatchObject({ rev: 3, current: true, revertedFrom: 1, by: { kind: "revert" } });
    // 남의 도구는 못 고친다
    const other = await newOwner();
    expect(await ownerSaveCard(ctx.env.DB, other, t.slug, form, allow)).toMatchObject({ ok: false, code: "not_found" });
  });

  it("사이트로 확인한 카드의 대표 링크를 다른 사이트로 바꾸면 「소유자 확인됨」이 내려간다(같은 사이트 안의 주소는 그대로)", async () => {
    const owner = await newOwner();
    const t = await newTool({ owner, ownership: "verified" });
    await ctx.env.DB.prepare("UPDATE tools SET verify_method = 'dns' WHERE id = ?").bind(t.id).run();
    const form = { ...t.card, platforms: "", languages: "", tags: "", open_source: "" } as Record<string, unknown>;
    expect(await ownerSaveCard(ctx.env.DB, owner, t.slug, { ...form, url: `https://www.${t.host}/pricing` }, allow)).toEqual({ ok: true, state: "saved" });
    expect(await toolRow(t.id)).toMatchObject({ ownership: "verified", verify_method: "dns" });
    expect(await ownerSaveCard(ctx.env.DB, owner, t.slug, { ...form, url: `https://other-${t.host}/` }, allow)).toEqual({ ok: true, state: "saved" });
    expect(await toolRow(t.id)).toMatchObject({ ownership: "unverified", verify_method: null, owner_id: owner.id });
    const log = await ctx.env.DB.prepare("SELECT detail FROM activity_log WHERE target_id = ? AND action = 'tool.verify_dropped'").bind(t.id).first<{ detail: string }>();
    expect(log?.detail).toContain("url_host_changed");
  });

  it("보류된 직접 고침은 대표 대기, 저장소 도구는 저장소에서 고친다", async () => {
    const owner = await newOwner();
    const t = await newTool({ owner });
    const form = { ...t.card, platforms: "", languages: "", tags: "", tagline: "A change that the AI judges did not agree on here." } as Record<string, unknown>;
    expect(await ownerSaveCard(ctx.env.DB, owner, t.slug, form, holdIt)).toEqual({ ok: true, state: "held_for_review" });
    expect((await toolRow(t.id))?.tagline).toBe(t.card.tagline);
    const repo = await newTool({ owner, method: "repo", source: "repo", githubRepo: "me/repo" });
    expect(await ownerSaveCard(ctx.env.DB, owner, repo.slug, form, allow)).toMatchObject({ ok: false, code: "managed_by_repo" });
  });

  it("내리기·다시 올리기. 신고로 숨긴 것은 주인이 못 푼다", async () => {
    const owner = await newOwner();
    const t = await newTool({ owner });
    expect(await ownerHide(ctx.env.DB, owner, t.slug)).toBe(true);
    expect(await toolRow(t.id)).toMatchObject({ status: "hidden", hidden_by: "owner" });
    expect(await ownerUnhide(ctx.env.DB, owner, t.slug)).toBe(true);
    expect((await toolRow(t.id))?.status).toBe("published");
    await ctx.env.DB.prepare("UPDATE tools SET status = 'hidden', hidden_by = 'report' WHERE id = ?").bind(t.id).run();
    expect(await ownerUnhide(ctx.env.DB, owner, t.slug)).toBe(false);
  });
});
