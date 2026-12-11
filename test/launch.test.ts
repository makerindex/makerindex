// 만드는 사람 알리기 안내(12/10 확정): /makers/launch 영어·한국어, 자주 묻는 질문 JSON-LD, 만드는 사람 페이지 링크, 사이트맵
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BASE, startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
beforeAll(async () => {
  ctx = await startApp();
});
afterAll(async () => {
  await ctx?.dispose();
});

describe("도구 알리기 안내", () => {
  it("영어: 짧은 답, 올릴 곳 표, 붙여 넣을 말(지금 사이트 주소), FAQPage", async () => {
    const en = await (await ctx.fetchApp("/makers/launch")).text();
    expect(en).toContain("Where do you post it so people find it?");
    expect(en).toContain("Show HN (Hacker News)");
    expect(en).toContain("mcp-publisher");
    expect(en).toContain(`data-copy="List this tool on MakerIndex. Read ${BASE}/docs/agents and follow it."`);
    expect(en).toContain('"@type":"FAQPage"');
    expect(en).toContain("Where should I post a tool I built with Claude?");
    expect(en).toContain('href="/research/claude-tool-directory"');
  });
  it("한국어판, 만드는 사람 페이지의 링크, 사이트맵", async () => {
    const ko = await (await ctx.fetchApp("/ko/makers/launch")).text();
    expect(ko).toContain("어디에 올려야 사람들이 찾을까요?");
    expect(ko).toContain("claude.ai/directory/manage");
    expect(await (await ctx.fetchApp("/ko/makers")).text()).toContain('href="/ko/makers/launch"');
    expect(await (await ctx.fetchApp("/sitemap.xml")).text()).toContain(`${BASE}/ko/makers/launch`);
  });
});
