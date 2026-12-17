// 「AI가 내 서비스를 학습했을까요?」: 무료 점검 결과의 세 줄, 샘플 리포트의 표, 「배우다」를 쓰지 않기(대표 12/17, 시안 design/mockup-learned)
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AI_MAKERS } from "../src/data/ai-cutoffs";
import { type CheckFacts, type FindCheckResult, GEMINI_TOKEN, TRAINING_SIGNAL } from "../src/db/find-check";
import { compare, learned, readLaunch } from "../src/lib/learned";
import { checkedPage, exampleResult } from "../src/views/v2/checked";
import { V2_JS } from "../src/views/v2/layout";
import { SAMPLE_LAUNCH, SAMPLE_MEMORY } from "../src/views/v2/learned-part";
import { BASE, startApp } from "./helpers";
import { checkLinks, checkNoKorean, checkScripts, checkShape, ko, visible } from "./page-checks";

type Robots = CheckFacts["robots"];
const ALL: Robots = { blocked: [], training: ["GPTBot", "ClaudeBot"], gemini: true };
const page = async (lang: "ko" | "en", robots: Robots, change: (r: FindCheckResult) => void = () => {}, state: "ok" | "no" | "na" = "ok") => {
  const r = structuredClone(exampleResult(lang)) as FindCheckResult;
  Object.assign(r.items.find((i) => i.key === "robots")!, { state, facts: robots });
  change(r);
  return String(await checkedPage({ lang, baseUrl: BASE, result: r }));
};
/** 첫 줄과 요약 칸 */
const first = (h: string) => h.slice(h.indexOf('<ol class="panel lq">'), h.indexOf("data-launch-mark"));
const card = (h: string) => h.slice(h.indexOf('trio-card wide"'), h.indexOf("</a>", h.indexOf('trio-card wide"')));

describe("무료 점검 결과의 첫 줄(학습할 수 있게 열려 있나)", () => {
  it("막지 않았으면 그렇게 적고, 글을 거의 읽지 못했으면 함께 알린다", async () => {
    const h = await page("ko", {}, (r) => Object.assign(r.items.find((i) => i.key === "text")!, { state: "ok", facts: { chars: 4000, sample: "글" } }));
    expect(first(h)).toContain("robots.txt에서 ChatGPT, Claude, Gemini의 학습을 막지 않았어요.</p>");
    expect(card(h)).toContain("<b>학습할 수 있게</b> 열려 있어요");
    expect(first(await page("ko", {}))).toContain("읽을 수 있는 글이 거의 없어요");
    expect(first(await page("en", { missing: true }))).toContain("You have no robots.txt");
  });

  it("막은 AI의 이름을 정확히 적고, 얻는 것과 잃는 것으로 잇는다", async () => {
    const all = await page("ko", ALL);
    expect(first(all)).toContain("AI 학습을 막고 있어요(GPTBot, ClaudeBot, Google-Extended). 막아 둔 동안에는 앞으로 나올 AI가");
    expect(card(all)).toContain("AI 학습이 막혀 있어요");
    for (const h of [all, await page("ko", { blocked: [], gemini: true }), await page("ko", { blocked: [], signal: true })]) {
      expect(first(h)).toContain('href="#note-robots"');
      expect(h).toContain('id="note-robots"');
    }
    expect(first(await page("ko", { blocked: [], gemini: true }))).toContain("Gemini의 학습만 막고 있어요(Google-Extended)");
    const one = await page("ko", { blocked: [], training: ["GPTBot"] });
    expect(first(one)).toContain("ChatGPT의 학습만 막고 있어요(GPTBot). 막아 둔 동안에는 앞으로 나올 ChatGPT가");
    expect(card(one)).toContain("AI 학습이 일부 막혀 있어요");
    const two = await page("en", { blocked: [], training: ["GPTBot", "ClaudeBot"] });
    expect(first(two)).toContain("blocks training for ChatGPT and Claude (GPTBot, ClaudeBot). While it does, future ChatGPT and Claude models");
    expect(first(await page("en", { blocked: [], gemini: true, training: [], signal: true }))).toContain(`Claude and Gemini (${GEMINI_TOKEN}, ${TRAINING_SIGNAL})`);
    expect(first(await page("ko", { blocked: [], signal: true }))).toContain("이 표시를 따르는 AI 회사는");
  });

  it("보지 못한 것은 열려 있다고 하지 않는다", async () => {
    const unread = await page("ko", { error: true }, undefined, "na");
    expect(first(unread)).toContain("robots.txt를 읽지 못해서 확인하지 못했어요.");
    expect(card(unread)).not.toContain("학습할 수 있게</b>");
    const shut = await page("ko", { missing: true }, (r) => Object.assign(r.items.find((i) => i.key === "opens")!, { state: "no", facts: { status: 403, reason: "refused" } }));
    expect(first(shut)).toContain("다른 곳에서 막고 있는지는 확인하지 못했어요");
    expect(card(shut)).not.toContain("학습할 수 있게</b>");
  });

  it("통과한 수와 고칠 것의 수는 그대로다", async () => {
    const said = (h: string) => [h.match(/<h1[^>]*>[\s\S]*?<\/h1>/)![0], ...h.slice(h.indexOf('class="trio-cards'), h.indexOf('trio-card wide"')).matchAll(/개 중 <b>\d+개<\/b>/g)].join();
    expect(said(await page("ko", ALL))).toBe(said(await page("ko", {})));
  });
});

describe("연 달을 고르는 칸", () => {
  it("2017년 이전은 하나로 묶고, 어느 해를 골라도 결과가 같다", () => {
    const now = { y: 2026, m: 12 };
    expect(readLaunch("2012", "3", now)).toEqual({ y: 2017, m: 3 });
    expect([readLaunch("2027", "1", now), readLaunch("1200", "1", now), readLaunch("2026", "13", now), readLaunch(undefined, "1", now)]).toEqual(["future", null, null, null]);
    const at = (y: number, m: number) => compare({ y, m }).map((x) => [x.state, x.first?.name, x.firstIsOldest]);
    expect(at(2017, 12)).toEqual(at(2010, 1));
  });

  it("스크립트에 문법 오류가 없고, 결과 그림을 그 자리에 넣는다", () => {
    expect(() => new Function(V2_JS)).not.toThrow();
    for (const id of ["launch-out", "launch-err", "data-launch-mark"]) expect(V2_JS).toContain(id);
  });
});

describe("샘플 리포트의 표", () => {
  it("모델별 수를 더하면 같은 화면의 종류별 합계와 같고, 글과 날짜가 맞는다", () => {
    const models = AI_MAKERS.flatMap((x) => x.models), sum = (k: number) => SAMPLE_MEMORY.filter((_, i) => i % 3 === k).reduce((a, [, hit, n]) => [a[0]! + hit, a[1]! + n], [0, 0]);
    expect([sum(0), sum(1), sum(2)]).toEqual([[0, 96], [0, 96], [1, 48]]);
    for (const [api, hit] of SAMPLE_MEMORY) {
      const m = models.find((x) => x.api === api);
      expect(m, api).toBeTruthy();
      expect(learned(SAMPLE_LAUNCH, m!), api).toBe(api.startsWith("gemini") ? "short" : "yes");
      if (hit) expect(learned(SAMPLE_LAUNCH, m!), api).toBe("yes");
    }
  });
});

describe("화면", () => {
  const PATHS = ["/", "/audit", "/audit/sample", "/audit/example", "/pricing", "/makers/check", "/makers/check?example=1", "/makers/learned", "/makers/learned?y=2012&m=3", "/makers/learned?y=2026&m=3", "/makers/learned?y=2026&m=12", "/makers/launch", "/research", "/research/ai-readability-2026-12", "/about"];
  const html = new Map<string, string>();
  let app: Awaited<ReturnType<typeof startApp>>;
  beforeAll(async () => {
    app = await startApp({ NEW_DESIGN: "2" });
    for (const p of PATHS) for (const q of [p, ko(p)]) {
      const res = await app.fetchApp(q);
      expect(res.status, q).toBe(200);
      html.set(q, await res.text());
    }
  }, 60_000);
  afterAll(() => app.dispose());

  it("AI 이야기에 「배우다」를 쓰지 않는다(출시 안내의 「배운 점을 쓴 글」은 사람 이야기라 둔다)", () => {
    for (const [p, h] of html) expect(h.replace(/배운 점을 쓴 글/g, "").match(/.{0,20}배(우|운|울|웠|워|움|웁).{0,12}/)?.[0], p).toBeUndefined();
  });

  it("결과 예시와 시작 화면, 샘플이 서로 이어지고 아이콘이 모두 있다", async () => {
    const parts = new Map([...html].filter(([p]) => /check|learned|sample/.test(p)));
    for (const [p, h] of parts) {
      checkShape(p, h);
      checkScripts(p, h);
      if (!p.startsWith("/ko")) checkNoKorean(p, h);
      for (const [, n] of h.matchAll(/href="#i-([a-z]+)"/g)) expect(h, `${p} ${n}`).toContain(`<symbol id="i-${n}"`);
    }
    await checkLinks(parts, app.fetchApp, ["/docs/api"]);
    const ex = html.get(ko("/makers/check?example=1"))!;
    for (const n of ["check", "clock", "close", "info"]) expect(ex).toContain(`<symbol id="i-${n}"`);
    expect(ex).toContain('<option value="2026" selected>');
    expect(ex).toContain('<option value="3" selected>');
    expect(ex).toContain('action="/ko/makers/learned" method="get" data-launch>');
    // 실제 점검에서는 고른 달을 그 창에만 남겨 같은 사이트의 조사 주문에 채운다(예시와 남의 플랫폼은 남기지 않음)
    const real = String(await checkedPage({ lang: "ko", baseUrl: BASE, result: { ...structuredClone(exampleResult("ko")), url: "https://www.duresem.example/" } as FindCheckResult }));
    expect(real).toContain('data-launch data-site="duresem.example">');
    expect(real).toContain("이 창을 닫을 때까지 내 브라우저에만 남아요");
    expect(V2_JS).toContain('sessionStorage.setItem("mi-launch"');
    expect(visible(html.get(ko("/makers/learned?y=2012&m=3"))!)).toContain("2017년 이전에 열었어요");
    expect(visible(html.get("/makers/learned?y=2012&m=3")!)).toContain("Launched before 2018");
    expect(visible(html.get(ko("/makers/check"))!)).toContain("한 번에 다섯 가지를 받아요");
  }, 60_000);
});
