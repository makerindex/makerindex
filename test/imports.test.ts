// 공개 목록 가져오기(PLAN.md 10장): MCP 레지스트리 → 거르기 → AI 요약 → 검수 → 「주인 미확인」으로 공개
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { REGISTRY, importFromRegistry, installLine, parseSummary } from "../src/db/imports";
import type { AiBinding, ReviewResult } from "../src/lib/review";
import { startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
const U = Date.now().toString(36);
const META = "io.modelcontextprotocol.registry/official";

function entry(name: string, over: Record<string, unknown> = {}, meta: Record<string, unknown> = {}) {
  return {
    server: {
      name: `io.example-${U}/${name}`,
      title: `Imp ${name} ${U}`,
      description: `Lets an AI assistant read and search ${name} records stored in a small company database.`,
      version: "1.0.0",
      websiteUrl: `https://imp-${name}-${U}.example.com/`,
      remotes: [{ type: "streamable-http", url: `https://imp-${name}-${U}.example.com/mcp` }],
      ...over,
    },
    _meta: { [META]: { status: "active", isLatest: true, ...meta } },
  };
}

let pages: Record<string, unknown>[] = [];
let calls: string[] = [];
const fetcher = async (url: string) => {
  calls.push(url);
  if (url.startsWith(REGISTRY)) return new Response(JSON.stringify(pages.shift() ?? { servers: [], metadata: {} }), { status: 200 });
  return new Response(null, { status: url.includes("-dead-") ? 404 : 200 });
};

let aiCalls = 0;
const ai: AiBinding = {
  async run(_model: string, input: unknown) {
    aiCalls++;
    const data = JSON.stringify(input);
    const name = (data.match(/title: (Imp \w+ \w+)/) ?? [])[1] ?? "Imp tool";
    return {
      response: JSON.stringify({
        name,
        tagline: "Lets an AI assistant search records in a company database.",
        what_it_does: "Connects an AI assistant to a company database so it can look up and search stored records on request.",
        who_for: "People who keep customer records in a small database.",
        tags: ["databases", "MCP", "search"],
      }),
    };
  },
};
const review = async (card: { name: string }): Promise<ReviewResult> => ({ verdict: card.name.includes("holdme") ? "hold" : "allow", codes: [], judges: 2 });

const tool = (key: string) =>
  ctx.env.DB.prepare("SELECT slug, status, ownership, source, source_url, mcp_url, install, tags, owner_id, link_ok_at, publish_method FROM tools WHERE import_key = ?")
    .bind(`mcp:io.example-${U}/${key}`)
    .first<Record<string, string | null>>();

beforeAll(async () => {
  ctx = await startApp();
  await ctx.env.DB.batch([ctx.env.DB.prepare("DELETE FROM import_state"), ctx.env.DB.prepare("DELETE FROM import_skips")]);
});
afterAll(async () => {
  const db = ctx.env.DB;
  await db.batch([
    db.prepare("DELETE FROM tool_revisions WHERE tool_id IN (SELECT id FROM tools WHERE import_key LIKE ?)").bind(`mcp:io.example-${U}/%`),
    db.prepare("DELETE FROM tools WHERE import_key LIKE ?").bind(`mcp:io.example-${U}/%`),
    db.prepare("DELETE FROM import_state"),
    db.prepare("DELETE FROM import_skips"),
    db.prepare("DELETE FROM activity_log WHERE action = 'import.run'"),
  ]);
  await ctx?.dispose();
});

describe("레지스트리 가져오기", () => {
  it("최신판·active·열리는 링크·검수 통과만 「주인 미확인」으로 공개", async () => {
    pages = [
      {
        servers: [
          entry("good"),
          entry("old", { version: "0.9.0" }, { isLatest: false }),
          entry("nolink", { websiteUrl: undefined, remotes: [] }),
          entry("short", { description: "Too short." }),
          entry("dead", { websiteUrl: `https://imp-x-dead-${U}.example.com/` }),
          entry("holdme", { title: `Imp holdme ${U}` }),
          entry("pkg", { websiteUrl: undefined, remotes: [], repository: { url: `https://github.com/example-${U}/pkg` }, packages: [{ registryType: "npm", identifier: `@example-${U}/pkg-mcp` }] }),
        ],
        metadata: {},
      },
    ];
    const r = await importFromRegistry(ctx.env.DB, { ai, review, fetcher });
    expect(r.added).toBe(2);
    expect(r.skipped).toMatchObject({ no_link: 1, short: 1, link_dead: 1, review_hold: 1 });

    const good = await tool("good");
    expect(good).toMatchObject({ status: "published", ownership: "unverified", source: "import_mcp_registry", publish_method: "import", owner_id: null });
    expect(good?.source_url).toBe(`${REGISTRY}/${encodeURIComponent(`io.example-${U}/good`)}/versions/latest`);
    expect(good?.mcp_url).toBe(`https://imp-good-${U}.example.com/mcp`);
    expect(JSON.parse(good?.tags ?? "[]")).toEqual(["databases", "search"]); // 「mcp」 같은 뻔한 태그는 뺀다
    expect(good?.link_ok_at).not.toBeNull();
    const pkg = await tool("pkg");
    expect(pkg?.install).toBe(`npx -y @example-${U}/pkg-mcp`);
    expect(await tool("old")).toBeNull();
    expect(await tool("holdme")).toBeNull();

    // 끝까지 읽었으면 다음부터는 바뀐 것만
    const st = await ctx.env.DB.prepare("SELECT cursor, since FROM import_state").first<{ cursor: string | null; since: string | null }>();
    expect(st?.cursor).toBeNull();
    expect(st?.since).not.toBeNull();

    // 공개 페이지에 「MCP 목록에서 가져옴」과 AI 요약 안내로(「주인 미확인」 표시는 12/11에 뺌)
    const page = await (await ctx.fetchApp(`/ko/tools/${good?.slug}`)).text();
    expect(page).not.toContain("주인 미확인");
    expect(page).not.toContain("주인 확인됨");
    expect(page).toContain("MCP 목록에서 가져옴");
    expect(page).toContain("공개 목록에서 가져와 AI가 요약한 정보예요");
  });

  it("같은 판을 다시 받으면 이미 본 것은 건너뛰고(AI를 다시 쓰지 않음), 바뀐 것만 받을 때 updated_since를 붙인다", async () => {
    calls = [];
    aiCalls = 0;
    pages = [{ servers: [entry("good"), entry("dead", { websiteUrl: `https://imp-x-dead-${U}.example.com/` }), entry("holdme", { title: `Imp holdme ${U}` })], metadata: {} }];
    const r = await importFromRegistry(ctx.env.DB, { ai, review, fetcher });
    expect(r.added).toBe(0);
    expect(aiCalls).toBe(0);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toContain("updated_since=");
  });

  it("한 번에 올리는 수와 하루 한도를 지킨다", async () => {
    pages = [{ servers: ["c1", "c2", "c3"].map((n) => entry(n)), metadata: { nextCursor: "next-page" } }];
    const r = await importFromRegistry(ctx.env.DB, { ai, review, fetcher, perRun: 2 });
    expect(r.added).toBe(2);
    // 페이지를 다 못 봤으니 다음 페이지로 넘어가지 않는다
    const st = await ctx.env.DB.prepare("SELECT cursor FROM import_state").first<{ cursor: string | null }>();
    expect(st?.cursor).toBeNull();
    const capped = await importFromRegistry(ctx.env.DB, { ai, review, fetcher, dailyMax: 1 });
    expect(capped.stopped).toBe("daily_limit");
  });

  it("레지스트리에서 지워지면 주인 없는 사본은 내리고, 내린 것은 다시 가져오지 않는다", async () => {
    pages = [{ servers: [entry("good", {}, { status: "deleted" })], metadata: {} }];
    const r = await importFromRegistry(ctx.env.DB, { ai, review, fetcher });
    expect(r.removed).toBe(1);
    expect((await tool("good"))?.status).toBe("removed");

    pages = [{ servers: [entry("good", { version: "2.0.0" })], metadata: {} }];
    const again = await importFromRegistry(ctx.env.DB, { ai, review, fetcher });
    expect(again.added).toBe(0);
    expect((await tool("good"))?.status).toBe("removed");
  });

  it("AI가 없으면(내 PC) 돌리지 않는다", async () => {
    expect((await importFromRegistry(ctx.env.DB, { review, fetcher })).stopped).toBe("no_ai");
  });
});

describe("요약·설치 한 줄", () => {
  it("요약은 길이·광고 문구·링크를 거른다", () => {
    const ok = { name: "Notes", tagline: "Lets an AI assistant read your notes.", what_it_does: "Connects an AI assistant to a notes app so it can read, search and summarize notes stored in one place.", who_for: "People who keep notes in one app.", tags: ["notes"] };
    expect(parseSummary({ response: JSON.stringify(ok) })).toMatchObject({ name: "Notes" });
    expect(parseSummary({ response: JSON.stringify({ ...ok, tagline: "The best notes server for every AI." }) })).toBeNull();
    expect(parseSummary({ response: JSON.stringify({ ...ok, what_it_does: "See https://x.example.com for a full list of what it can do." }) })).toBeNull();
    expect(parseSummary({ response: '{"skip":true}' })).toBeNull();
    expect(parseSummary("no json")).toBeNull();
  });

  it("「It …」은 이름으로 시작, 연결 방법 문장은 빼고, 너무 짧으면 건너뜀", () => {
    const base = { name: "tide", tagline: "Lets an AI assistant access Sui blockchain data.", who_for: "People who need Sui blockchain data.", tags: [] };
    const s = parseSummary({
      response: JSON.stringify({ ...base, what_it_does: "It provides Sui blockchain data in plain English, including transactions, wallets and balances. The data can be queried with SQL. It connects as a remote server." }),
    });
    expect(s?.what_it_does).toBe("tide provides Sui blockchain data in plain English, including transactions, wallets and balances. The data can be queried with SQL.");
    // 「It provides AI lessons with human and agent views. The lessons are fact-checked.」 같은 짧은 글(100자 미만)
    expect(parseSummary({ response: JSON.stringify({ ...base, what_it_does: "It provides AI lessons with human and agent views. The lessons are fact-checked." }) })).toBeNull();
  });

  it("지역·종류만 되풀이하는 채움 문장은 빼고, 빼서 짧아지면 건너뜀(12/11 점검)", () => {
    const base = { name: "Data Dubai", tagline: "Lets an AI assistant look up Dubai property prices.", who_for: "People who need Dubai real estate statistics.", tags: [] };
    const s = parseSummary({
      response: JSON.stringify({ ...base, what_it_does: "Data Dubai provides Dubai property prices, sales, rents, yields and projects data. It reads DLD registered transactions and lists each source. The data is specific to Dubai real estate." }),
    });
    expect(s?.what_it_does).toBe("Data Dubai provides Dubai property prices, sales, rents, yields and projects data. It reads DLD registered transactions and lists each source.");
    // 채움 문장을 빼면 100자 미만 → 건너뜀
    for (const what of [
      "Avioverse provides EASA, FAA and EMAR rules and service reports. It offers read-only access. Avioverse Pro is also mentioned.",
      "agency.goji answers questions on AEO, SEO, web and brand. It provides information based on this data. The service is related to Melbourne, Australia.",
      "EasyVoice synthesizes speech in 9 languages with 66 voices. The server provides text-to-speech functionality.",
    ]) {
      expect(parseSummary({ response: JSON.stringify({ ...base, what_it_does: what }) })).toBeNull();
    }
    // 정상 문장은 그대로(「The data includes…」처럼 새 사실이 있는 문장)
    const ok = "compare.ac provides US prices for air conditioners and heaters in stock. The data includes the date each price was seen and the store.";
    expect(parseSummary({ response: JSON.stringify({ ...base, what_it_does: ok }) })?.what_it_does).toBe(ok);
  });

  it("원격 주소가 먼저, 없으면 패키지 명령. 이상한 이름은 버린다", () => {
    expect(installLine({ remotes: [{ type: "streamable-http", url: "https://a.example.com/mcp" }] }).mcpUrl).toBe("https://a.example.com/mcp");
    expect(installLine({ packages: [{ registryType: "pypi", identifier: "notes-mcp" }] }).install).toBe("uvx notes-mcp");
    expect(installLine({ packages: [{ registryType: "npm", identifier: "x; rm -rf /" }] }).install).toBeNull();
  });
});

describe("지켜보기에서 로그인 없이 답한 서버 먼저(12/11 대표 결정 4번)", () => {
  it("레지스트리 페이지보다 먼저 그 서버의 최신판을 받아 카드로 만들고, 로그인 요구·이미 본 것은 건너뛴다", async () => {
    const db = ctx.env.DB;
    const name = (k: string) => `io.example-${U}/${k}`;
    const now = "2026-12-11T00:00:00.000Z";
    for (const [k, state] of [["watchok", "direct"], ["watchlogin", "login"]] as const)
      await db.prepare("INSERT INTO mcp_watch (url, name, state, first_at, added_at) VALUES (?, ?, ?, ?, ?)").bind(`https://w-${k}-${U}.example.com/mcp`, name(k), state, now, now).run();
    const seen: string[] = [];
    const f = async (url: string) => {
      seen.push(url);
      if (url.includes("/versions/latest")) {
        const k = decodeURIComponent(url).includes("watchok") ? "watchok" : "watchlogin";
        return Response.json(entry(k));
      }
      if (url.startsWith(REGISTRY)) return Response.json({ servers: [], metadata: {} });
      return new Response(null, { status: 200 });
    };
    const r = await importFromRegistry(db, { ai, review, fetcher: f, now: new Date("2026-12-11T09:00:00Z"), perRun: 5, dailyMax: 100 });
    expect(r.watched).toBe(1);
    expect((await tool("watchok"))?.status).toBe("published");
    expect(seen.findIndex((u) => u.includes("watchok"))).toBeLessThan(seen.findIndex((u) => u.includes("limit=")));
    expect(seen.some((u) => u.includes("watchlogin"))).toBe(false);
    // 이미 카드가 있으면 다시 받지 않는다
    seen.length = 0;
    const again = await importFromRegistry(db, { ai, review, fetcher: f, now: new Date("2026-12-11T10:00:00Z"), perRun: 5, dailyMax: 100 });
    expect(again.watched ?? 0).toBe(0);
    expect(seen.some((u) => u.includes("/versions/latest"))).toBe(false);
    await db.prepare("DELETE FROM mcp_watch WHERE name LIKE ?").bind(`io.example-${U}/%`).run();
  });
});
