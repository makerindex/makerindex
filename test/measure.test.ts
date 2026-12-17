// 결과가 0개였던 검색 기록(2026-12-10 토론 결론 A): 웹·API·MCP 세 곳, 봇·둘째 쪽·결과 있는 검색은 안 셈, 180일 정리
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cleanup as dailyCleanup } from "../src/db/links";
import { emptySearchSummary } from "../src/db/stats";
import { callSource, looksAutomated, pageKind, webSource } from "../src/db/usage";
import { utcDay } from "../src/lib/time";
import { BASE, startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
let client: Client;
const WORD = "zqxemptyword"; // 어떤 도구에도 없는 낱말
const clear = () => ctx.env.DB.prepare("DELETE FROM empty_searches WHERE query LIKE '%zqxempty%' OR day < '2001-01-01'").run();
const rows = async () =>
  (
    await ctx.env.DB.prepare("SELECT source, filtered, query, count FROM empty_searches WHERE query LIKE '%zqxempty%' ORDER BY source, filtered, query").all<{
      source: string;
      filtered: number;
      query: string;
      count: number;
    }>()
  ).results;

beforeAll(async () => {
  ctx = await startApp();
  client = new Client({ name: "makerindex-test", version: "0.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(`${BASE}/mcp`), { fetch: ctx.fetchRequest }));
  await clear();
});
afterAll(async () => {
  await clear();
  await client?.close();
  await ctx?.dispose();
});

const rpc = (args: Record<string, unknown>) =>
  ctx.fetchApp("/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-06-18" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "search_tools", arguments: args } }),
  });

describe("결과 0개 검색 기록", () => {
  it("웹·API·MCP에서 결과가 없으면 문구·출처·횟수만 남긴다", async () => {
    await ctx.fetchApp(`/tools?q=${WORD}+Alpha`, { headers: { "user-agent": "Mozilla/5.0" } });
    await ctx.fetchApp(`/tools?q=${WORD}+alpha`, { headers: { "user-agent": "Mozilla/5.0" } });
    await ctx.fetchApp(`/api/v1/tools?q=${WORD}+beta&kind=app`);
    await client.callTool({ name: "search_tools", arguments: { query: `${WORD} gamma` } });
    await ctx.settle();
    expect(await rows()).toEqual([
      { source: "api", filtered: 1, query: `${WORD} beta`, count: 1 },
      { source: "mcp", filtered: 0, query: `${WORD} gamma`, count: 1 },
      { source: "web", filtered: 0, query: `${WORD} alpha`, count: 2 },
    ]);
    const summary = await emptySearchSummary(ctx.env.DB, utcDay());
    expect(summary.find((r) => r.query === `${WORD} alpha`)?.n).toBe(2);
  });

  it("봇, 둘째 쪽, 빈 검색어, 결과가 있는 검색은 세지 않는다", async () => {
    await clear();
    await ctx.fetchApp(`/tools?q=${WORD}+delta`, { headers: { "user-agent": "Googlebot/2.1" } });
    await ctx.fetchApp(`/tools?q=${WORD}+delta&page=2`, { headers: { "user-agent": "Mozilla/5.0" } });
    await ctx.fetchApp("/api/v1/tools?q=");
    await ctx.fetchApp("/api/v1/tools?q=invoice");
    await ctx.settle();
    expect(await rows()).toEqual([]);
    const any = await ctx.env.DB.prepare("SELECT COUNT(*) AS n FROM empty_searches WHERE query = 'invoice'").first<{ n: number }>();
    expect(any?.n).toBe(0);
  });

  it("매일 정리에서 180일 지난 기록을 지운다", async () => {
    await ctx.env.DB.prepare("INSERT INTO empty_searches (day, source, filtered, query, count) VALUES ('2000-01-01', 'web', 0, 'zqxempty old', 1)").run();
    await ctx.env.DB.prepare("INSERT INTO empty_searches (day, source, filtered, query, count) VALUES (?, 'web', 0, 'zqxempty new', 1)").bind(utcDay()).run();
    await dailyCleanup(ctx.env.DB);
    expect((await rows()).map((r) => r.query)).toEqual(["zqxempty new"]);
  });
});

describe("쓰임 숫자(사람 방문·MCP·API, 점검은 self)", () => {
  const usage = async (channel: string) =>
    (
      await ctx.env.DB.prepare("SELECT what, source, SUM(count) AS n FROM usage_daily WHERE channel = ? GROUP BY what, source ORDER BY what, source")
        .bind(channel)
        .all<{ what: string; source: string; n: number }>()
    ).results;
  const browser = { "user-agent": "Mozilla/5.0 (Windows NT 10.0) Chrome/130", "sec-fetch-mode": "navigate", "sec-fetch-site": "none" };

  it("웹: 사람 방문만, 보낸 곳 갈래로 센다(로봇·점검 구분)", async () => {
    await ctx.env.DB.prepare("DELETE FROM usage_daily").run();
    await ctx.fetchApp("/", { headers: { ...browser, referer: "https://news.ycombinator.com/item?id=1" } });
    await ctx.fetchApp("/tools/neverdownpc", { headers: { ...browser, referer: "https://chatgpt.com/" } });
    await ctx.fetchApp("/research/claude-tool-directory", { headers: browser });
    await ctx.fetchApp("/tools", { headers: { ...browser, referer: "http://localhost:8787/" } });
    await ctx.fetchApp("/", { headers: { "user-agent": "Googlebot/2.1" } });
    await ctx.fetchApp("/", { headers: { ...browser, cookie: "mi_self=1" } });
    await ctx.fetchApp("/tools/zzz-no-such-tool", { headers: browser });
    await ctx.settle();
    const rows = await usage("web");
    expect(rows).toContainEqual({ what: "home", source: "hn", n: 1 });
    expect(webSource("https://dev.to/someone/post", new URL("https://makerindex.dev/"))).toBe("devto");
    expect(webSource(undefined, new URL("https://makerindex.dev/research/x?ref=devto"))).toBe("devto");
    expect(rows).toContainEqual({ what: "tool", source: "ai", n: 1 });
    expect(rows).toContainEqual({ what: "research", source: "direct", n: 1 });
    expect(rows).toContainEqual({ what: "home", source: "self", n: 1 });
    expect(rows).toContainEqual({ what: "ai_read", source: "ai_link", n: 1 }); // AI 답변 링크로 온 것은 따로도 남김
    expect(rows.filter((r) => r.what !== "ai_read").reduce((a, r) => a + r.n, 0)).toBe(5); // 로봇·없는 쪽(404)은 안 셈
  });

  it("웹: 보낸 곳 없이 온 방문 중 브라우저 신호가 없으면 nosignal로 따로 센다", async () => {
    await ctx.env.DB.prepare("DELETE FROM usage_daily").run();
    const bare = { "user-agent": "Mozilla/5.0 (Windows NT 10.0) Chrome/130" };
    await ctx.fetchApp("/", { headers: bare });
    await ctx.fetchApp("/", { headers: browser });
    await ctx.fetchApp("/", { headers: { ...bare, referer: "https://news.ycombinator.com/item?id=1" } }); // 보낸 곳이 있으면 그대로
    await ctx.settle();
    const rows = await usage("web");
    expect(rows).toContainEqual({ what: "home", source: "nosignal", n: 1 });
    expect(rows).toContainEqual({ what: "home", source: "direct", n: 1 });
    expect(rows).toContainEqual({ what: "home", source: "hn", n: 1 });
  });

  it("MCP: 연결 횟수를 스스로 밝힌 이름 갈래로, 호출이 어떻게 끝났나를 out:*로 센다", async () => {
    await ctx.env.DB.prepare("DELETE FROM usage_daily").run();
    const c = new Client({ name: "claude-ai", version: "0.0.0" });
    await c.connect(new StreamableHTTPClientTransport(new URL(`${BASE}/mcp`), { fetch: ctx.fetchRequest, requestInit: { headers: { "user-agent": "python-httpx/0.27" } } }));
    await c.callTool({ name: "search_tools", arguments: { query: "phone alert when my PC stalls" } });
    await c.callTool({ name: "search_tools", arguments: { query: `${WORD} tool` } });
    await c.callTool({ name: "search_tools", arguments: { query: "vl9jkxwcrlumgpptccvbbgcyf2rox1wcmncj" } });
    await c.callTool({ name: "get_tool", arguments: { slug: "neverdownpc" } });
    await c.callTool({ name: "get_tool", arguments: { slug: "zzz-no-such-tool" } });
    await c.callTool({ name: "lookup_address", arguments: { address: "https://zqx-not-listed.example" } });
    await c.callTool({ name: "list_new_tools", arguments: {} });
    await c.close();
    await ctx.settle();
    const mcp = await usage("mcp");
    expect(mcp).toContainEqual({ what: "connect", source: "claude", n: 1 }); // 이름이 User-Agent(script)보다 먼저
    expect(mcp).toContainEqual({ what: "out:reach", source: "script", n: 2 });
    expect(mcp).toContainEqual({ what: "out:nomatch", source: "script", n: 2 });
    expect(mcp).toContainEqual({ what: "out:probe", source: "script", n: 1 });
    expect(mcp).toContainEqual({ what: "out:badslug", source: "script", n: 1 });
    expect(mcp).toContainEqual({ what: "out:browse", source: "script", n: 1 });
    await clear();
  });

  it("조사 소개와 샘플을 따로 세고, 글을 올린 커뮤니티를 나눠 센다", () => {
    expect([pageKind("/audit"), pageKind("/audit/sample"), pageKind("/pricing")]).toEqual(["audit", "audit-sample", "pricing"]);
    const at = (path: string) => new URL(`https://makerindex.dev${path}`);
    expect(webSource("https://disquiet.io/posts/1", at("/ko/audit"))).toBe("disquiet");
    expect(webSource("https://www.linkedin.com/", at("/ko/audit"))).toBe("linkedin");
    expect(webSource("https://notdisquiet.io/", at("/ko/audit"))).toBe("other");
    expect(webSource(undefined, at("/ko/audit?ref=okky"))).toBe("okky");
    expect(webSource(undefined, at("/ko/audit?ref=anything"))).toBe("direct");
  });

  it("자동 검사로 보이는 검색 문구 가르기", () => {
    expect(looksAutomated("mag7dougzy4bdvzlont4yricrrfizekhlebgiziuanpbknutghz2ryduc0nvp3")).toBe(true);
    expect(looksAutomated("edwa1gey")).toBe(true);
    expect(looksAutomated("github")).toBe(false);
    expect(looksAutomated("postgres16")).toBe(false);
    expect(looksAutomated("oauth2 login helper")).toBe(false);
    expect(looksAutomated("pdf to markdown")).toBe(false);
  });

  it("?self=1은 점검 쿠키를 남기고 주소에서 뺀다", async () => {
    const res = await ctx.fetchApp("/tools?self=1", { headers: browser, redirect: "manual" });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/tools");
    expect(res.headers.get("set-cookie") ?? "").toContain("mi_self=1");
  });

  it("MCP·API: 부른 프로그램 갈래로 세고, 점검은 도구별 숫자에 넣지 않는다", async () => {
    await ctx.env.DB.prepare("DELETE FROM usage_daily").run();
    const appear = async () =>
      (await ctx.env.DB.prepare("SELECT COALESCE(SUM(search_appear), 0) AS n FROM daily_stats WHERE tool_id = 'tool_dev0000000000000001'").first<{ n: number }>())?.n ?? 0;
    await ctx.settle();
    const before = await appear();
    await client.callTool({ name: "search_tools", arguments: { query: "phone alert when my PC stalls" } });
    await ctx.settle();
    expect(await appear()).toBe(before + 1);

    const selfClient = new Client({ name: "makerindex-selftest", version: "0.0.0" });
    await selfClient.connect(
      new StreamableHTTPClientTransport(new URL(`${BASE}/mcp`), { fetch: ctx.fetchRequest, requestInit: { headers: { "x-makerindex-selftest": "1" } } }),
    );
    await selfClient.callTool({ name: "search_tools", arguments: { query: "phone alert when my PC stalls" } });
    await selfClient.close();
    await ctx.fetchApp("/api/v1/tools?q=alert", { headers: { "user-agent": "curl/8.0" } });
    await ctx.fetchApp("/api/v1/tools/neverdownpc", { headers: { "user-agent": "makerindex-selftest" } });
    await ctx.settle();
    expect(await appear()).toBe(before + 1); // 점검 검색은 노출 숫자에 안 들어감
    const mcp = await usage("mcp");
    expect(mcp.filter((r) => r.what === "search_tools").map((r) => r.source)).toContain("self");
    expect(mcp.filter((r) => r.what === "search_tools").reduce((a, r) => a + r.n, 0)).toBe(2);
    expect(await usage("api")).toEqual([
      { what: "detail", source: "self", n: 1 },
      { what: "search", source: "script", n: 1 },
    ]);
  });

  it("연결 주소에 ?ref=devto가 있으면 보낸 곳도 남긴다(정해 둔 표시만)", async () => {
    await ctx.env.DB.prepare("DELETE FROM usage_daily").run();
    const devto = new Client({ name: "claude-code", version: "0.0.0" });
    await devto.connect(new StreamableHTTPClientTransport(new URL(`${BASE}/mcp?ref=devto`), { fetch: ctx.fetchRequest, requestInit: { headers: { "user-agent": "claude-code/2.0" } } }));
    await devto.callTool({ name: "search_tools", arguments: { query: "phone alert when my PC stalls" } });
    await devto.close();
    await ctx.fetchApp("/api/v1/tools?q=alert&ref=devto", { headers: { "user-agent": "curl/8.0" } });
    await ctx.fetchApp("/api/v1/tools?q=alert&ref=whatever-i-like", { headers: { "user-agent": "curl/8.0" } });
    await ctx.settle();
    expect(await usage("mcp")).toContainEqual({ what: "search_tools", source: "devto-claude", n: 1 });
    expect(await usage("api")).toEqual([
      { what: "search", source: "devto-script", n: 1 },
      { what: "search", source: "script", n: 1 },
    ]);
    expect(callSource("not a url", "curl/8")).toBe("script");
  });
});
