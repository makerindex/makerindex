// 주소로 찾기(12/11): 사이트·저장소·원격 MCP 주소 → 카드. 없으면 「목록에 없음. 안전한지와는 상관없음」
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addressKey } from "../src/db/lookup";
import { BASE, startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
let client: Client;
const U = Date.now().toString(36);
const H = `lk-${U}.example.org`;

async function addTool(key: string, o: { url: string; repo?: string; mcp?: string; status?: string }) {
  await ctx.env.DB.prepare(
    `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, repo_url, mcp_url, status, publish_method, source,
       created_at, updated_at, published_at)
     VALUES (?, ?, ?, 'Lookup test tool for addresses.', 'Exists so the lookup test can find it by address.', 'People who run the test suite.',
       'mcp_server', ?, ?, 'free', ?, ?, ?, 'key', 'agent', datetime('now'), datetime('now'), datetime('now'))`,
  )
    .bind(`tool_lk${U}${key}`, `lk-${U}-${key}`, `Lk ${U} ${key}`, o.url, o.url.replace(/^https:\/\//, "").replace(/\/$/, ""), o.repo ?? null, o.mcp ?? null, o.status ?? "published")
    .run();
}
type Out = { listed: boolean; address: string; tools: { slug: string; before_install?: unknown }[]; message?: string; same_site?: { slug: string }[] };
const api = async (url: string) => {
  const res = await ctx.fetchApp(`/api/v1/lookup?url=${encodeURIComponent(url)}`);
  return { status: res.status, body: (await res.json()) as Out & { error?: { code: string } } };
};

beforeAll(async () => {
  ctx = await startApp();
  await addTool("site", { url: `https://${H}/`, repo: `https://github.com/Lk${U}/Site-Tool`, mcp: `https://mcp.${H}/mcp` });
  await addTool("app", { url: `https://${H}/app` });
  await addTool("draft", { url: `https://draft-${H}/`, status: "pending" });
  client = new Client({ name: "makerindex-test", version: "0.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(`${BASE}/mcp`), { fetch: ctx.fetchRequest }));
});
afterAll(async () => {
  await client?.close();
  await ctx.env.DB.prepare("DELETE FROM tools WHERE id LIKE ?").bind(`tool_lk${U}%`).run();
  await ctx?.dispose();
});

describe("addressKey", () => {
  it("앞에 https를 붙이고, 저장소는 owner/repo까지, 꼬리표는 뗀다", () => {
    expect(addressKey("example.com")).toBe("example.com");
    expect(addressKey("http://WWW.Example.com/Path/?utm_source=x#top")).toBe("example.com/Path");
    expect(addressKey("https://github.com/Owner/Repo/tree/main/src")).toBe("github.com/owner/repo");
    expect(addressKey("github.com/owner/repo.git")).toBe("github.com/owner/repo");
    expect(addressKey("not a url")).toBeNull();
    expect(addressKey("ftp://example.com")).toBeNull();
    expect(addressKey("localhost")).toBeNull();
  });
});

describe("/api/v1/lookup", () => {
  it("대표 링크·저장소·MCP 주소 어느 것으로도 찾는다", async () => {
    for (const u of [H, `https://www.${H}`, `github.com/lk${U}/site-tool/issues`, `https://mcp.${H}/mcp`]) {
      const { status, body } = await api(u);
      expect(status, u).toBe(200);
      expect(body.listed, u).toBe(true);
      expect(body.tools.map((t) => t.slug), u).toEqual([`lk-${U}-site`]);
      expect(body.tools[0]!.before_install).toBeTruthy();
    }
  });

  it("없으면 목록에 없다고만 하고 안전 여부를 말하지 않는다. 같은 사이트의 다른 카드는 따로", async () => {
    const { body } = await api(`https://${H}/other-page`);
    expect(body.listed).toBe(false);
    expect(body.tools).toEqual([]);
    expect(body.message).toContain("says nothing about whether it is safe");
    expect(body.same_site?.map((t) => t.slug).sort()).toEqual([`lk-${U}-app`, `lk-${U}-site`]);
    // 여럿이 쓰는 호스트는 호스트만 같다고 같은 사이트로 보지 않는다
    const gh = await api("github.com/someone-else/other");
    expect(gh.body.listed).toBe(false);
    expect(gh.body.same_site).toBeUndefined();
  });

  it("공개되지 않은 카드는 나오지 않고, 잘못된 주소는 400", async () => {
    expect((await api(`draft-${H}`)).body.listed).toBe(false);
    const bad = await api("hello world");
    expect(bad.status).toBe(400);
    expect(bad.body.error?.code).toBe("invalid_address");
  });
});

describe("MCP lookup_address", () => {
  it("같은 결과를 준다", async () => {
    const res = await client.callTool({ name: "lookup_address", arguments: { address: `github.com/lk${U}/site-tool` } });
    const out = res.structuredContent as Out;
    expect(out.listed).toBe(true);
    expect(out.tools[0]!.slug).toBe(`lk-${U}-site`);
    const none = (await client.callTool({ name: "lookup_address", arguments: { address: "https://nothing-here.example.net" } })).structuredContent as Out;
    expect(none.listed).toBe(false);
    expect(none.message).toContain("Not listed");
  });
});
