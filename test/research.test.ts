// 실험 결과 공개 글(12/10 확정): 글의 숫자가 원자료와 맞는지, 페이지·원자료·바닥글·사이트맵
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import data from "../src/data/research-claude-tool-directory.json";
import { startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
beforeAll(async () => {
  ctx = await startApp();
});
afterAll(async () => {
  await ctx?.dispose();
});

type Q = (typeof data.questions)[number];
type T = "test1" | "test2" | "test3";
const count = (qs: Q[], k: T) => `${qs.filter((q) => q[k]?.called).length}/${qs.filter((q) => q[k]).length}`;
const group = (g: string) => data.questions.filter((q) => q.group === g);
const need = data.questions.filter((q) => q.group !== "unrelated");

describe("원자료와 글의 숫자", () => {
  it("질문 40개, 표의 모든 칸이 원자료에서 센 것과 같다", () => {
    expect(data.questions).toHaveLength(40);
    const rows: [Q[], string[]][] = [
      [need, ["17/34", "28/34", "5/14"]],
      [group("plain_english"), ["8/20", "15/20", "3/9"]],
      [group("plain_korean"), ["1/6", "5/6", "0/3"]],
      [group("mentions_small_makers"), ["8/8", "8/8", "2/2"]],
      [group("unrelated"), ["0/6", "0/6", "0/2"]],
    ];
    for (const [qs, want] of rows) expect((["test1", "test2", "test3"] as T[]).map((k) => count(qs, k))).toEqual(want);
  });
  it("글의 다른 주장: 실험 1에서 부른 질문은 실험 2에서도 부름, 실험 3과 같은 14개에서 실험 2는 12번", () => {
    expect(data.questions.filter((q) => q.test1?.called && !q.test2?.called)).toEqual([]);
    expect(count(need.filter((q) => q.test3), "test2")).toBe("12/14");
  });
});

describe("페이지", () => {
  it("영어·한국어 글, 그래프, 표, 원자료 링크, Article·Dataset JSON-LD", async () => {
    const en = await (await ctx.fetchApp("/research/claude-tool-directory")).text();
    expect(en).toContain("Does Claude reach for a tool directory on its own?");
    expect(en).toContain("82% · 28/34");
    expect(en).toContain('href="/research/claude-tool-directory/data.json"');
    expect(en).toContain('"@type":"Dataset"');
    expect(en).toContain("creativecommons.org/licenses/by/4.0");
    const ko = await (await ctx.fetchApp("/ko/research/claude-tool-directory")).text();
    expect(ko).toContain("Claude는 도구 목록을 알아서 부를까?");
    expect(ko).toContain("36% · 5/14");
  });
  it("원자료 JSON, 바닥글 링크, 사이트맵", async () => {
    const r = await ctx.fetchApp("/research/claude-tool-directory/data.json");
    expect(r.headers.get("content-type")).toContain("application/json");
    const j = (await r.json()) as typeof data;
    expect(j.questions).toHaveLength(40);
    expect(j.license).toBe("CC BY 4.0");
    expect(await (await ctx.fetchApp("/")).text()).toContain('href="/research/claude-tool-directory"');
    expect(await (await ctx.fetchApp("/sitemap.xml")).text()).toContain("/ko/research/claude-tool-directory");
  });
});
