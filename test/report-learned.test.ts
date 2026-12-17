// 고객이 알려 준 「처음 연 때」를 조사 리포트에 쓰기(할 일 75): 저장하는 세 가지 모양을 계산에 맞게 읽고, 경우마다 맞는 글을 보인다
import { describe, expect, it } from "vitest";
import { AI_MAKERS } from "../src/data/ai-cutoffs";
import { launchSpan, learnedIn } from "../src/lib/learned";
import type { ReportData } from "../src/lib/report";
import { learnedPanel } from "../src/views/v2/report-learned";
import { visible } from "./page-checks";

const model = (api: string) => AI_MAKERS.flatMap((x) => x.models).find((m) => m.api === api)!;
const IDS = [["gpt-6-luna", "ChatGPT"], ["gpt-6.1-terra", "ChatGPT"], ["claude-haiku-5-5", "Claude"], ["gemini-3.8-flash", "Gemini"]] as const;
const panel = (launched: string | undefined, hit: Partial<Record<(typeof IDS)[number][0], number>> = {}, lang: "ko" | "en" = "ko") =>
  learnedPanel({
    lang, launched, from: "2026-12-17T00:00:00Z", service: { name: lang === "ko" ? "두레셈" : "Duresem", aliases: [], host: "duresem.example" },
    models: IDS.map(([id, ai]) => ({ id, ai, tier: "mid", web: 1, memory: 2, mem: { n: 16, hit: hit[id] ?? 0 } })),
  } as unknown as ReportData);
const count = (h: string, s: string) => h.split(`class="ltag ${s}"`).length - 1;
const until = { y: 2026, m: 12 };

describe("주문에 적은 모양 읽기", () => {
  it("달까지 · 연도만 · 2017년 이전", () => {
    expect(launchSpan("2024-05", until)).toEqual([{ y: 2024, m: 5 }, { y: 2024, m: 5 }]);
    expect(launchSpan("2024", until)).toEqual([{ y: 2024, m: 1 }, { y: 2024, m: 12 }]);
    expect(launchSpan("old", until)).toEqual([{ y: 2017, m: 1 }, { y: 2017, m: 12 }]);
    expect(launchSpan("2026", { y: 2026, m: 9 })).toEqual([{ y: 2026, m: 1 }, { y: 2026, m: 9 }]);
    for (const x of [null, undefined, "", "2024-13", "2024-5", "1999-01", "x", "2027", "2027-01"]) expect(launchSpan(x, until), String(x)).toBeNull();
  });
  it("오래된 서비스를 「학습할 수 없었다」고 하지 않고, 달에 따라 다르면 모른다고 한다", () => {
    for (const s of ["2024-05", "2024", "old"]) for (const [id] of IDS) expect(learnedIn(launchSpan(s, until)!, model(id)), `${s} ${id}`).toBe("yes");
    for (const [id] of IDS) expect(learnedIn(launchSpan("2026", until)!, model(id)), id).toBe("maybe");
    expect(learnedIn(launchSpan("2026-03", until)!, model("gemini-3.8-flash"))).toBe("short");
    expect(learnedIn(launchSpan("2026-11", until)!, model("claude-haiku-5-5"))).toBe("no");
  });
});

describe("리포트의 학습 마감 장", () => {
  it("알려 주지 않았으면 예전 그대로다", () => {
    const h = panel(undefined);
    expect(h).toContain("검색하지 않고 답한 AI는 2026년 6월까지의 글로만 학습했어요");
    expect(h).toContain("서비스를 연 달을 넣어 확인하기");
    expect(h).not.toContain("ltag");
  });
  it("시간이 있었는데 나오지 않았을 때", () => {
    const h = panel("2026-03"), t = visible(h);
    expect([count(h, "yes"), count(h, "short"), count(h, "no")]).toEqual([3, 1, 0]);
    for (const s of ["학습할 시간이 있었던 모델도 두레셈을 말하지 않았어요", "두레셈을 2026년 3월에 연 것으로 보고", "다룬 글이 적어서일 수 있어요", "시간이 두 달이 안 되면"]) expect(t).toContain(s);
    expect(h).toContain('href="/ko/makers/learned?y=2026&amp;m=3"');
    expect(visible(panel("2026-03", {}, "en"))).toContain("You told us Duresem launched in March 2026, so we checked");
  });
  it("2017년 이전과 연도만 고른 주문도 시간이 있었다고 나온다", () => {
    for (const s of ["old", "2024"]) expect(count(panel(s), "yes"), s).toBe(4);
    expect(visible(panel("old"))).toContain("두레셈을 2017년 이전에 연 것으로 보고");
    expect(visible(panel("old", {}, "en"))).toContain("You told us Duresem launched before 2018, so we checked");
    expect(visible(panel("2024"))).toContain("두레셈을 2024년에 연 것으로 보고");
    expect(visible(panel("2024", {}, "en"))).toContain("launched in 2024, so");
  });
  it("연도만 알아서 판단할 수 없으면 달을 고르는 곳으로 잇는다", () => {
    const h = panel("2026"), t = visible(h);
    expect(count(h, "maybe")).toBe(4);
    for (const s of ["연 달에 따라 학습할 시간이 달라져요", "2026년 몇 월에 열었는지 몰라서", "연 달을 골라 확인하기"]) expect(t).toContain(s);
    expect(h).toContain('href="/ko/makers/learned"');
  });
  it("최근에 연 것은 잘못이 아니라고 적는다", () => {
    const h = panel("2026-11"), t = visible(h);
    expect(count(h, "no")).toBe(4);
    for (const s of ["이 모델들은 두레셈을 학습할 시간이 없었어요", "최근에 연 것은 잘못이 아니라서"]) expect(t).toContain(s);
    expect(visible(panel("2026-05"))).toContain("학습할 시간이 거의 없었어요");
    expect(visible(panel("2026-11", {}, "en"))).toContain("These models had no time to learn about Duresem");
  });
  it("검색하지 않아도 나왔을 때: 시간이 없었던 모델만 말했으면 답을 읽어 보라고 한다", () => {
    const t = visible(panel("2026-03", { "gpt-6-luna": 2 }));
    expect(t).toContain("검색하지 않아도 두레셈을 말한 모델이 있어요");
    expect(t).toContain("이미 두레셈을 학습한 모델이 있다는 뜻이에요");
    const odd = visible(panel("2026-11", { "gpt-6-luna": 1 }));
    expect(odd).toContain("학습할 시간이 없었던 모델이 두레셈을 1번 말했어요");
    expect(odd).not.toContain("이미 두레셈을 학습한 모델이 있다는 뜻");
    expect(visible(panel("2026-11", { "gpt-6-luna": 1 }, "en"))).toContain("still mentioned it once");
  });
  it("이름에 든 태그는 글자로만 나온다", () => {
    const d = { lang: "ko", launched: "2024-05", from: "2026-12-17T00:00:00Z", service: { name: "<img src=x>", aliases: [], host: "a.example" }, models: [{ id: "gpt-6-luna", ai: "ChatGPT", tier: "light", web: 1, memory: 2, mem: { n: 2, hit: 0 } }] } as unknown as ReportData;
    expect(learnedPanel(d)).not.toContain("<img");
  });
});
