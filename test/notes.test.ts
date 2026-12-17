// 「참고」(12/17 대표 「시안대로 만들어서 배포해 줘」): 잘못이 아닌 것은 고치라고 하지 않고, 바꾸면 얻는 것과 잃는 것을 나란히 보인다.
// 새 참고를 더할 때 여기에도 넣는다: 잃는 것이나 「그대로 둘 때」가 빠지면 시험이 멈춘다.
import { describe, expect, it, vi } from "vitest";
import type { DeepItem } from "../src/db/deep-check";
import type { FindCheckResult } from "../src/db/find-check";
import type { DeepScrapeItem, GatherKind } from "../src/db/scrape-check";
import type { Lang } from "../src/i18n";
import type { ItemNote } from "../src/lib/report";
import { checkedPage, exampleResult } from "../src/views/v2/checked";
import { deepItems } from "../src/views/v2/deep-say";
import { pageItems, securityItems } from "../src/views/v2/free-say";
import { pick } from "../src/views/v2/layout";
import { reportNotes } from "../src/views/v2/notes";
import { scrapeDeepItems, scrapeItems } from "../src/views/v2/scrape-say";
import { BASE } from "./helpers";

const U = "https://note.example.com/", H = "note.example.com";
type Said = { key: string; area: "page" | "security" | "scrape"; state: string; saw: string; fix?: unknown; note?: ItemNote };
/** 점검 결과 하나만 바꿔 넣는다 */
const withItem = (lang: Lang, part: "items" | "security" | "scrape", key: string, facts: object, state = "no") => {
  const r = { ...exampleResult(lang), url: U } as FindCheckResult;
  (r as unknown as Record<string, unknown>)[part] = (r[part] as { key: string }[]).map((i) => (i.key === key ? { key, state, facts } : i));
  return r;
};
const pageOf = (key: string, facts: object, state = "no") => (lang: Lang) => pageItems(lang, withItem(lang, "items", key, facts, state), BASE).find((i) => i.key === key)! as Said;
/** 날짜에 따라 달라지는 Bing 글은 정해진 날로 본다 */
const on = (day: string, make: (lang: Lang) => Said) => (lang: Lang) => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${day}T00:00:00Z`));
  try {
    return make(lang);
  } finally {
    vi.useRealTimers();
  }
};
const secOf = (key: string, facts: object) => (lang: Lang) => securityItems(lang, withItem(lang, "security", key, facts)).find((i) => i.key === key)! as Said;
const scrOf = (key: string, facts: object, state = "no") => (lang: Lang) => scrapeItems(lang, withItem(lang, "scrape", key, facts, state)).find((i) => i.key === key)! as Said;
const deepOf = (facts: object) => (lang: Lang) => deepItems(lang, U, [{ key: "contact", state: "no", facts } as DeepItem])[0]! as Said;
const takeOf = (key: string, facts: object) => (lang: Lang) => scrapeDeepItems(lang, U, [{ key, state: "info", facts } as DeepScrapeItem], []).find((i) => i.key === key)! as Said;
const kinds = (...k: GatherKind[]) => ({ kinds: k, emails: 0, pages: 30 });

/** 점검에서 나올 수 있는 참고 전부 */
const ALL: Record<string, (lang: Lang) => Said> = {
  "서비스 종류 표시 없음": pageOf("jsonld", {}),
  "사이트맵 없음": pageOf("sitemap", { url: `${U}sitemap.xml` }),
  "robots.txt에 적힌 사이트맵이 없음": pageOf("sitemap", { url: `${U}maps/all.xml` }),
  "사이트맵에 이 페이지가 없음": pageOf("sitemap", { url: `${U}sitemap.xml`, count: 1240, found: false }),
  "대표 주소가 다른 페이지": pageOf("canonical", { href: `${U}guide` }),
  "Bing의 AI 답에서 빠지는 설정": on("2027-01-15", pageOf("noindex", { noarchive: ["meta"] }, "ok")),
  "Bing의 AI 답에서 빠지는 설정(두 곳)": on("2027-01-15", pageOf("noindex", { noarchive: ["meta", "header"] }, "ok")),
  "Bing의 AI 답에서 빠지는 설정(새 설정도 있음)": on("2027-01-15", pageOf("noindex", { noarchive: ["meta"], renewed: "site" }, "ok")),
  "Bing의 새 설정": on("2027-02-01", pageOf("noindex", { grounding: ["meta"] }, "ok")),
  "Bing의 새 설정(두 곳)": on("2027-02-01", pageOf("noindex", { grounding: ["meta", "header"] }, "ok")),
  "AI 학습 막음": pageOf("robots", { blocked: [], training: ["ClaudeBot", "GPTBot"], gemini: true }, "ok"),
  "AI 학습 일부 막음": pageOf("robots", { blocked: [], training: ["ClaudeBot"] }, "ok"),
  "AI 학습 일부와 Gemini 막음": pageOf("robots", { blocked: [], training: ["GPTBot"], gemini: true }, "ok"),
  "AI 학습 막음(공통 표시까지 넷)": pageOf("robots", { blocked: [], training: ["ClaudeBot", "GPTBot"], gemini: true, signal: true }, "ok"),
  "Gemini와 공통 표시": pageOf("robots", { blocked: [], training: [], gemini: true, signal: true }, "ok"),
  "AI 학습과 답을 찾는 로봇까지 막음": pageOf("robots", { blocked: ["OAI-SearchBot"], training: ["ClaudeBot", "GPTBot"] }),
  "Gemini만 막음": pageOf("robots", { blocked: [], training: [], gemini: true }, "ok"),
  "공통 학습 거부 표시": on("2027-01-15", pageOf("robots", { blocked: [], training: [], signal: true }, "ok")),
  "공통 학습 거부 표시(Claude는 따로)": on("2027-01-15", pageOf("robots", { blocked: [], training: [], signal: true, claudeOwn: true }, "ok")),
  "공통 학습 거부 표시(Bing이 따른 뒤)": on("2027-02-01", pageOf("robots", { blocked: [], training: [], signal: true }, "ok")),
  "공통 학습 거부 표시(Bing이 따른 뒤, Claude는 따로)": on("2027-02-01", pageOf("robots", { blocked: [], training: [], signal: true, claudeOwn: true }, "ok")),
  "CSP 없음": secOf("csp", {}),
  "CSP 기록만": secOf("csp", { watching: true }),
  "CSP 느슨함(끼워 넣은 스크립트)": secOf("csp", { have: true, script: "inline", framed: true }),
  "CSP 느슨함(모든 사이트)": secOf("csp", { have: true, script: "wide" }),
  "CSP가 스크립트를 제한하지 않음": secOf("csp", { have: true, script: "none", framed: true }),
  "사칭 메일 지켜보기": secOf("mail", { domain: "example.com", spf: "ok", dmarc: "watch" }),
  "보안 연락처 없음": deepOf({}),
  "보안 연락처 기한 지남": deepOf({ expired: "2026-03-01" }),
  "보안 연락처 빠짐": deepOf({ noContact: true }),
  "원본 코드 지도": scrOf("sourcemap", { maps: ["/app.js.map"], inline: 0, scripts: 1, unread: 0 }),
  "원본 코드 지도(여러 개와 통째로 든 것)": scrOf("sourcemap", { maps: ["/a.js.map", "/b.js.map", "/c.js.map"], inline: 1, scripts: 4, unread: 0 }),
  "이메일 한 개": scrOf("email", { count: 1, first: "hello@example.com" }),
  "이메일 여러 개": scrOf("email", { count: 3, first: "hello@example.com" }),
  "이메일 가리기": scrOf("email", { count: 0, hidden: true }, "ok"),
  "시험 서버 주소": scrOf("internal", { hosts: ["staging.example.com"], scripts: 1 }),
  "시험 서버와 localhost": scrOf("internal", { hosts: ["localhost", "staging.example.com"], scripts: 1 }),
  "localhost만": scrOf("internal", { hosts: ["localhost"], scripts: 1 }),
  "사설 주소만": scrOf("internal", { hosts: ["localhost", "192.168.0.10"], scripts: 1 }),
  "분석 로봇 열림": scrOf("seobots", { blocked: [], open: ["AhrefsBot", "SemrushBot", "MJ12bot"] }),
  "분석 로봇 일부 열림": scrOf("seobots", { blocked: ["AhrefsBot"], open: ["SemrushBot", "MJ12bot"] }),
  "robots.txt 없음": scrOf("seobots", { missing: true, blocked: [], open: ["AhrefsBot", "SemrushBot"] }),
  "분석 로봇 막음": scrOf("seobots", { blocked: ["AhrefsBot", "SemrushBot"], open: [] }, "ok"),
  "한꺼번에 가져가기": takeOf("copy", { pages: 140, tried: 30, got: 30, slowed: 0, ms: 3000, minutes: 1 }),
  "모아 갈 정보: 요금과 사례": takeOf("gather", kinds("pricing", "customers")),
  "모아 갈 정보: 요금만": takeOf("gather", kinds("pricing")),
  "모아 갈 정보: 사례만": takeOf("gather", kinds("customers")),
  "모아 갈 정보: 팀과 문서": takeOf("gather", kinds("team", "docs")),
  "모아 갈 정보: 전부와 이메일": takeOf("gather", { ...kinds("pricing", "customers", "team", "docs"), emails: 4 }),
  "모아 갈 정보: 이메일만": takeOf("gather", { ...kinds(), emails: 1 }),
};

describe("참고의 글", () => {
  it("모든 경우에 얻는 것, 잃는 것, 그대로 둘 때와 바꿀 때가 한국어와 영어로 있다", () => {
    for (const lang of ["ko", "en"] as const)
      for (const [name, make] of Object.entries(ALL)) {
        const i = make(lang), n = i.note, at = `${lang} ${name}`;
        // AI 학습을 막은 것은 통과한 줄(답을 찾는 로봇까지 막았으면 고칠 것)에 붙는다
        expect(i.state, at).toBe(i.key !== "robots" ? "info" : /답을 찾는 로봇까지/.test(name) ? "no" : "ok");
        if (i.state !== "no") expect(i.fix, at).toBeUndefined();
        expect(n, at).toBeDefined();
        for (const k of ["title", "short", "how", "keep", "act", "change"] as const) expect(n![k].trim().length, `${at} ${k}`).toBeGreaterThan(1);
        for (const k of ["gain", "lose"] as const) {
          expect(n![k].length, `${at} ${k}`).toBeGreaterThan(0);
          for (const x of n![k]) expect(x.length, `${at} ${k}`).toBeGreaterThan(8);
        }
        expect(n!.ask.length, at).toBeGreaterThan(40);
        const all = JSON.stringify([i.saw, n]);
        expect(all, at).not.toMatch(/undefined|null|NaN|\[object|\$\{| {2}/);
        if (lang === "en") expect(all, at).not.toMatch(/[가-힣]/);
        else {
          expect(n!.how, at).toMatch(/면$/);
          expect(n!.act, at).toMatch(/세요$/);
        }
        // 확인한 것에는 사실만 적는다. 의견은 얻는 것과 잃는 것에 있다
        for (const saw of [i.saw, n!.saw ?? ""]) expect(saw, at).not.toMatch(/두세요|하세요|편이 (?:좋|나)|you should|better to/i);
      }
  });
  it("멈추거나 되돌리기 어려운 것은 먼저 확인하거나 보여 주게 한다", () => {
    const careful = { ko: /먼저|내 확인을 받아|물어봐 줘|내가 정할게/, en: /first|wait for my OK|ask me|I'll decide/i };
    for (const lang of ["ko", "en"] as const)
      for (const [name, make] of Object.entries(ALL)) {
        if (/종류 표시|사이트맵 없음|사이트맵이 없음|이메일/.test(name) && !/모아 갈/.test(name)) continue; // 더하거나 글자만 바꾸는 것
        expect(make(lang).note!.ask, `${lang} ${name}`).toMatch(careful[lang]);
      }
  });
  it("실제로 본 값만 들어간다", () => {
    expect(ALL["사이트맵에 이 페이지가 없음"]!("ko").saw).toContain("1,240개");
    expect(ALL["이메일 한 개"]!("en").saw).toContain("1 email address ");
    expect(ALL["이메일 여러 개"]!("ko").saw).toContain("3개");
    // Yep은 AhrefsBot을 막을 때만 잃는다
    expect(ALL["분석 로봇 열림"]!("ko").note!.lose.join()).toContain("Yep");
    expect(ALL["분석 로봇 일부 열림"]!("ko").note!.lose.join()).not.toContain("Yep");
    // 조사(이/가, 과/와)
    expect(ALL["모아 갈 정보: 요금과 사례"]!("ko").note!.title).toBe("요금과 고객 사례가 공개되어 있어요");
    expect(ALL["모아 갈 정보: 요금만"]!("ko").note!.title).toBe("요금이 공개되어 있어요");
    expect(ALL["모아 갈 정보: 요금만"]!("en").note!.title).toBe("Your pricing is public");
    expect(ALL["시험 서버와 localhost"]!("ko").note!.ask).toContain("localhost처럼 방문자에게 열리지 않는 주소는");
  });
});

describe("무료 점검 결과의 참고", () => {
  it("예시: 참고 3가지가 따로 나오고, 전체 결과의 링크가 그 줄로 간다", async () => {
    for (const lang of ["ko", "en"] as const) {
      const html = String(await checkedPage({ lang, baseUrl: BASE, result: exampleResult(lang), example: true }));
      const part = html.slice(html.indexOf('id="notes"'), html.indexOf('id="diff"'));
      expect([...part.matchAll(/<details class="nt" id="note-(\w+)"( open)?/g)].map((m) => m[1] + (m[2] ?? ""))).toEqual(["jsonld open", "sourcemap", "seobots"]);
      expect([...html.matchAll(/class="nt-jump" href="#note-(\w+)"/g)].map((m) => m[1])).toEqual(["jsonld", "sourcemap", "seobots"]);
      expect(part).toContain(lang === "ko" ? "참고 3가지" : "3 to note");
      expect(part).toContain(lang === "ko" ? "넣으면 얻는 것" : "What you gain by adding it");
      // 한 번에 복사할 글에는 참고가 들어가지 않는다
      const copy = [...html.matchAll(/data-copytext="([^"]*)"/g)].map((m) => m[1]).join("\n");
      expect(copy).not.toMatch(/JSON-LD|source map|SemrushBot/);
      expect(html).toContain('id="i-chat"');
    }
  });
  it("참고가 없으면 구역도 없다", async () => {
    const r = exampleResult("ko"), ok = <T extends { key: string }>(xs: T[], key: string, facts: object, state = "ok") => xs.map((i) => (i.key === key ? { ...i, state, facts } : i)) as T[];
    r.items = ok(r.items, "jsonld", { type: "SoftwareApplication" });
    r.scrape = ok(ok(r.scrape!, "sourcemap", { maps: [], inline: 0, scripts: 1, unread: 0 }), "seobots", { error: true }, "na");
    const html = String(await checkedPage({ lang: "ko", baseUrl: BASE, result: r }));
    expect(html).not.toContain('id="notes"');
    expect(html).not.toContain("nt-jump");
  });
  it("남의 사이트에서 온 글은 글자로만 보인다", async () => {
    const r = exampleResult("ko"), evil = '/a"><img src=x onerror=alert(1)>.map';
    r.scrape = r.scrape!.map((i) => (i.key === "sourcemap" ? { ...i, facts: { maps: [evil], inline: 0, scripts: 1, unread: 0 } } : i)) as typeof r.scrape;
    expect(String(await checkedPage({ lang: "ko", baseUrl: BASE, result: r }))).not.toContain("<img src=x");
  });
});

describe("조사 리포트의 참고", () => {
  const items = (lang: Lang) => [ALL["서비스 종류 표시 없음"]!, ALL["보안 연락처 없음"]!, ALL["모아 갈 정보: 요금과 사례"]!].map((f) => f(lang));
  it("고칠 것의 수에 넣지 않았다고 적고, 고칠 것이 없으면 그 말을 뺀다", () => {
    const ko = reportNotes(pick("ko"), items("ko"), 9), en = reportNotes(pick("en"), items("en"), 9);
    expect(ko).toContain("참고 3가지: 바꿀지 말지는 보고 정하세요");
    expect(ko).toContain("잘못된 것은 아니라서 고칠 것 9건에는 넣지 않았어요.");
    expect(en).toContain("None of these is a mistake, so they're not among the 9 fixes.");
    expect((ko.match(/<details class="nt" /g) ?? []).length).toBe(3);
    expect(reportNotes(pick("ko"), items("ko"), 0)).toContain("잘못된 것은 아니에요. 바꾸면");
    expect(reportNotes(pick("en"), items("en").slice(0, 1), 1)).toContain("1 to note: change it or leave it");
  });
  it("12/17 전에 만든 리포트(글이 없는 참고)에는 구역을 만들지 않는다", () => {
    expect(reportNotes(pick("ko"), items("ko").map(({ note: _, ...i }) => i), 9)).toBe("");
  });
  it("주소는 조사한 사이트의 것이다", () => {
    for (const i of [ALL["보안 연락처 없음"]!, ALL["한꺼번에 가져가기"]!, ALL["모아 갈 정보: 사례만"]!]) expect(i("ko").note!.ask).toContain(H);
  });
});
