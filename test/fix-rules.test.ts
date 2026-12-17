// 「고칠 것」 문장 전체가 제안의 원칙을 지키는지(12/17 「점검 제안의 득실 조사」 8장, 할 일 70).
// 점검에서 나올 수 있는 고칠 것을 모두 만들어 두 언어로 본다. 새 제안을 더하면 여기 MATRIX에도 넣고, 멈추거나 되돌리기 어려운 일인지(risky) 정해야 한다.
//  1. 로그인을 풀거나 봇 차단·방화벽을 끄라고 하지 않는다.
//  2. 지우기, 막기, 응답 헤더·주소 이동·robots.txt·DNS 바꾸기, 키 폐기처럼 멈추거나 되돌리기 어려운 일은 먼저 보여 주고 확인받거나 주인에게 먼저 묻는다.
//  3. 글을 쓰게 하는 문장에는 없는 내용을 지어내지 말라고 적는다.
//  4. 고칠 것은 정말 잘못된 것(no)에만 붙는다. 우리가 못 본 것(na)에는 주인이 직접 확인할 일만 붙는다.
import { describe, expect, it } from "vitest";
import { DEEP_KEYS, type DeepItem } from "../src/db/deep-check";
import { CHECK_KEYS, type FindCheckResult } from "../src/db/find-check";
import { SCRAPE_KEYS } from "../src/db/scrape-check";
import { SECURITY_KEYS } from "../src/db/security-check";
import type { Lang } from "../src/i18n";
import type { ReportData } from "../src/lib/report";
import { exampleResult } from "../src/views/v2/checked";
import { deepItems } from "../src/views/v2/deep-say";
import { type FreeFix, pageItems, securityItems } from "../src/views/v2/free-say";
import { guard } from "../src/views/v2/guard";
import { reportTasks } from "../src/views/v2/report-tasks";
import { scrapeItems } from "../src/views/v2/scrape-say";
import { BASE } from "./helpers";

const HOME = "https://fix.example.com/", INNER = "https://fix.example.com/guide";
type Made = { state: string; fix?: FreeFix };
/** 점검 결과 하나만 바꿔 넣는다 */
const withItem = (lang: Lang, part: "items" | "security" | "scrape", key: string, facts: object, url = HOME) => {
  const r = { ...exampleResult(lang), url } as FindCheckResult;
  (r as unknown as Record<string, unknown>)[part] = (r[part] as { key: string }[]).map((i) => (i.key === key ? { key, state: "no", facts } : i));
  return r;
};
const page = (key: string, facts: object, url = HOME) => (lang: Lang) => pageItems(lang, withItem(lang, "items", key, facts, url), BASE).find((i) => i.key === key)! as Made;
const sec = (key: string, facts: object) => (lang: Lang) => securityItems(lang, withItem(lang, "security", key, facts)).find((i) => i.key === key)! as Made;
const scr = (key: string, facts: object) => (lang: Lang) => scrapeItems(lang, withItem(lang, "scrape", key, facts)).find((i) => i.key === key)! as Made;
const deep = (key: string, facts: object) => (lang: Lang) => deepItems(lang, HOME, [{ key, state: "no", facts } as DeepItem])[0]! as Made;
/** AI가 틀리게 말한 내용(조사 리포트에만 있는 고칠 것) */
const facts = (lang: Lang): Made => {
  const d = { service: { name: "FixIt", host: "fix.example.com" }, site: { items: [] }, engines: {}, told: {}, searches: [], sources: { top: [] }, naming: { fixes: [{ fact: "FixIt is free for one project." }], wrong: 2, by: [{ mode: "web", wrong: 1 }] } } as unknown as Omit<ReportData, "tasks" | "samples" | "tries">;
  const t = reportTasks(lang, d).find((x) => x.key === "facts:wrong")!;
  return { state: "no", fix: { todo: t.todo, why: t.why, ask: t.ask!, who: "ai" } };
};

/** [이름, 만들기, 점검 이름, 멈추거나 되돌리기 어려운 일인가, 글을 쓰게 하는가] */
type Case = [string, (lang: Lang) => Made, string, boolean, boolean?];
const MATRIX: Case[] = [
  ["점검 로봇이 거절당함(403)", page("opens", { status: 403, reason: "refused" }), "opens", false],
  ["사람 확인 화면", page("opens", { status: 403, reason: "challenge" }), "opens", false],
  ["인증서 오류로 안 열림", page("opens", { status: 526, reason: "cert" }), "opens", false],
  ["연결 안 됨", page("opens", { reason: "network" }), "opens", false],
  ["시간 초과", page("opens", { reason: "timeout" }), "opens", false],
  // 이미 있는 주소 이동을 바꾼다
  ["주소 이동이 반복됨", page("opens", { reason: "redirect" }), "opens", true],
  ["웹페이지가 아님", page("opens", { status: 200, type: "application/json", reason: "not_html" }), "opens", false],
  // 없는 페이지에서 새 주소로 넘기는 것뿐이라 멈출 것이 없다
  ["없는 페이지(404)", page("opens", { status: 404, reason: "error" }), "opens", false],
  ["서버 오류(500)", page("opens", { status: 500, reason: "error" }), "opens", false],
  ["검색 로봇을 막음(첫 화면)", page("robots", { blocked: ["Googlebot", "OAI-SearchBot"], training: [] }), "robots", true],
  ["검색 로봇을 막음(다른 페이지)", page("robots", { blocked: ["Bingbot"], training: [] }, INNER), "robots", true],
  // 첫 화면을 검색에 내보내는 것은 되돌리기 쉽고 멈출 것이 없다
  ["첫 화면의 noindex", page("noindex", { found: ["noindex"], where: ["meta"] }), "noindex", false],
  ["다른 페이지의 noindex", page("noindex", { found: ["noindex"], where: ["meta"] }, INNER), "noindex", true],
  ["nosnippet", page("noindex", { found: ["nosnippet"], where: ["header"] }), "noindex", true],
  ["대표 주소가 다른 사이트", page("canonical", { href: "https://other.example.org/", kind: "site" }), "canonical", true],
  ["글이 자바스크립트로만 보임", page("text", { chars: 20, sample: "Loading" }), "text", false, true],
  ["제목이 없음", page("meta", { descLen: 80 }), "meta", false, true],
  ["설명이 없음", page("meta", { title: "FixIt" }), "meta", false, true],
  ["http가 https로 안 넘어감", sec("https", {}), "https", true],
  ["인증서 문제", sec("cert", {}), "cert", false],
  ["HSTS 없음", sec("hsts", {}), "hsts", true],
  ["HSTS 꺼짐", sec("hsts", { off: true }), "hsts", true],
  ["nosniff 없음", sec("nosniff", {}), "nosniff", true],
  ["SPF·DMARC 모두 없음", sec("mail", { domain: "fix.example.com", spf: "missing", dmarc: "missing" }), "mail", true],
  ["DMARC 없음", sec("mail", { domain: "fix.example.com", spf: "ok", dmarc: "missing" }), "mail", true],
  ["SPF가 두 개", sec("mail", { domain: "fix.example.com", spf: "many", dmarc: "ok" }), "mail", true],
  ["SPF가 누구에게나 열림", sec("mail", { domain: "fix.example.com", spf: "open", dmarc: "watch" }), "mail", true],
  ["robots.txt의 숨길 주소", scr("paths", { found: ["/backup", "/staging"] }), "paths", true],
  ["오래된 암호화", deep("tls", { old: ["1.0", "1.1"] }), "tls", true],
  ["숨길 파일(비밀 값)", deep("files", { found: [{ kind: "env", path: "/.env" }] }), "files", true],
  ["숨길 파일(폴더 목록만)", deep("files", { found: [{ kind: "dsstore", path: "/.DS_Store" }] }), "files", true],
  ["공개된 비밀 키", deep("keys", { found: [{ kind: "stripe", file: "/app.js" }], files: 3 }), "keys", true],
  ["관리자 화면이 열림", deep("admin", { pages: [{ path: "/admin", state: "open" }] }), "admin", true],
  ["AI가 틀린 내용", facts, "facts", false, true],
];
/** 고칠 것을 만들지 않는 점검(잘못이 아니면 「참고」, 목록 등록 여부는 참고로만) */
const NEVER_FIX = ["listed", "jsonld", "sitemap", "csp", "sourcemap", "email", "internal", "seobots", "contact"];

const SAFE = {
  ko: /로그인 없이 누구에게나|누구에게나 열리게|로그인을 (?:풀|없애|빼)|봇 차단을 (?:꺼|끄고|풀)|방화벽을 (?:꺼|끄고)|보호 기능을 (?:꺼|끄고)/,
  en: /open to everyone|(?<!don't )(?:remove|turn off|disable) (?:the |any |your )?(?:login|bot protection|firewall)/i,
};
const CAREFUL = { ko: /내 확인을 받아|먼저 물어봐 줘|내가 정할게|어떻게 되돌리는지/, en: /wait for my OK|ask me|I'll decide|how to undo/i };
const HONEST = { ko: /지어내지 마|사람이 보는 글과 같아야/, en: /make (?:anything|it) up|same text people see/ };

const all = (lang: Lang) => MATRIX.map(([name, make, key, risky, writes]) => ({ name: `${lang} ${name}`, key, risky, writes, made: make(lang) }));

describe("「고칠 것」 문장 전체", () => {
  it("고칠 것을 만드는 점검은 모두 여기서 본다", () => {
    const seen = new Set(MATRIX.map((c) => c[2]));
    for (const key of [...CHECK_KEYS, ...SECURITY_KEYS, ...SCRAPE_KEYS, ...DEEP_KEYS]) expect(seen.has(key) || NEVER_FIX.includes(key), key).toBe(true);
  });

  it("모든 경우에 고칠 것이 두 언어로 빠짐없이 있다", () => {
    for (const lang of ["ko", "en"] as const)
      for (const { name, made } of all(lang)) {
        const f = made.fix;
        expect(f, name).toBeDefined();
        for (const k of ["todo", "why", "ask"] as const) expect(f![k].trim().length, `${name} ${k}`).toBeGreaterThan(k === "ask" ? 30 : 5);
        const text = JSON.stringify(f);
        expect(text, name).not.toMatch(/undefined|null|NaN|\[object|\$\{| {2}/);
        expect(f!.why, name).toMatch(/[.?]$/);
        if (lang === "en") expect(text, name).not.toMatch(/[가-힣]/);
        else expect(f!.todo, name).toMatch(/요$/);
        // 확인 문구는 한 문장에 한 번만
        expect(f!.ask.split(guard(lang).trim()).length, name).toBeLessThanOrEqual(2);
      }
  });

  it("고칠 것은 정말 잘못된 것에만 붙고, 우리가 못 본 것에는 주인이 확인할 일만 붙는다", () => {
    for (const lang of ["ko", "en"] as const)
      for (const { name, made } of all(lang)) {
        expect(["no", "na"], name).toContain(made.state);
        if (made.state === "na") expect(made.fix!.who, name).toBe("self");
      }
  });

  it("로그인을 풀거나 봇 차단·방화벽을 끄라고 하지 않는다", () => {
    for (const lang of ["ko", "en"] as const) for (const { name, made } of all(lang)) expect(JSON.stringify(made.fix), name).not.toMatch(SAFE[lang]);
  });

  it("멈추거나 되돌리기 어려운 일은 먼저 보여 주고 확인받거나 주인에게 먼저 묻는다", () => {
    for (const lang of ["ko", "en"] as const)
      for (const { name, made, risky } of all(lang)) if (risky) expect(made.fix!.ask, name).toMatch(CAREFUL[lang]);
  });

  it("글을 쓰게 하는 문장에는 없는 내용을 지어내지 말라고 적는다", () => {
    for (const lang of ["ko", "en"] as const)
      for (const { name, made, writes } of all(lang)) if (writes) expect(made.fix!.ask, name).toMatch(HONEST[lang]);
  });
});
