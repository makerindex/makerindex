// AI 검색 2단계(12/10 확정): 모음 페이지의 짧은 답·근거·자주 묻는 질문·최근 바뀐 점, 「X 대신」 페이지와 카드의 alternative_to 칸
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { groupAlternatives } from "../src/db/alternatives";
import type { PublicTool } from "../src/db/tools";
import { altKey, checkCard } from "../src/lib/card";
import { nowIso } from "../src/lib/time";
import { countsSentence, factsFor, faqFor } from "../src/views/answer";
import { BASE, startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
const RUN = Date.now().toString(36);
const TAG = `ans-${RUN}`;
const PRODUCT = `Pingwatch ${RUN}`;
const KEY = altKey(PRODUCT);
let n = 0;

const base = {
  name: "Clip Tidy",
  tagline: "Keeps your clipboard history tidy and searchable.",
  what_it_does: "Saves what you copy, removes duplicates and lets you search old clips with one shortcut.",
  who_for: "People who copy and paste all day.",
  kind: "app",
  url: "https://example.com/clip-tidy",
};

async function tool(o: { tags?: string[]; ownership?: string; alt?: string[]; pricing?: string; open_source?: number; license?: string | null; platforms?: string[]; linkOk?: string | null; source?: string }) {
  const u = `${RUN}${(n++).toString(36)}`;
  const slug = `ans-tool-${u}`;
  await ctx.env.DB.prepare(
    `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, platforms, open_source, license, tags, alternative_to, status, ownership,
       verify_method, publish_method, source, link_ok_at, created_at, updated_at, published_at)
     VALUES (?, ?, ?, 'Pings you when a scheduled job stops checking in.', 'Watches scheduled jobs and sends an alert when one misses its check-in.', 'People who run cron jobs.', 'script', ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, 'key', ?, ?, ?, ?, ?)`,
  )
    .bind(
      `tool_anstest${u}`, slug, `Ans ${u}`, `https://${slug}.example.com/`, `${slug}.example.com`, o.pricing ?? "free", JSON.stringify(o.platforms ?? ["linux"]), o.open_source ?? 0, o.license ?? null,
      JSON.stringify(o.tags ?? [TAG]), JSON.stringify(o.alt ?? []), o.ownership ?? "verified", (o.ownership ?? "verified") === "verified" ? "dns" : null, o.source ?? "agent",
      o.linkOk === undefined ? "2026-12-09T00:00:00.000Z" : o.linkOk, nowIso(), nowIso(), nowIso(),
    )
    .run();
  return slug;
}

beforeAll(async () => {
  ctx = await startApp();
});
afterAll(async () => {
  await ctx.env.DB.prepare("DELETE FROM tools WHERE id LIKE 'tool_anstest%'").run();
  await ctx?.dispose();
});

describe("카드의 alternative_to 칸", () => {
  it("제품 이름 3개까지 받고, 그대로 보관한다", () => {
    const r = checkCard({ ...base, alternative_to: ["Healthchecks.io", "Google Keep"] });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.card.alternative_to).toEqual(["Healthchecks.io", "Google Keep"]);
    const none = checkCard(base);
    expect(none.ok && none.card.alternative_to).toEqual([]);
  });
  it("너무 많거나, 자기 이름이거나, 링크·지시문이면 막는다", () => {
    const codes = (alt: unknown) => {
      const r = checkCard({ ...base, alternative_to: alt });
      return r.ok ? [] : r.errors.map((e) => e.code);
    };
    expect(codes(["A1", "B2", "C3", "D4"])).toContain("too_many");
    expect(codes(["clip-tidy"])).toContain("own_name");
    expect(codes(["https://evil.example.com"])).toContain("link_not_allowed");
    expect(codes(["x"])).toContain("invalid_item");
    expect(codes(["!!"])).toContain("invalid_item");
    expect(codes("Notion")).toContain("must_be_list");
  });
  it("주소 열쇠는 소문자·대시", () => {
    expect(altKey("Healthchecks.io")).toBe("healthchecks-io");
    expect(altKey("  Café Notes ")).toBe("cafe-notes");
  });
});

describe("묶기·사실 문장", () => {
  const t = (name: string, alt: string[], extra: Partial<PublicTool> = {}) =>
    ({ slug: name.toLowerCase(), name, alternative_to: alt, ownership: "verified", updated_at: "2026-12-01", pricing: "free", open_source: false, platforms: [], link_ok_at: null, link_fail_since: null, ...extra }) as unknown as PublicTool;
  it("표기가 달라도 같은 열쇠로 묶고, 한 도구는 한 번만, 자기 이름은 뺀다", () => {
    const g = groupAlternatives([t("A", ["Healthchecks.io", "healthchecks io"]), t("B", ["HealthChecks.io"]), t("Notion", ["Notion"])]);
    expect(g.get("healthchecks-io")?.tools.map((x) => x.name)).toEqual(["A", "B"]);
    expect(g.has("notion")).toBe(false);
  });
  it("숫자 문장은 0인 것을 빼고, 질문은 해당 도구가 있을 때만", () => {
    const tools = [t("A", [], { pricing: "free", open_source: true, license: "MIT", platforms: ["linux"] } as Partial<PublicTool>), t("B", [], { pricing: "freemium", platforms: ["linux"] } as Partial<PublicTool>)];
    const f = factsFor(tools);
    expect(countsSentence("ko", f)).toBe(" 무료가 1개, 소유자가 직접 확인한 도구가 2개, 코드가 공개된 도구가 1개예요.");
    expect(countsSentence("en", f)).toBe(" Of these, 1 is free, 2 are owner verified and 1 is open source.");
    const faq = faqFor("ko", tools);
    expect(faq.map((x) => x.q)).toEqual(["무료로 쓸 수 있는 도구는?", "코드가 공개된(오픈소스) 도구는?", "Linux에서 쓸 수 있는 도구는?", "만든 사람이 직접 확인한 도구는?"]);
    expect(faq[0]!.a).toContain("모두 1개예요: A.");
    expect(faq[0]!.a).toContain("일부 기능이 유료인 도구: B.");
    expect(faq[2]!.a).toBe("여기 있는 도구 2개 모두 돼요.");
  });
});

describe("모음 페이지 보강", () => {
  it("짧은 답·숫자·링크 확인 칸·자주 묻는 질문·근거 줄·기준·최근 바뀐 점", async () => {
    await tool({ open_source: 1, license: "MIT" });
    await tool({ pricing: "freemium", linkOk: null });
    await tool({ ownership: "unverified", source: "import_mcp_registry" });
    const res = await ctx.fetchApp(`/ko/collections/${TAG}`);
    expect(res.status).toBe(200);
    const body = await res.text();
    for (const s of [
      "짧은 답", "모음에는 도구가 3개 있어요", "무료가 2개, 소유자가 직접 확인한 도구가 2개, 코드가 공개된 도구가 1개예요", "링크 열림 (주마다 확인)", "2/3",
      "링크 확인", "12월 9일 열림", "확인 전", "자주 묻는 질문", "코드가 공개된(오픈소스) 도구는?", "(MIT)", '"@type":"FAQPage"', '"@type":"ItemList"',
      "근거", "소유자 확인", "DNS 기록", "만든 사람이 직접 올림", "공개 목록에서 가져옴",
      "넣는 기준:", "확인하는 것:", "최근 바뀐 점", "추가 (공개 목록에서 가져옴)",
    ]) expect(body, s).toContain(s);
    const en = await (await ctx.fetchApp(`/collections/${TAG}`)).text();
    for (const s of ["Short answer", "Link check", "Frequently asked questions", "Evidence", "Recent changes", "Published by the maker"]) expect(en, s).toContain(s);
  });
});

describe("「X 대신」 페이지", () => {
  it("주인 확인된 도구 2개면 페이지를 열지 않고(404·noindex), 미확인 도구는 세지 않는다", async () => {
    await tool({ tags: [`ans-alt-${RUN}`], alt: [PRODUCT] });
    await tool({ tags: [`ans-alt-${RUN}`], alt: [PRODUCT.toUpperCase()] });
    await tool({ tags: [`ans-alt-${RUN}`], alt: [PRODUCT], ownership: "unverified" });
    const res = await ctx.fetchApp(`/ko/alternatives/${KEY}`);
    expect(res.status).toBe(404);
    const body = await res.text();
    expect(body).toContain("아직 2개뿐이라 페이지를 열지 않았어요");
    expect(body).toContain('name="robots" content="noindex"');
    expect(await (await ctx.fetchApp("/sitemap.xml")).text()).not.toContain(`/alternatives/${KEY}`);
    expect((await ctx.fetchApp("/alternatives/no-such-product-zz")).status).toBe(404);
  });

  it("3개가 되면 생기고, 관계없음·비교표·질문·근거가 나오며 사이트맵·모음에서 이어진다", async () => {
    await tool({ tags: [`ans-alt-${RUN}`], alt: [PRODUCT, "Other Thing"], pricing: "paid", platforms: ["windows"] });
    const res = await ctx.fetchApp(`/ko/alternatives/${KEY}`);
    expect(res.status).toBe(200);
    const body = await res.text();
    for (const s of [
      `${PRODUCT} 대신 쓸 수 있는 개인 개발자의 도구 3개`, "짧은 답", `만든 사람이 ${PRODUCT} 대신 쓸 수 있다고 적은 도구는 3개예요`, `MakerIndex는 ${PRODUCT} 쪽과 관계가 없어요`,
      'href="/ko/takedown"', "한눈에 비교", "링크 확인", "자주 묻는 질문", "근거", "소유자 확인된 도구만:", '"@type":"FAQPage"',
    ]) expect(body, s).toContain(s);
    expect(body).not.toContain("만든 사람이 직접 확인한 도구는?");
    expect(await (await ctx.fetchApp(`/alternatives/${KEY}`)).text()).toContain(`Alternatives to ${PRODUCT}: 3 small tools`);
    expect(await (await ctx.fetchApp("/sitemap.xml")).text()).toContain(`${BASE}/alternatives/${KEY}`);
    const coll = await (await ctx.fetchApp(`/ko/collections/ans-alt-${RUN}`)).text();
    expect(coll).toContain(`href="/ko/alternatives/${KEY}"`);
  });
});
