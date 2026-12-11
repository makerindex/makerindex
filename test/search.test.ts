// 검색 정확도: 흔한 낱말 하나만 겹친 도구는 결과에 넣지 않는다(12/10 claude.ai 실험에서 찾은 문제)
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ftsTerms, searchTools } from "../src/db/tools";
import { nowIso } from "../src/lib/time";
import { startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
const U = Date.now().toString(36);

beforeAll(async () => {
  ctx = await startApp();
  const now = nowIso();
  await ctx.env.DB.prepare(
    `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, tags, status, publish_method, source,
       created_at, updated_at, published_at)
     VALUES (?, ?, ?, ?, ?, ?, 'app', ?, ?, 'free', '["monitoring","ai-agents"]', 'published', 'key', 'agent', ?, ?, ?)`,
  )
    .bind(
      `tool_srch${U}`,
      `srch-${U}`,
      `Quokkawatch${U}`,
      "Phone alerts when AI sessions on your Windows PC stop or the PC sleeps.",
      "Watches the Claude desktop apps and local AI servers. Sends alerts to your phone and restarts stalled sessions.",
      "People who leave long-running AI coding sessions on a Windows PC.",
      `https://srch-${U}.example.com/`,
      `srch-${U}.example.com`,
      now,
      now,
      now,
    )
    .run();
});

afterAll(async () => {
  await ctx?.dispose();
});

const slugs = async (q: string) => (await searchTools(ctx.env.DB, { q, limit: 50 })).tools.map((t) => t.slug);

describe("ftsTerms", () => {
  it("흔한 낱말은 빼고, 낱말 수에 따라 필요한 개수를 정한다", () => {
    expect(ftsTerms("note taking app")).toMatchObject({ terms: ['"note"*', '"taking"*'], need: 2 });
    expect(ftsTerms("Recommend a good tool for obsidian")).toMatchObject({ terms: ['"obsidian"*'], need: 1 });
    expect(ftsTerms("alert when my ai coding session stops on windows")?.need).toBe(3); // 6개 → 40% 올림
    expect(ftsTerms("tools")).toMatchObject({ terms: ['"tools"*'], need: 1 }); // 흔한 낱말뿐이면 그대로
    expect(ftsTerms("!!! ?")).toBeNull();
  });
  it("종류 낱말(mcp·server 등)이 섞이면, 종류 낱말이 아닌 낱말도 따로 맞아야 한다", () => {
    expect(ftsTerms("postgres mcp server")).toMatchObject({ need: 2, must: { terms: ['"postgres"*'], need: 1 } });
    expect(ftsTerms("github pr review bot")).toMatchObject({ need: 2, must: { terms: ['"github"*', '"pr"*', '"review"*'], need: 2 } });
    // 종류 낱말뿐이거나 하나도 없으면 따로 보지 않는다
    expect(ftsTerms("mcp server")?.must).toBeUndefined();
    expect(ftsTerms("uptime monitoring")?.must).toBeUndefined();
  });
});

describe("searchTools", () => {
  it("낱말 하나만 겹친 엉뚱한 질문에는 나오지 않는다", async () => {
    for (const q of ["note taking app", "daily morning summary of unread emails", "obsidian notes mcp server"]) {
      expect(await slugs(q), q).not.toContain(`srch-${U}`);
    }
  });

  it("종류 낱말(mcp·server)만 겹친 도구는 나오지 않는다", async () => {
    // 예시 데이터의 sheet-sync는 「MCP server」이지만 Postgres와는 상관없다
    expect(await slugs("postgres mcp server")).not.toContain("sheet-sync");
    expect(await slugs("spreadsheet mcp server")).toContain("sheet-sync");
    expect(await slugs("mcp server")).toContain("sheet-sync");
  });

  it("뜻이 맞는 질문에는 나온다", async () => {
    for (const q of [
      "alert when my AI coding session stops on Windows",
      "restart stalled AI sessions",
      "pc alert ai session",
      `quokkawatch${U}`,
      "Recommend a tool that sends phone alerts when my PC sleeps",
    ]) {
      expect(await slugs(q), q).toContain(`srch-${U}`);
    }
  });
});

describe("검색 순서: 관련도가 비슷하면 주인 확인 먼저(12/11 대표 3-A)", () => {
  const W = `glimmet${U}`;
  const add = async (slug: string, tagline: string, what: string, ownership: "verified" | "unverified") => {
    const now = nowIso();
    await ctx.env.DB.prepare(
      `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, tags, status, publish_method, source,
         ownership, created_at, updated_at, published_at)
       VALUES (?, ?, ?, ?, ?, 'Developers.', 'app', ?, ?, 'free', '[]', 'published', 'key', 'agent', ?, ?, ?, ?)`,
    )
      .bind(`tool_${slug}`, slug, slug, tagline, what, `https://${slug}.example.com/`, `${slug}.example.com`, ownership, now, now, now)
      .run();
  };

  beforeAll(async () => {
    // 거의 같은 두 카드: 주인 미확인 쪽이 조금 짧아 bm25로는 살짝 앞선다
    await add(`ord-a-${U}`, `${W} keeps your notes in sync.`, "Syncs notes between devices.", "unverified");
    await add(`ord-b-${U}`, `${W} keeps your notes in sync across all devices.`, "Syncs notes between devices quickly.", "verified");
    // 훨씬 잘 맞는 주인 미확인 카드와, 겨우 걸리는 주인 확인 카드
    await add(`ord-c-${U}`, `${W} ${W} ${W}: the ${W} sync tool.`, `${W} syncs files. ${W} is fast.`, "unverified");
    await add(
      `ord-d-${U}`,
      "A large general-purpose workspace for teams with chat, docs, calendars, boards, wikis, tasks and reports.",
      `Many integrations, including one for ${W}, plus dozens of others for storage, email, billing and analytics.`,
      "verified",
    );
  });

  it("비슷한 두 카드 중에는 주인 확인된 쪽이 앞에 온다", async () => {
    const order = await slugs(W);
    expect(order.indexOf(`ord-b-${U}`)).toBeLessThan(order.indexOf(`ord-a-${U}`));
  });

  it("훨씬 덜 맞는 카드는 주인 확인만으로 앞서지 않고, 숨기는 카드도 없다", async () => {
    const order = await slugs(W);
    expect(order[0]).toBe(`ord-c-${U}`);
    expect(order.indexOf(`ord-d-${U}`)).toBeGreaterThan(order.indexOf(`ord-a-${U}`));
    expect(order).toHaveLength(4);
  });
});
