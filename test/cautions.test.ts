// 주의·경고 표시(12/11 대표 결정, migrations/0015, 시안 design/mockup-v1/Cautions.dc.html)
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AI_REPORT_PREFIX, adminSetCautions, checkCautions } from "../src/db/cautions";
import { cautionTopics, cautionsOf } from "../src/lib/cautions";
import type { AiBinding } from "../src/lib/review";
import { startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
const U = Date.now().toString(36);
const slug = (k: string) => `caut-${U}-${k}`;

// 가짜 판정기: 이름으로 답을 고른다. 두 판정기(모델)가 다르게 답하는 경우도 만든다
let calls = 0;
const ai: AiBinding = {
  async run(model: string, input: unknown) {
    calls++;
    const text = JSON.stringify(input);
    const first = model.includes("llama");
    if (text.includes("Cautdl")) return { response: '{"topics":["copyright"],"not_allowed":[]}' };
    if (text.includes("Cautbot")) return { response: first ? '{"topics":["money","unknown_topic"],"not_allowed":[]}' : '{"topics":[],"not_allowed":[]}' };
    if (text.includes("Cautscam")) return { response: '{"topics":[],"not_allowed":["scam","made_up"]}' };
    if (text.includes("Cautbroken")) throw new Error("down");
    return { response: '{"topics":[],"not_allowed":[]}' };
  },
};

async function addTool(k: string, name: string) {
  await ctx.env.DB.prepare(
    `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, status, publish_method, source,
       created_at, updated_at, published_at)
     VALUES (?, ?, ?, 'Caution label test tool for the test suite.', 'Does one thing for the caution label test.', 'People who run the test suite.',
       'app', ?, ?, 'free', 'published', 'key', 'agent', datetime('now'), datetime('now'), datetime('now'))`,
  )
    .bind(`tool_caut${U}${k}`, slug(k), `${name} ${U}`, `https://${slug(k)}.example.com/`, `${slug(k)}.example.com`)
    .run();
}
const row = (k: string) =>
  ctx.env.DB.prepare("SELECT cautions, caution_by, caution_checked_at FROM tools WHERE slug = ?").bind(slug(k)).first<{ cautions: string | null; caution_by: string | null; caution_checked_at: string | null }>();

beforeAll(async () => {
  ctx = await startApp();
  // 다른 시험이 남긴 도구가 먼저 뽑히지 않게
  await ctx.env.DB.prepare("UPDATE tools SET caution_checked_at = '9999-12-31T00:00:00.000Z' WHERE id NOT LIKE ?").bind(`tool_caut${U}%`).run();
  await addTool("dl", "Cautdl");
  await addTool("bot", "Cautbot");
  await addTool("scam", "Cautscam");
  await addTool("plain", "Cautplain");
});
afterAll(async () => {
  const db = ctx.env.DB;
  await db.batch([
    db.prepare("DELETE FROM reports WHERE tool_id LIKE ?").bind(`tool_caut${U}%`),
    db.prepare("DELETE FROM tools WHERE id LIKE ?").bind(`tool_caut${U}%`),
  ]);
  await ctx.dispose();
});

describe("표시 규칙", () => {
  it("저장된 값 읽기: 모르는 주제는 버리고, 경고가 먼저, 경고에만 「꼭 전하라」", () => {
    expect(cautionTopics('["copyright","money","nope","copyright"]')).toEqual(["money", "copyright"]);
    expect(cautionTopics("not json")).toEqual([]);
    expect(cautionTopics(null)).toEqual([]);
    const c = cautionsOf('["security","hacking"]');
    expect(c.map((x) => [x.level, x.topic])).toEqual([["warning", "hacking"], ["caution", "security"]]);
    expect(c[0]?.tell_user).toBeTruthy();
    expect(c[1]?.tell_user).toBeUndefined();
  });
  it("개인정보(12/12 대표: 사람 찾기 도구에 주의 표시)", () => {
    const p = cautionsOf('["privacy"]');
    expect(p).toEqual([{ level: "caution", topic: "privacy", note: expect.stringContaining("privacy") }]);
  });
});

describe("AI 점검", () => {
  it("판정기 둘 중 하나라도 붙이면 붙이고, 「안 올림」은 관리자 신고함으로(한 번만)", async () => {
    calls = 0;
    const r = await checkCautions(ctx.env.DB, { ai, perRun: 10 });
    expect(r).toMatchObject({ checked: 4, labelled: 2, flagged: 1, failed: 0 });
    expect(calls).toBe(8); // 도구마다 판정기 2번
    expect((await row("dl"))?.cautions).toBe('["copyright"]');
    expect((await row("bot"))?.cautions).toBe('["money"]');
    expect((await row("plain"))?.cautions).toBe("[]");
    const rep = await ctx.env.DB.prepare("SELECT kind, note, status FROM reports WHERE tool_id = ?").bind(`tool_caut${U}scam`).all<{ kind: string; note: string; status: string }>();
    expect(rep.results).toEqual([{ kind: "other", note: `${AI_REPORT_PREFIX} scam`, status: "open" }]);

    // 바뀐 게 없으면 다시 보지 않음
    calls = 0;
    expect((await checkCautions(ctx.env.DB, { ai, perRun: 10 })).checked).toBe(0);
    expect(calls).toBe(0);
  });

  it("카드가 바뀌면 다시 검사, 신고는 열려 있으면 또 올리지 않음", async () => {
    await ctx.env.DB.prepare("UPDATE tools SET updated_at = '9999-01-01T00:00:00.000Z' WHERE slug = ?").bind(slug("scam")).run();
    const r = await checkCautions(ctx.env.DB, { ai, perRun: 10 });
    expect(r.checked).toBe(1);
    expect(r.flagged).toBe(0);
  });

  it("관리자가 지우면 AI가 다시 붙이지 않고, 다시 맡기면 다음에 검사", async () => {
    expect(await adminSetCautions(ctx.env.DB, slug("dl"), "clear")).toBe(true);
    await ctx.env.DB.prepare("UPDATE tools SET updated_at = '9999-01-01T00:00:00.000Z' WHERE slug = ?").bind(slug("dl")).run();
    await checkCautions(ctx.env.DB, { ai, perRun: 10 });
    expect(await row("dl")).toMatchObject({ cautions: "[]", caution_by: "admin" });

    await adminSetCautions(ctx.env.DB, slug("dl"), "recheck");
    await checkCautions(ctx.env.DB, { ai, perRun: 10 });
    expect(await row("dl")).toMatchObject({ cautions: '["copyright"]', caution_by: "ai" });
  });

  it("판정기가 둘 다 실패하면 표시를 바꾸지 않고 다음에 다시", async () => {
    await addTool("broken", "Cautbroken");
    const r = await checkCautions(ctx.env.DB, { ai, perRun: 10 });
    expect(r.failed).toBe(1);
    expect((await row("broken"))?.caution_checked_at).toBeNull();
  });

  it("AI가 없으면(내 PC) 하지 않는다", async () => {
    expect((await checkCautions(ctx.env.DB, {})).stopped).toBe("no_ai");
  });
});

describe("보이는 곳", () => {
  it("도구 페이지: 주의는 한 줄 안내, 경고는 경고 상자와 「경고를 읽었어요」 단추", async () => {
    const dl = await (await ctx.fetchApp(`/ko/tools/${slug("dl")}`)).text();
    expect(dl).toContain("주의 · 저작권");
    expect(dl).toContain("권리가 있는 콘텐츠에만");
    expect(dl).not.toContain("경고를 읽었어요");
    const bot = await (await ctx.fetchApp(`/ko/tools/${slug("bot")}`)).text();
    expect(bot).toContain("danger-note");
    expect(bot).toContain("경고 · 돈을 잃을 수 있음");
    expect(bot).toContain("경고를 읽었어요 · 사이트 열기");
    const plain = await (await ctx.fetchApp(`/ko/tools/${slug("plain")}`)).text();
    expect(plain).not.toContain("class=\"cautions\"");
  });

  it("목록 카드에 표시", async () => {
    const list = await (await ctx.fetchApp(`/ko/tools?q=${encodeURIComponent(`Cautbot ${U}`)}`)).text();
    expect(list).toContain("badge-danger");
  });

  it("API·MCP: 짧은 카드와 전체 카드에 cautions, 경고에는 tell_user", async () => {
    const full = (await (await ctx.fetchApp(`/api/v1/tools/${slug("bot")}`)).json()) as { tool: { cautions: { level: string; topic: string; tell_user?: string }[] } };
    expect(full.tool.cautions).toEqual([expect.objectContaining({ level: "warning", topic: "money", tell_user: expect.any(String) })]);
    const search = (await (await ctx.fetchApp(`/api/v1/tools?q=${encodeURIComponent(`Cautdl ${U}`)}`)).json()) as { tools: { slug: string; cautions?: unknown[] }[] };
    expect(search.tools.find((x) => x.slug === slug("dl"))?.cautions).toHaveLength(1);
    const plain = (await (await ctx.fetchApp(`/api/v1/tools?q=${encodeURIComponent(`Cautplain ${U}`)}`)).json()) as { tools: { slug: string; cautions?: unknown[] }[] };
    expect(plain.tools.find((x) => x.slug === slug("plain"))).not.toHaveProperty("cautions");
  });

  it("이의 제기: 신고 화면에 머리말을 미리 넣음", async () => {
    const page = await (await ctx.fetchApp(`/ko/report?tool=${slug("dl")}&kind=wrong_info&caution=1`)).text();
    expect(page).toContain("[주의 표시 이의]");
  });
});
