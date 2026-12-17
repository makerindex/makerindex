// 한 곳에서 너무 많이 가져가면 늦추기(12/17): 커넥터·로봇 안내 파일은 세지 않고, 넘치면 429와 Retry-After
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { limitKind } from "../src/lib/rate-limit";
import { startApp } from "./helpers";

/** 주소마다 n번까지만 통과시키는 가짜 제한 장치 */
function fakeLimiter(n: number) {
  const seen = new Map<string, number>();
  const calls: string[] = [];
  return {
    calls,
    limit: async ({ key }: { key: string }) => {
      calls.push(key);
      const c = (seen.get(key) ?? 0) + 1;
      seen.set(key, c);
      return { success: c <= n };
    },
  };
}

describe("limitKind", () => {
  it("커넥터·로봇 안내 파일·고정 파일·보내기는 세지 않는다", () => {
    for (const p of ["/mcp", "/mcp/.well-known/glama.json", "/robots.txt", "/sitemap.xml", "/llms.txt", "/static/v2.js", "/.well-known/security.txt"]) {
      expect(limitKind("GET", p), p).toBeNull();
    }
    expect(limitKind("POST", "/api/v1/tools")).toBeNull();
    expect(limitKind("POST", "/mcp")).toBeNull();
  });
  it("API와 화면은 따로 센다", () => {
    expect(limitKind("GET", "/api/v1/tools")).toBe("api");
    expect(limitKind("HEAD", "/tools/neverdownpc")).toBe("page");
    expect(limitKind("GET", "/ko")).toBe("page");
  });
});

describe("늦추기", () => {
  const api = fakeLimiter(2);
  const page = fakeLimiter(2);
  let app: Awaited<ReturnType<typeof startApp>>;
  beforeAll(async () => {
    app = await startApp({ RL_API: api as unknown as RateLimit, RL_PAGE: page as unknown as RateLimit });
  });
  afterAll(() => app.dispose());
  const from = (ip: string) => ({ headers: { "cf-connecting-ip": ip } });

  it("API는 넘치면 429와 같은 모양의 오류", async () => {
    expect((await app.fetchApp("/api/v1/tools?limit=1", from("1.1.1.1"))).status).toBe(200);
    expect((await app.fetchApp("/api/v1/tools?limit=1", from("1.1.1.1"))).status).toBe(200);
    const r = await app.fetchApp("/api/v1/tools?limit=1", from("1.1.1.1"));
    expect(r.status).toBe(429);
    expect(r.headers.get("Retry-After")).toBe("60");
    expect(((await r.json()) as { error: { code: string } }).error.code).toBe("rate_limited");
    // 다른 주소는 그대로
    expect((await app.fetchApp("/api/v1/tools?limit=1", from("2.2.2.2"))).status).toBe(200);
  });

  it("화면도 넘치면 429, 보안 머리글은 그대로", async () => {
    await app.fetchApp("/robots.txt", from("3.3.3.3"));
    expect(page.calls.filter((k) => k === "3.3.3.3")).toHaveLength(0);
    expect((await app.fetchApp("/about", from("3.3.3.3"))).status).not.toBe(429);
    expect((await app.fetchApp("/about", from("3.3.3.3"))).status).not.toBe(429);
    const r = await app.fetchApp("/about", from("3.3.3.3"));
    expect(r.status).toBe(429);
    expect(r.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("커넥터(/mcp)는 세지 않는다", async () => {
    const before = api.calls.length + page.calls.length;
    for (let i = 0; i < 4; i++) {
      await app.fetchApp("/mcp", {
        method: "POST",
        headers: { "cf-connecting-ip": "4.4.4.4", "content-type": "application/json", accept: "application/json, text/event-stream" },
        body: JSON.stringify({ jsonrpc: "2.0", id: i, method: "tools/list" }),
      });
      await app.fetchApp("/mcp", from("4.4.4.4"));
    }
    expect(api.calls.length + page.calls.length).toBe(before);
  });
});
