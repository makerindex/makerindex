// 정기 측정 1호(12/12 공개): 글의 숫자가 합계 원자료와 맞는지, 페이지·원자료·사이트맵·연결
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import data from "../src/data/research-ai-readability-2026-12.json";
import { startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
beforeAll(async () => {
  ctx = await startApp();
});
afterAll(async () => {
  await ctx?.dispose();
});

const pct = (n: number, of: number) => `${Math.round((n / of) * 100)}%`;

describe("원자료와 글의 숫자", () => {
  it("표본·표·본문에 쓴 숫자가 합계와 같다", () => {
    const own = data.sample.own_websites;
    expect([data.sample.cards, data.sample.platform_pages, own, data.sample.distinct_domains]).toEqual([97, 11, 86, 86]);
    expect(data.sample.platform_hosts).toEqual({ "github.com": 9, "npmjs.com": 1, "redirects to github.com": 1 });
    for (const c of Object.values(data.checks)) expect(c.yes + c.no + c.could_not_check).toBe(own);
    expect(data.checks.robots.no + data.checks.noindex.no + data.checks.canonical.no).toBe(0);
    expect(data.checks.text.no).toBe(9);
    expect(data.details.text_under_20_chars).toBe(7);
    expect(data.checks.jsonld.yes).toBe(43);
    expect(pct(data.checks.jsonld.yes, own)).toBe("50%");
    expect([data.by_kind.app.jsonld_yes, data.by_kind.app.sites, data.by_kind.mcp_server.jsonld_yes, data.by_kind.mcp_server.sites]).toEqual([18, 25, 19, 50]);
    expect([pct(18, 25), pct(19, 50)]).toEqual(["72%", "38%"]);
    expect([data.checks_passed_of_8.median, data.checks_passed_of_8.all_8]).toEqual([7, 25]);
    expect([data.details.training_crawlers_blocked, data.details.training_crawlers_blocked_while_answer_crawlers_allowed]).toEqual([5, 5]);
    expect(pct(5, own)).toBe("6%");
    expect(data.details.sitemap).toEqual({ page_listed: 45, sitemap_index_not_opened: 26, no_sitemap_found: 13, page_not_listed: 2 });
    expect(pct(26, own)).toBe("30%");
    expect([data.details.meta.description_over_160_chars, pct(28, own)]).toEqual([28, "33%"]);
    expect([data.details.ai_card_files.any, data.by_kind.mcp_server.ai_card_files, pct(17, own)]).toEqual([17, 14, "20%"]);
    expect([data.details.cloudflare, pct(40, own)]).toEqual([40, "47%"]);
  });
});

describe("페이지", () => {
  it("영어·한국어 글, 표, 원자료 링크, Article·Dataset JSON-LD", async () => {
    const en = await (await ctx.fetchApp("/research/ai-readability-2026-12")).text();
    expect(en).toContain("AI can reach small tools. It still can&#39;t tell what they are.");
    expect(en).toContain("<strong>43 of the 86 sites (50%)</strong>");
    expect(en).toContain('<td>Software described in JSON-LD</td><td class="n">43</td><td class="n">43</td><td class="n">0</td>');
    expect(en).toContain('<td>The tool page is in the sitemap</td><td class="n">45</td><td class="n">15</td><td class="n">26</td>');
    expect(en).toContain('href="/research/ai-readability-2026-12/data.json"');
    expect(en).toContain('href="/makers/check"');
    expect(en).toContain('"@type":"Dataset"');
    const desc = /<meta name="description" content="([^"]*)"/.exec(en)?.[1] ?? "";
    expect([...desc.replace(/&#39;/g, "'")].length).toBeLessThanOrEqual(160);
    const ko = await (await ctx.fetchApp("/ko/research/ai-readability-2026-12")).text();
    expect(ko).toContain("AI 크롤러는 개인 개발자의 사이트에 들어간다");
    expect(ko).toContain('<td>JSON-LD로 소프트웨어 정보를 제공한다</td><td class="n">43</td>');
    expect(ko).toContain('href="/ko/makers/check"');
    expect(ko).not.toContain("비서");
  });
  it("원자료 JSON(사이트별 결과 없음), 사이트맵, 첫 연구 글에서 연결", async () => {
    const r = await ctx.fetchApp("/research/ai-readability-2026-12/data.json");
    expect(r.headers.get("content-type")).toContain("application/json");
    const text = await r.text();
    expect(JSON.parse(text).license).toBe("CC BY 4.0");
    expect(text).not.toMatch(/https?:\/\/(?!makerindex\.dev)[a-z0-9.-]+\.[a-z]{2,}\//i);
    expect(await (await ctx.fetchApp("/sitemap.xml")).text()).toContain("/ko/research/ai-readability-2026-12");
    expect(await (await ctx.fetchApp("/research/claude-tool-directory")).text()).toContain('href="/research/ai-readability-2026-12"');
  });
});
