// 무료 점검 결과를 주소 없이 통계에 쓰기(12/17 대표 결정, 개편안 할 일 76). 고르는 칸·빼기 버튼 없이 처리방침·약관에만 적는다
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { forgetCheckStats, saveCheckStats, statsDomain, statsItems } from "../src/db/check-stats";
import { cleanupCheckStats } from "../src/db/keep";
import { exampleResult } from "../src/views/v2/checked";
import { BASE, startApp } from "./helpers";

let app: Awaited<ReturnType<typeof startApp>>;
beforeAll(async () => {
  app = await startApp({ NEW_DESIGN: "1" });
}, 60_000);
afterAll(async () => {
  await app.dispose();
});

const db = () => app.env.DB;
const count = async () => (await db().prepare("SELECT COUNT(*) AS n FROM check_stats").first<{ n: number }>())!.n;
const browser = { "content-type": "application/x-www-form-urlencoded", "user-agent": "Mozilla/5.0 (Windows NT 10.0) Chrome/140", "sec-fetch-mode": "navigate", "cf-connecting-ip": "203.0.113.9" };

describe("저장하는 것", () => {
  it("주소·확인 내용은 없고 상태만, 도메인은 알아볼 수 없는 값으로", async () => {
    const r = exampleResult("ko");
    const t = await saveCheckStats(db(), r, "2026-12-17");
    expect(t).not.toBeNull();
    const row = await db().prepare("SELECT * FROM check_stats WHERE id = ?").bind(t).first<Record<string, string>>();
    const all = JSON.stringify(row);
    expect(all).not.toContain(new URL(r.url).hostname);
    expect(all).not.toContain("://");
    expect(row!.site).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.parse(row!.items!)).toEqual(statsItems(r));
    for (const v of Object.values(JSON.parse(row!.items!) as Record<string, Record<string, string>>)) for (const s of Object.values(v)) expect(["ok", "no", "na"]).toContain(s);
  });

  it("같은 사이트는 www가 있어도 같은 값, 다른 사이트는 다른 값", async () => {
    const r = exampleResult("en");
    const a = await saveCheckStats(db(), { ...r, url: "https://www.same.example/", final: undefined }, "2026-12-17");
    const b = await saveCheckStats(db(), { ...r, url: "https://same.example/pricing", final: undefined }, "2026-12-17");
    const c = await saveCheckStats(db(), { ...r, url: "https://other.example/", final: undefined }, "2026-12-17");
    const site = async (id: number) => (await db().prepare("SELECT site FROM check_stats WHERE id = ?").bind(id).first<{ site: string }>())!.site;
    expect(await site(a!)).toBe(await site(b!));
    expect(await site(a!)).not.toBe(await site(c!));
    expect(statsDomain("https://WWW.Same.Example/x")).toBe("same.example");
  });

  it("메일로 온 도메인으로 지우기, 1년 뒤 정리", async () => {
    const r = { ...exampleResult("ko"), url: "https://forget.example/", final: undefined };
    await saveCheckStats(db(), r, "2026-12-17");
    await saveCheckStats(db(), { ...r, url: "https://www.forget.example/a" }, "2026-12-17");
    expect(await forgetCheckStats(db(), "https://www.Forget.example/")).toBe(2);

    const before = await count();
    await saveCheckStats(db(), r, "2025-12-01", new Date("2025-12-01T00:00:00Z"));
    expect(await count()).toBe(before + 1);
    await cleanupCheckStats(db(), new Date("2026-12-17T00:00:00Z"));
    expect(await count()).toBe(before);
  });
});

describe("화면", () => {
  const check = (body: Record<string, string>, headers = browser) =>
    app.fetchApp("/ko/makers/check", { method: "POST", headers, body: new URLSearchParams(body) });

  it("브라우저로 점검하면 저장하고, 결과 화면에는 통계 알림·빼기 버튼이 없다", async () => {
    const before = await count();
    const h = await (await check({ url: `${BASE}/audit` })).text();
    await app.settle();
    expect(await count()).toBe(before + 1);
    for (const w of ["stat-note", "통계에서 빼기", "stats-remove", "no_stats", 'name="sig"']) expect(h).not.toContain(w);
    expect((await app.fetchApp("/ko/makers/check/stats-remove", { method: "POST", headers: browser, body: "id=1&sig=x" })).status).toBe(404);
  });

  it("로봇·운영자 자기 확인은 저장하지 않는다", async () => {
    const before = await count();
    await check({ url: `${BASE}/audit` }, { ...browser, "user-agent": "Mozilla/5.0 makerindex-selftest" });
    await check({ url: `${BASE}/audit` }, { ...browser, "user-agent": "GPTBot/1.0" });
    await app.settle();
    expect(await count()).toBe(before);
  });

  it("시작 화면에 체크가 없고, 처리방침과 약관에 통계 글", async () => {
    const start = await (await app.fetchApp("/ko/makers/check")).text();
    for (const w of ["no_stats", "stat-opt", "통계에 쓰지 않기"]) expect(start).not.toContain(w);
    expect(start).toContain("주소는 저장하지 않아요");
    expect(start).not.toContain("주소와 결과는 저장하지 않아요");
    for (const [p, words] of [
      ["/ko/privacy", ["항목마다 결과", "1년 뒤 지웁니다", "메일로 도메인을 알려 주시면"]],
      ["/privacy", ["result of each item", "deleted after one year", "email us the domain"]],
      ["/ko/terms", ["주소 없이 항목별 결과를 연구 통계에"]],
      ["/terms", ["without the address, in research statistics"]],
    ] as const) {
      const h = await (await app.fetchApp(p)).text();
      for (const w of words) expect(h, `${p}: ${w}`).toContain(w);
      for (const w of ["통계에서 빼기", "쓰지 않기", "Remove from statistics", "opt out"]) expect(h, `${p}: ${w}`).not.toContain(w);
    }
    const home = await (await app.fetchApp("/ko")).text();
    expect(home).toContain("로그인 없이, 주소는 저장하지 않아요.");
    expect(home).not.toContain("결과 화면에서 뺄 수 있어요");
  });
});

