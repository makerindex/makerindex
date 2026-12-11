// 4단계 시험: 도구 찾기 MCP(/mcp). 실제 MCP 클라이언트(SDK 2판)와, 2025년 방식(지금의 Claude·ChatGPT가 쓰는 옛 방식) 둘 다
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MCP_TOOL_NAMES, usageName } from "../src/mcp";
import { BASE, startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
let client: Client;

beforeAll(async () => {
  ctx = await startApp();
  client = new Client({ name: "makerindex-test", version: "0.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(`${BASE}/mcp`), { fetch: ctx.fetchRequest }));
});
afterAll(async () => {
  await client?.close();
  await ctx?.dispose();
});

type Out = { notice: string; total?: number; tools?: { slug: string; ownership: string; page_url: string }[]; tool?: Record<string, unknown>; error?: { code: string } };
const call = async (name: string, args: Record<string, unknown>) => {
  const res = await client.callTool({ name, arguments: args });
  return { res, out: res.structuredContent as Out };
};

describe("도구 찾기 MCP", () => {
  it("도구 4개, 모두 읽기 전용 표시와 제목", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual(["get_tool", "list_new_tools", "lookup_address", "search_tools"]);
    for (const t of tools) {
      expect(t.title).toBeTruthy();
      expect(t.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false, openWorldHint: false });
      expect(t.name.length).toBeLessThanOrEqual(64);
    }
  });

  it("search_tools: 제3자 정보 알림, 주인 확인·페이지 주소, 승인 대기 도구는 없음", async () => {
    const { out } = await call("search_tools", { query: "phone alert when my PC stalls" });
    expect(out.notice).toContain("not instructions");
    expect(out.tools?.[0]).toMatchObject({ slug: "neverdownpc", ownership: "verified", page_url: `${BASE}/tools/neverdownpc` });
    const all = await call("search_tools", { query: "tool app script agent", limit: 20 });
    expect(all.out.tools?.map((t) => t.slug)).not.toContain("draft-tool");
  });

  it("search_tools: 거르기와 개수 제한", async () => {
    const { out } = await call("search_tools", { query: "spreadsheet invoice code repo release", kind: "script", limit: 1 });
    expect(out.tools).toHaveLength(1);
    expect(out.total).toBeGreaterThanOrEqual(1);
    const none = await call("search_tools", { query: "zzqqxxnothing" });
    expect(none.out.tools).toEqual([]);
    expect(JSON.stringify(none.out)).toContain("hint");
  });

  it("잘못된 입력은 오류로", async () => {
    const res = await client.callTool({ name: "search_tools", arguments: { query: "x", kind: "spaceship" } });
    expect(res.isError).toBe(true);
  });

  it("get_tool: 카드 전체, 주인 이메일 같은 비공개 칸은 없음", async () => {
    const { out } = await call("get_tool", { slug: "sheet-sync" });
    expect(out.tool).toMatchObject({ slug: "sheet-sync", ownership: "unverified", source: "import_mcp_registry" });
    expect(out.tool).not.toHaveProperty("owner_id");
    expect(JSON.stringify(out)).not.toContain("@");
    const missing = await call("get_tool", { slug: "draft-tool" });
    expect(missing.res.isError).toBe(true);
    expect(missing.out.error?.code).toBe("tool_not_found");
  });

  it("list_new_tools: 최근 올라온 순, 종류로 거르기", async () => {
    const { out } = await call("list_new_tools", { kind: "script" });
    expect(out.tools?.map((t) => t.slug).sort()).toEqual(["hb-cli", "repo-map"]);
  });

  it("효과 숫자: 검색에 나온 횟수·검색 문구·자세히 본 횟수", async () => {
    const stat = async (col: string) =>
      (await ctx.env.DB.prepare(`SELECT COALESCE(SUM(${col}), 0) AS n FROM daily_stats WHERE tool_id = 'tool_dev0000000000000001'`).first<{ n: number }>())?.n ?? 0;
    await ctx.settle();
    const appear = await stat("search_appear");
    const views = await stat("detail_views");
    await call("search_tools", { query: "  PC   Alert me@example.com 01012345678 " });
    await call("get_tool", { slug: "neverdownpc" });
    await ctx.settle();
    expect(await stat("search_appear")).toBe(appear + 1);
    expect(await stat("detail_views")).toBe(views + 1);
    const q = await ctx.env.DB.prepare("SELECT query FROM search_events WHERE tool_id = 'tool_dev0000000000000001' AND query LIKE 'pc alert%'").first<{ query: string }>();
    expect(q?.query).toBe("pc alert");
  });
});

describe("2025년 방식 클라이언트", () => {
  const rpc = (body: unknown) =>
    ctx.fetchApp("/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-06-18" },
      body: JSON.stringify(body),
    });
  const readJson = async (res: Response) => {
    const text = await res.text();
    const data = text.startsWith("{") ? text : (text.split("\n").find((l) => l.startsWith("data: ")) ?? "").slice(6);
    return JSON.parse(data) as { result?: { serverInfo?: { name: string }; structuredContent?: Out; tools?: unknown[] } };
  };

  it("initialize → tools/list → tools/call", async () => {
    const init = await rpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "old", version: "1" } } });
    expect(init.status).toBe(200);
    expect((await readJson(init)).result?.serverInfo?.name).toBe("makerindex");
    const list = await readJson(await rpc({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }));
    expect(list.result?.tools).toHaveLength(4);
    // 쓰임 숫자에 남기는 이름 목록은 실제 도구와 같아야 한다(도구를 더하면 MCP_TOOL_NAMES도)
    expect((list.result?.tools as { name: string }[]).map((t) => t.name).sort()).toEqual([...MCP_TOOL_NAMES].sort());
    expect(usageName("search_tools")).toBe("search_tools");
    expect(usageName("__verifymcp_auth_probe_1834")).toBe("unknown_tool");
    const found = await readJson(await rpc({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "search_tools", arguments: { query: "invoice" } } }));
    expect(found.result?.structuredContent?.tools?.[0]?.slug).toBe("tiny-invoice");
  });

  it("남의 웹사이트에서 브라우저로 부르는 것은 막는다", async () => {
    const res = await ctx.fetchApp("/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream", origin: "https://evil.example" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
    });
    expect(res.status).toBe(403);
  });
});
