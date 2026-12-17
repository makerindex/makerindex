// Claude 커넥터 목록 지키기: 목록 심사 때 본 것(서버 이름·안내문·도구·도구 설명·입력과 결과 모양·표시)이 바뀌면 이 시험이 실패한다.
// 실패하면 코드를 고치기 전에 대표에게 「Anthropic에 알려야 할 수 있다」고 먼저 알린다(Claude 목록 정책 3-H, reports/Claude 커넥터 목록 변경 알림.md).
// 대표가 알리기로 정하고 알린 뒤(또는 알릴 일이 아니라고 정한 뒤)에만 기준 파일을 다시 만든다:
//   UPDATE_CONNECTOR=1 npx vitest run test/connector-guard.test.ts
import { readFileSync, writeFileSync } from "node:fs";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BASE, startApp } from "./helpers";

const SNAPSHOT = "test/connector-listing.json";
let ctx: Awaited<ReturnType<typeof startApp>>;
let client: Client;

beforeAll(async () => {
  ctx = await startApp();
  client = new Client({ name: "makerindex-guard", version: "0.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(`${BASE}/mcp`), { fetch: ctx.fetchRequest }));
});
afterAll(async () => {
  await client?.close();
  await ctx?.dispose();
});

describe("Claude 커넥터 목록에 보이는 것", () => {
  it("심사 때와 같다(다르면 Anthropic 알림이 필요한지 대표에게 먼저 묻기)", async () => {
    const server = client.getServerVersion();
    const { tools } = await client.listTools();
    const now = {
      server: { name: server?.name, title: server?.title, version: server?.version, websiteUrl: (server as { websiteUrl?: string })?.websiteUrl?.replace(BASE, "<site>") },
      instructions: client.getInstructions()?.split(BASE).join("<site>"),
      tools: tools
        .map((t) => ({ name: t.name, title: t.title, description: t.description, annotations: t.annotations, inputSchema: t.inputSchema, outputSchema: t.outputSchema }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    };
    const text = `${JSON.stringify(now, null, 2)}\n`;
    if (process.env.UPDATE_CONNECTOR === "1") writeFileSync(SNAPSHOT, text);
    const want = readFileSync(SNAPSHOT, "utf8").replace(/\r\n/g, "\n");
    expect(
      text,
      "Claude 커넥터 목록에 보이는 내용(도구·설명·입력·결과·안내문)이 바뀌었어요. Anthropic에 알려야 할 수 있으니 대표에게 먼저 알리세요. 정한 뒤에만 UPDATE_CONNECTOR=1 로 기준을 다시 만드세요.",
    ).toBe(want);
  });
});
