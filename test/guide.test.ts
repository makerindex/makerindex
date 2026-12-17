// 「하면 이런 점이 좋아요」 안내(views/guide.ts): 실제로 되는 것만 보여 주는지
import { describe, expect, it } from "vitest";
import type { Card } from "../src/lib/card";
import { emptyFields, fillGuide, nextSteps, verifyGuide } from "../src/views/guide";

const card = (o: Partial<Card> = {}) =>
  ({ kind: "web", pricing: "free", pricing_note: null, install: null, mcp_url: null, languages: ["ko"], alternative_to: ["Notion"], ...o }) as Card;

describe("화면 안내", () => {
  it("그 서비스에 해당하는 빈 항목만 알려 준다", () => {
    expect(emptyFields(card(), true)).toEqual([]);
    expect(emptyFields(card({ pricing: "paid" }), true)).toEqual(["pricing_note"]);
    expect(emptyFields(card({ kind: "script" }), true)).toEqual(["install"]);
    expect(emptyFields(card({ kind: "mcp_server" }), true)).toEqual(["install", "mcp_url"]);
    // 대체 제품은 소유자가 확인된 카드에서만 AI에게 보인다
    expect(emptyFields(card({ alternative_to: [], languages: [] }), false)).toEqual(["languages"]);
    expect(emptyFields(card({ alternative_to: [], languages: [] }), true)).toEqual(["languages", "alternative_to"]);
    expect(String(fillGuide("ko", [], {}, false))).toBe("");
    expect(String(fillGuide("en", ["install"], {}, false))).toContain(">Fill it in</a>");
  });

  it("배지는 공개된 것에만, 자동 반영은 저장소로 올린 것에만 권한다", async () => {
    const site = String(await nextSteps("ko", "a-b", { published: true, repo: false }));
    expect(site).toContain('href="/ko/dashboard/tools/a-b#badge"');
    expect(site).not.toContain("새 버전");
    const repo = String(await nextSteps("en", "a-b", { published: false, repo: true }));
    expect(repo).not.toContain("#badge");
    expect(repo).toContain('href="/makers#how"');
  });

  it("올린 다음 내 사이트 점검과 내 AI에서 검색해 보기로 잇는다(12/17)", async () => {
    const site = String(await nextSteps("ko", "a-b", { published: true, repo: false, url: "https://a.example/x?y=1" }));
    expect(site).toContain('href="/ko/makers/check?url=https%3A%2F%2Fa.example%2Fx%3Fy%3D1"');
    expect(site).toContain('href="/ko/connect"');
    const hidden = String(await nextSteps("en", "a-b", { published: false, repo: false }));
    expect(hidden).toContain('href="/makers/check"');
    expect(hidden).not.toContain("/connect");
  });

  it("추천이나 순위를 약속하지 않는다", async () => {
    for (const lang of ["ko", "en"] as const) {
      const all = [verifyGuide(lang, true), verifyGuide(lang, false), nextSteps(lang, "x", { published: true, repo: true })];
      const text = (await Promise.all(all)).map(String).join("\n");
      expect(text).not.toMatch(/추천해 줘요|순위가 올라|상위 노출|반드시|guarantee|rank higher|will recommend/i);
    }
  });
});
