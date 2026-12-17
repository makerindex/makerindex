// 무료 점검 결과(12/16 대표 확정 시안, 개편안 5-7): 칸 요약 → 먼저 고칠 것 → AI 학습(learned-part.ts) → 전체 결과(접어 둠) → 참고(얻는 것과 잃는 것, notes.ts) → 무료와 조사의 차이.
// 확인한 사실만 보이고 점수는 매기지 않는다. ask가 있으면 AI 답 부분(ask-parts.ts)을 함께 보이고, 없으면 그 자리에 조사 안내를 둔다.
// 주소는 저장하지 않는다. 항목별 결과만 주소 없이 통계에 1년(src/db/check-stats.ts, 할 일 76). AI에게 물어본 사람의 결과는 30일 동안 보관한다(src/db/free-ask.ts).
// 남의 사이트에서 온 글(제목, 주소, 본문 일부)은 반드시 esc()를 거친다.
import type { CheckFacts, CheckItem, CheckKey, FindCheckResult } from "../../db/find-check";
import type { SecurityItem } from "../../db/security-check";
import { FREE_CHECK, PLANS, SEARCH_CHECK, prices } from "../../lib/plans";
import type { Lang } from "../../i18n";
import { CHECK_PATH } from "../find-check";
import { ASKS, type AskView, USED, askSections, hitsOf, inAnswer, keepBox, withJosa } from "./ask-parts";
import { type FreeItem, PAGE_CHECKS, SECURITY_CHECKS, byImportance, pageItems, securityItems } from "./free-say";
import { guard, withoutGuard } from "./guard";
import { noteJump, noteList, withNotes } from "./notes";
import { PAID_SCRAPE, SCRAPE_CHECKS, type ScrapeItem } from "../../db/scrape-check";
import { scrapeItems } from "./scrape-say";
import { esc, ico, pick, urlFor, v2page } from "./layout";
import { orderHref } from "./order-link";
import { LEARNED_PATH } from "./learned";
import { learnedCheck, SAMPLE_LAUNCH } from "./learned-part";
import { parseMonth } from "../../lib/learned";
import { utcDay } from "../../lib/time";
import { crumbs, goGrid, note, section, sym } from "./parts";
import { modelCount, PAID_SECURITY } from "./price-parts";

/** 펼쳐 두는 고칠 것의 수. 나머지는 접어 둔다 */
const FIRST = 3;

/** 「결과 예시 보기」에 쓰는 지어낸 결과. 샘플 리포트의 두레셈과 같은 서비스 */
export function exampleResult(lang: Lang): FindCheckResult {
  const ko = lang === "ko";
  const item = <K extends CheckKey>(key: K, state: CheckItem["state"], facts: CheckFacts[K]): CheckItem => ({ key, state, facts }) as CheckItem;
  const security: SecurityItem[] = [
    { key: "https", state: "ok", facts: {} },
    { key: "cert", state: "ok", facts: {} },
    { key: "hsts", state: "no", facts: {} },
    { key: "csp", state: "ok", facts: { have: true, script: "strict", framed: true } },
    { key: "nosniff", state: "ok", facts: {} },
    { key: "mail", state: "no", facts: { domain: "duresem.example", spf: "ok", dmarc: "missing" } },
  ];
  const scrape: ScrapeItem[] = [
    { key: "paths", state: "no", facts: { found: ["/admin-old/", "/backup/"] } },
    { key: "sourcemap", state: "no", facts: { maps: ["/assets/app.4f2c.js.map"], inline: 0, scripts: 2, unread: 0 } },
    { key: "email", state: "ok", facts: { count: 0 } },
    { key: "internal", state: "ok", facts: { hosts: [], scripts: 2 } },
    { key: "seobots", state: "ok", facts: { blocked: ["AhrefsBot", "SemrushBot"], open: [] } },
  ];
  return {
    url: "https://duresem.example/",
    items: [
      item("opens", "ok", { status: 200, ms: 640 }),
      item("robots", "ok", {}),
      item("noindex", "ok", {}),
      item("canonical", "ok", { href: "https://duresem.example/" }),
      item("text", "no", { chars: 64, sample: ko ? "두레셈 동호회 회비 관리 시작하기" : "Duresem Club dues made easy Get started" }),
      item("meta", "ok", { title: ko ? "두레셈: 동호회 회비 관리" : "Duresem: club dues management", descLen: 92 }),
      item("jsonld", "no", {}),
      item("sitemap", "ok", { url: "https://duresem.example/sitemap.xml", count: 12, found: true }),
      item("listed", "no", {}),
    ],
    passed: 6,
    unknown: 0,
    platform: false,
    name: ko ? "두레셈" : "Duresem",
    refs: { cloudflare: false, cards: [], registry: null },
    security,
    contact: false,
    scrape,
  };
}

/** 무료 점검과 조사의 차이. 시작 화면과 결과 화면이 같은 표를 쓴다. asks: 무료 점검에서 AI에게도 묻나 */
export function versus(lang: Lang, here: boolean, asks = false) {
  const l = pick(lang), u = urlFor(lang), P = prices(lang), { basic: B, standard: S } = PLANS;
  const yes = `<span class="yes">${ico("check")}<span class="sr">${l("들어 있어요", "Included")}</span></span>`;
  const no = `<span class="no">${l("없어요", "Not included")}</span>`;
  const w = (t: string) => `<span class="word">${t}</span>`;
  const kinds = (x: number) => w(l(`${x}가지`, `${x}`));
  const one = (a: number, unit: string) => w(l(`${a}${unit}`, `${a}`));
  const two = (a: number, b: number, unit: string) => w(l(`${a}${unit} 또는 ${b}${unit}`, `${a} or ${b}`));
  const row = (t: string, free: string, paid: string) => `<tr><th scope="row">${t}</th><td>${free}</td><td class="hot">${paid}</td></tr>`;
  return `<div class="panel scrollx"><table class="versus"><thead><tr><th scope="col">${l("무엇이 다른가요?", "What's the difference?")}</th><th scope="col">${l("무료 점검", "Free check")}<small>${l("0원", "$0")}</small></th><th scope="col" class="hot"><span class="mint-light">${l("AI 추천 조사", "Full report")}</span><small>${l(`${P.basic}부터`, `from ${P.basic}`)}</small></th></tr></thead><tbody>
${row(l("페이지 점검", "Page checks"), kinds(PAGE_CHECKS), kinds(PAGE_CHECKS))}
${row(l("보안 점검", "Security checks"), kinds(SECURITY_CHECKS), kinds(PAID_SECURITY))}
${row(l("수집 로봇 점검", "Scraper checks"), kinds(SCRAPE_CHECKS), kinds(PAID_SCRAPE))}
${row(l("AI가 학습했는지", "Has AI learned about you?"), w(l("시간이 있었는지", "Whether it had time")), w(l("실제로 아는지", "What it really knows")))}
${asks ? `${row(l("물어볼 AI 모델", "AI models asked"), one(USED.length, "개"), two(modelCount("basic"), modelCount("standard"), "개"))}\n` : ""}
${row(l("AI에게 묻는 질문", "Questions we ask AI"), asks ? one(ASKS, "개") : no, two(B.questions, S.questions, "개"))}
${row(l("AI 답 전체", "Total AI answers"), asks ? one(FREE_CHECK.answers, "개") : no, two(B.answers, S.answers, "개"))}
${row(l("내 서비스가 나오는 비율", "How often you come up"), no, yes)}
${row(l("다른 서비스와 비교", "Comparison with other products"), asks ? w(l("이름만", "Names only")) : no, two(B.rivals, S.rivals, "곳"))}
${row(l("누가 대신 추천되는지", "Who gets recommended instead"), asks ? w(l("이름만", "Names only")) : no, w(l("서비스 이름과 횟수", "Names and counts")))}
${row(l("고칠 일 목록", "To-do list"), w(l("점검에서 찾은 것", "From the checks")), w(l("AI 답에서 찾은 것까지", "From the AI answers too")))}
${row(l("Google과 Bing에 등록된 페이지 수", "Pages indexed by Google and Bing"), no, SEARCH_CHECK.open ? w(l("연결했을 때만", "If you connect them")) : w(l("준비 중", "Coming later")))}
<tr><th scope="row"><span class="sr">${l("바로 가기", "Go to")}</span></th><td>${here ? `<span class="now">${l("지금 보는 화면", "You are here")}</span>` : `<a class="btn quiet small" href="${u(CHECK_PATH)}?example=1">${l("결과 예시", "Example")}</a>`}</td><td class="hot"><a class="btn primary small" href="${u("/audit")}">${here ? l("추천받을 준비하기", "Work on getting recommended") : l("자세히 보기", "Learn more")}</a></td></tr></tbody></table></div>`;
}

/** 통과한 수를 칸으로. info: 「참고」(잘못은 아니지만 알아 둘 것) */
export const units = (ok: number, no: number, na = 0, info = 0) =>
  `<div class="unit-row" aria-hidden="true">${`<i>${ico("check")}</i>`.repeat(ok)}${'<i class="issue">!</i>'.repeat(no)}${'<i class="info-unit">i</i>'.repeat(info)}${'<i class="skip-unit">?</i>'.repeat(na)}</div>`;

export type CheckedOpt = { lang: Lang; baseUrl: string; result: FindCheckResult; example?: boolean; loggedIn?: boolean; ask?: AskView; path?: string };

/** 결과 화면의 본문 */
export function checkedMain(o: CheckedOpt) {
  const { lang, result: r, ask } = o;
  const l = pick(lang), u = urlFor(lang), P = prices(lang);
  const n = (x: number) => l(`${x}개`, `${x}`);
  const at = new URL(r.url);
  const host = at.hostname.replace(/^www\./, "");
  const path = at.pathname.replace(/\/+$/, "");
  // 남의 플랫폼(GitHub 등)이면 그 안의 주소까지 넣어 검색한다
  const target = r.platform ? `${host}${path}` : host;
  const shown = esc(`${host}${path}`);

  const page = pageItems(lang, r, o.baseUrl), sec = securityItems(lang, r);
  const count = (xs: FreeItem[], s: FreeItem["state"]) => xs.filter((i) => i.state === s).length;
  const all = [...page, ...sec];
  const fixes = byImportance(all.filter((i) => i.fix));
  const pf = count(page, "no"), sf = count(sec, "no"), skipped = count(all, "na");
  // 「참고」와 「확인 못 함」으로 바꿔 보이는 것이 있어서 저장된 상태가 아니라 화면에 보일 상태로 판단한다
  const no = (k: FreeItem["key"]) => page.some((i) => i.key === k && i.state === "no");
  const opened = r.items.find((i) => i.key === "opens")!.facts as CheckFacts["opens"];
  /** 봇 차단이나 로그인 때문에 우리가 페이지를 보지 못함(사이트가 고장 난 것은 아님) */
  const unseen = page.some((i) => i.key === "opens" && i.state === "na");
  // 수집 로봇 5가지는 따로 한 구역에 보인다(예전 결과에는 없음). 고칠 것의 수와 한 번에 복사할 글에는 함께 넣는다
  const scr = scrapeItems(lang, r), scrapeFixes = byImportance(scr.filter((i) => i.fix)), bf = scrapeFixes.length;
  const every = [...fixes, ...scrapeFixes];

  // 한 번에 복사할 글
  // 「바꾸기 전에 먼저 보여 줘」는 항목마다 되풀이하지 않고 끝에 한 번만 적는다
  const asks = every.map((i, x) => `${x + 1}. ${withoutGuard(lang, i.fix!.ask)}`).join("\n"), careful = every.some((i) => i.fix!.ask.includes(guard(lang))) ? `\n${guard(lang).trim()}` : "";
  const askAll = l(
    `${r.url} 에서 아래 ${every.length}가지를 확인하고 고쳐 줘. 코드로 고칠 수 없는 것은 내가 할 일을 순서대로 알려 줘.\n${asks}${careful}\n고친 다음 무엇을 바꿨는지 알려 줘.`,
    `Please check and fix ${every.length === 1 ? "this" : `these ${every.length} things`} on ${r.url}. If something can't be fixed in code, give me the steps to do it myself.\n${asks}${careful}\nThen tell me what you changed.`,
  );
  const copied = l("고칠 문장을 복사했어요. 내 AI에 붙여 넣으세요.", "Copied. Paste it to your AI.");
  const copyAll = (c: string) => `<button class="btn ${c} with-js" type="button" data-copytext="${esc(askAll)}" data-toast="${copied}">${ico("copy")}<span>${every.length === 1 ? l("고칠 문장 복사", "Copy the fix") : l("고칠 문장 모두 복사", "Copy all the fixes")}</span></button>`;

  const done = ask?.stage === "done" && !ask.failed ? ask : null, hits = done ? hitsOf(done.asked) : [];
  const N = esc(ask?.name ?? ""), j = (b: string, v: string) => esc(withJosa(ask?.name ?? "", b, v));
  const h1 = done
    ? hits.length
      ? l(`AI 답에 <em>${j("이", "가")} 나왔어요</em>`, `<em>${N} came up</em> in AI answers`)
      : l(`이번 AI 답에는 <em class="none">${j("이", "가")} 안 나왔어요</em>`, `<em class="none">${N} didn't come up</em> this time`)
    : unseen
    ? l('페이지를 <em class="none">확인하지 못했어요</em>', 'We <em class="none">couldn\'t check</em> the page')
    : every.length
    ? l(`고칠 것을 <em class="none">${every.length}개</em> 찾았어요`, `We found <em class="none">${every.length} ${every.length === 1 ? "thing" : "things"}</em> to fix`)
    : l("고칠 것을 <em>찾지 못했어요</em>", "We found <em>nothing to fix</em>");
  // 가장 큰 문제를 한 문장으로 먼저
  const big = r.security.some((i) => i.key === "cert" && i.state === "no")
    ? l("인증서 문제로 페이지가 열리지 않아서 나머지 대부분은 확인하지 못했어요.", "A certificate problem kept the page from opening, so we couldn't check most of the rest.")
    : unseen
    ? opened.status === 401 || opened.login
      ? l("로그인해야 볼 수 있는 페이지예요. 로그인 뒤 화면이면 지금이 맞아요. 소개 페이지 주소로 다시 점검해 주세요.", "This page asks for a login. If it's meant to be behind a login, that's right as it is. Check your public page's address instead.")
      : l("사이트가 점검 로봇을 들여보내지 않았어요. 검색·AI 로봇도 막혔는지는 밖에서 알 수 없어서, 확인하는 방법을 아래에 적었어요.", "The site didn't let our checker in. We can't tell from outside whether search and AI crawlers are blocked too, so we've listed how to check below.")
    : no("opens")
    ? l("페이지가 열리지 않아서 나머지 대부분은 확인하지 못했어요.", "The page didn't open, so we couldn't check most of the rest.")
    : no("robots")
      ? l("페이지는 열리지만, AI 로봇을 막는 설정이 있어요.", "The page opens, but a setting blocks AI crawlers.")
      : no("noindex")
        ? l("페이지는 열리지만, 검색에서 빼 달라는 설정이 있어요. 일부러 뺀 페이지라면 그대로 두세요.", "The page opens, but a setting asks search engines to skip it. If you left it out on purpose, keep it that way.")
        : no("text")
          ? l("페이지는 열리지만, AI 로봇이 글을 거의 읽지 못했어요.", "The page opens, but AI crawlers could read almost no text.")
          : fixes.length
            ? l("페이지가 열리고 글도 잘 읽혀요.", "The page opens and its text is readable.")
            : "";
  const notes = withNotes([...all, ...scr]).length, noteSay = notes ? l(` 참고로 볼 것이 ${notes}개 있어요.`, ` There ${notes === 1 ? "is 1 thing" : `are ${notes} things`} to note.`) : "";
  const where0 = unseen
    ? sf
      ? l(`보안 설정에서는 고칠 것을 ${sf}개 찾았어요.`, `We found ${sf} to fix in your security settings.`)
      : ""
    : r.platform
    ? fixes.length
      ? ""
      : l("AI가 이 페이지를 읽는 데 막는 것은 보이지 않아요.", "We saw nothing that stops AI from reading this page.")
    : fixes.length
      ? pf && sf
        ? l(`페이지에서 ${pf}개, 보안에서 ${sf}개예요.`, `There ${pf === 1 ? "is" : "are"} ${pf} on your page and ${sf} in security.`)
        : no("opens")
          ? ""
          : pf
            ? count(sec, "na")
              ? ""
              : count(sec, "info")
                ? l("보안 설정에는 고칠 것이 없어요.", "There's nothing to fix in your security settings.")
                : l("보안 설정은 모두 통과했어요.", "Your security settings passed every check.")
            : l("고칠 것은 보안 설정에 있어요.", "What needs fixing is in your security settings.")
      : skipped
        ? l(`확인한 항목에는 고칠 것이 없어요. ${skipped}개는 확인하지 못했어요.${noteSay}`, `There's nothing to fix in what we could check. We couldn't check ${skipped} of the items.${noteSay}`)
        : notes
          ? noteSay.trim()
          : l("페이지와 보안을 모두 통과했어요.", "Your page and its security passed every check.");
  // 수집 로봇에서 찾은 것을 덧붙인다
  const where = !bf || r.platform
    ? where0
    : unseen
      ? [where0, l(`수집 로봇 점검에서도 ${bf}개를 찾았어요.`, `The scraper check found ${bf}${sf ? " more" : ""}.`)].filter(Boolean).join(" ")
    : !fixes.length
      ? l(`페이지와 보안에서는 고칠 것이 없고, 수집 로봇 점검에서 ${bf}개를 찾았어요.`, `Nothing to fix on your page or in security. The scraper check found ${bf}.`)
      : pf && sf
        ? l(`페이지에서 ${pf}개, 보안에서 ${sf}개, 수집 로봇에서 ${bf}개예요.`, `There ${pf === 1 ? "is" : "are"} ${pf} on your page, ${sf} in security and ${bf} for scrapers.`)
        : [where0, l(`수집 로봇 점검에서도 ${bf}개를 찾았어요.`, `The scraper check found ${bf} more.`)].filter(Boolean).join(" ");
  const open = ASKS - 1;
  const alsoFix = fixes.length ? l(` 페이지와 보안에서 고칠 것도 ${fixes.length}개 찾았어요.`, ` We also found ${fixes.length} ${fixes.length === 1 ? "thing" : "things"} to fix on your page and in security.`) : "";
  const lead = done
    ? hits.length
      ? l(`이름을 말하지 않고 물은 질문 ${open}개 중 ${hits.length}개의 답에 나왔어요.${alsoFix}`, `We asked ${open} questions without saying the name, and it came up in ${hits.length === open ? "all of them" : `${hits.length} of them`}.${alsoFix}`)
      : l(`이름을 말하지 않고 물은 질문 ${open}개의 답에 나오지 않았어요. 한 번씩만 물어서 다시 물으면 나올 수도 있어요.${alsoFix}`, `We asked ${open} questions without saying the name, and ${N} wasn't in the answers. We asked each one only once, so it may still come up another time.${alsoFix}`)
    : [big, where].filter(Boolean).join(" ");

  // 세 칸 요약. 칸 전체가 그 자리로 가는 링크
  const card = (id: string, icon: string, name: string, q: string, bigText: string, body: string, foot: string, warm = false) =>
    `<a class="panel trio-card" href="#${id}"><span class="tc-top">${sym(icon, "small")}<span>${name}</span></span><strong>${q}</strong><span class="tc-big">${bigText}</span>${body}<span class="tc-foot${warm ? " warm" : ""}">${foot}${ico("down")}</span></a>`;
  const passed = (xs: FreeItem[]) => {
    const ok = count(xs, "ok"), na = count(xs, "na"), info = count(xs, "info");
    if (na === xs.length) return l("확인하지 않았어요", "Not checked");
    return l(`${xs.length}개 중 <b>${ok}개</b> 통과${info ? `, 참고 ${info}개` : ""}${na ? `, ${na}개 확인 못 함` : ""}`, `<b>${ok} of ${xs.length}</b> passed${info ? `, ${info} to note` : ""}${na ? `, ${na} not checked` : ""}`);
  };
  const toFix = (x: number) => (x ? l(`고칠 것 ${x}개 보기`, `See ${x} to fix`) : l("점검 내용 보기", "See the checks"));
  const area = (id: "page" | "security" | "scrape", icon: string, name: string, q: string, xs: FreeItem[], bad: number) =>
    card(id === "scrape" ? "scrape" : bad ? "fixes" : "all", icon, name, q, passed(xs), units(count(xs, "ok"), bad, count(xs, "na"), count(xs, "info")), toFix(bad), bad > 0) + (id === "page" ? "\n" : "");
  const says = (on: (i: number) => boolean) => `<span class="who3">${USED.map((m, i) => `<span class="say${on(i) ? " on" : ""}">${on(i) ? ico("check") : ""}${m.ai}${done ? `<span class="sr"> ${on(i) ? l("답에 나옴", "mentioned you") : l("답에 안 나옴", "did not mention you")}</span>` : ""}</span>`).join("")}</span>`;
  const aiCard = !ask
    ? card("diff", "chat", l("AI 답", "AI answers"), l("AI가 추천하나요?", "Does AI recommend it?"), l("무료 점검에서는 AI에게 묻지 않아요", "The free check doesn't ask AI"), says(() => false), l("알아보는 방법 보기", "How to find out"))
    : card(
        "ai", "chat", l("AI 답", "AI answers"), l(`AI 답에 ${j("이", "가")} 나오나요?`, `Does AI mention ${N}?`),
        done
          ? hits.length
            ? l(`질문 <b>${hits.length}개</b>의 답에 나왔어요`, `Came up in <b>${hits.length} ${hits.length === 1 ? "question" : "questions"}</b>`)
            : l('<b class="none">이번에는 안 나왔어요</b>', '<b class="none">Not this time</b>')
          : ask.stage === "asking"
            ? l(`답 <b data-got>${ask.got.reduce((a, b) => a + b, 0)}</b>개를 받았어요`, `<b data-got>${ask.got.reduce((a, b) => a + b, 0)}</b> answers so far`)
            : ask.stage === "done"
              ? l("답을 받지 못했어요", "No answers this time")
              : l("아직 안 물었어요", "Not asked yet"),
        says((i) => !!done && done.asked.questions.some((q) => inAnswer(done.asked, q.answers[i]!))),
        done ? l("AI 답 읽기", "Read the answers") : ask.stage === "asking" ? l("진행 상황 보기", "See progress") : ask.stage === "ready" ? l("질문 확인하고 물어보기", "Review the questions") : l("안내 보기", "See what to do"),
      );
  // AI 학습: 통과한 수와 고칠 것의 수에는 넣지 않는다
  const today = utcDay(new Date());
  const taught = learnedCheck(lang, {
    robots: page.find((i) => i.key === "robots")!,
    facts: r.items.find((i) => i.key === "robots")!.facts as CheckFacts["robots"],
    opened: !unseen && !no("opens"),
    thin: no("text"),
    asks: !!ask,
    launch: o.example ? SAMPLE_LAUNCH : parseMonth(today),
    today,
    ...(o.example || r.platform ? {} : { site: host }),
  });
  const other = `<a class="btn quiet small" href="${u(CHECK_PATH)}">${o.example ? l("내 사이트 점검하기", "Check your site") : l("다른 주소 점검하기", "Check another address")}${ico("right")}</a>`;
  const top = `<div class="overview"><div class="wrap">
<div class="res-meta">${crumbs(l, [[u(CHECK_PATH), l("무료 점검", "Free check")]], `<b>${shown}</b>${o.example ? `<span class="example">${l("가상 예시", "Made-up example")}</span>` : ""}`)}${other}</div>
<div class="res-head"><div><h1 id="page-title">${h1}</h1><p class="lead">${lead}</p></div><div class="hero-actions">${
    done
      ? `<a class="btn primary" href="#ai">${l("AI 답 읽어 보기", "Read the AI answers")}${ico("down")}</a>${fixes.length ? copyAll("quiet") : ""}`
      : ask?.stage === "ready"
      ? `<a class="btn primary" href="#ai">${l("AI에게도 물어보기", "Now ask AI")}${ico("down")}</a>${fixes.length ? copyAll("quiet") : ""}`
      : every.length
      ? `<a class="btn primary" href="${fixes.length ? "#fixes" : "#scrape"}">${unseen ? l("할 일 보기", "See what to do") : l("고칠 것 보기", "See what to fix")}${ico("down")}</a>${copyAll("quiet")}`
      : `<a class="btn primary" href="${u("/audit")}">${l("AI가 추천하는지 알아보기", "See whether AI recommends you")}${ico("right")}</a><a class="btn quiet" href="#all">${l("점검 내용 보기", "See the checks")}${ico("down")}</a>`
  }</div></div>
<div class="trio-cards${scr.length ? " four" : ""}">
${area("page", "robot", l("페이지", "Page"), l("AI가 읽을 수 있나요?", "Can AI read it?"), page, pf)}${area("security", "shield", l("보안", "Security"), l("보안 설정은 괜찮나요?", "Are the security settings OK?"), sec, sf)}
${scr.length ? `${area("scrape", "site", l("수집 로봇", "Scrapers"), l("경쟁사의 수집 로봇이 무엇을 가져갈 수 있나요?", "What could a competitor's scraper take?"), scr, bf)}\n` : ""}${aiCard}
${taught.card}
</div></div></div>`;

  let no2 = 0;
  const num = () => `0${++no2}`;

  // 먼저 고칠 것
  const AREA = { page: l("페이지", "Page"), security: l("보안", "Security"), scrape: l("수집 로봇", "Scrapers") };
  const fixRow = (i: FreeItem, x: number, pre = "") => `<details class="fix" id="fix-${i.key}"${x ? "" : " open"}><summary><span class="mark warn" aria-hidden="true">${x + 1}</span><span class="fix-name"><span><span class="tag">${AREA[i.area]}</span><small>${i.fix!.who === "ai" ? l("내 AI에게 맡길 일", "Hand to your coding AI") : l("직접 설정할 일", "Do it yourself")}</small></span><b>${i.fix!.todo}</b></span></summary>
<div class="fix-body"><div><p><strong>${l("확인한 것", "What we saw")}</strong> ${esc(i.saw)}</p><p><strong>${l("왜 중요한가요?", "Why it matters")}</strong> ${i.fix!.why}</p></div>
<div class="prompt-box"><p class="prompt-header">${ico("chat")}${l("내 AI에게 줄 문장", "Message for your AI")}</p><blockquote id="fix-ask${pre}${x}">${esc(i.area === "page" ? l(`${r.url} 페이지를 확인하고 고쳐 줘. ${i.fix!.ask}`, `Please check and fix my page at ${r.url}. ${i.fix!.ask}`) : i.fix!.ask)}</blockquote><button class="btn with-js" type="button" data-copy="fix-ask${pre}${x}" data-toast="${copied}">${ico("copy")}<span>${l("고칠 문장 복사", "Copy the message")}</span></button></div></div></details>`;
  const again = o.example
    ? `<a class="btn" href="${u(CHECK_PATH)}">${l("내 사이트 점검하기", "Check your site")}${ico("right")}</a>`
    : `<form action="${u(CHECK_PATH)}" method="post"><input type="hidden" name="url" value="${esc(r.url)}"><button class="btn" type="submit">${l("같은 주소 다시 점검", "Check this address again")}${ico("repeat")}</button></form>`;
  const fixSection = fixes.length
    ? section(
        {
          id: "fixes-title",
          anchor: "fixes",
          num: num(),
          kicker: unseen ? l("먼저 할 일", "What to do first") : fixes.length > FIRST ? l(`먼저 고칠 것 ${FIRST}가지`, `Fix these ${FIRST} first`) : l(`고칠 것 ${fixes.length}가지`, `${fixes.length} to fix`),
          h: l("문장을 복사해서<br>내 AI에게 건네세요", "Copy the message<br>and hand it to your AI"),
          p: fixes.length > 1 ? l("중요한 것부터 적었어요. 하나씩 복사해도 되고, 한 번에 복사해도 돼요.", "The most important ones come first. Copy them one by one or all at once.") : l("코드를 고치는 AI나 개발자에게 그대로 건네세요.", "Give it to your coding AI or your developer as it is."),
        },
        `<div class="panel fix-list">${fixes.slice(0, FIRST).map((i, x) => fixRow(i, x)).join("\n")}${fixes.length > FIRST ? `<details class="more"><summary>${l(`나머지 ${fixes.length - FIRST}개도 보기`, `Show ${fixes.length - FIRST} more`)}</summary>${fixes.slice(FIRST).map((i, x) => fixRow(i, x + FIRST)).join("\n")}</details>` : ""}</div>${fixes.length > 1 ? `<div class="acts top-gap">${copyAll("primary")}</div>` : ""}
<aside class="panel again keep"><div><h3>${l("고친 뒤에는 다시 점검해 보세요", "Fixed something? Check again")}</h3><p>${ask?.stage === "asking" || ask?.stage === "done" ? l("페이지와 보안은 언제든 다시 확인할 수 있어요.", "You can check your page and its security as often as you like.") : l("점검할 때마다 내 페이지를 새로 불러와서 확인해요. 결과 화면은 다시 열 수 없으니, 필요한 문장은 지금 복사해 두세요.", "Each check opens the page fresh. You can't reopen this result later, so copy what you need now.")}</p></div>${again}</aside>`,
      )
    : "";

  const aiSection = ask ? `${askSections(lang, ask, num)}\n` : "";

  const learnedSection = taught.section(num());

  // 전체 결과(접어 둠)와 참고
  const mark = { ok: `<span class="mark" aria-hidden="true">${ico("check")}</span>`, no: '<span class="mark warn" aria-hidden="true">!</span>', info: '<span class="mark info" aria-hidden="true">i</span>', na: '<span class="mark off" aria-hidden="true">?</span>' };
  const word = { ok: l("통과", "Passed"), no: l("고칠 것", "To fix"), info: l("참고", "Note"), na: l("확인 못 함", "Not checked") };
  const li = (i: FreeItem) => `<li>${mark[i.state]}<span><b>${i.name}<span class="sr"> ${word[i.state]}</span></b><small>${esc(i.saw)}</small>${i.note ? noteJump(l, i.key) : ""}</span></li>`;
  const list = (t: string, xs: FreeItem[]) => `<details class="panel all-list"><summary><span>${t} <span class="tag${count(xs, "ok") === xs.length ? " good" : ""}">${passed(xs).replace(/<\/?b>/g, "")}</span></span></summary><ul>${xs.map(li).join("")}</ul></details>`;
  const listing = r.items.find((i) => i.key === "listed")!;
  const lf = listing.facts as CheckFacts["listed"];
  const refs: string[] = [
    listing.state === "ok"
      ? (() => {
          // 올라 있는데 소유자 확인 전이면 확인으로 잇는다(검색 순서·배지는 확인한 카드만: db/tools.ts, manage.ts)
          const name = esc(lf.name ?? ""), slug = encodeURIComponent(lf.slug ?? "");
          const page = `<a class="text-link" href="${u(`/tools/${slug}`)}">${l("상세 페이지 보기", "See the tool page")}${ico("right")}</a>`;
          return lf.verified
            ? `<b>${l("MakerIndex에 올라 있어요", "Listed on MakerIndex")}</b><small>${l(`「${name}」로 올라 있고, 소유자 확인도 끝났어요.`, `It's listed as “${name}”, and the owner is verified.`)}</small>${page}`
            : `<b>${l("MakerIndex에 올라 있어요", "Listed on MakerIndex")}</b><small>${l(`「${name}」로 올라 있어요. 내 서비스라면 소유자를 확인해 보세요. 검색어와 맞는 정도가 비슷하면 소유자가 확인된 서비스가 먼저 나오고, 내 사이트에 붙일 배지도 생겨요.`, `It's listed as “${name}”. If it's yours, verify that you own it. When search results match about equally well, verified ones come first, and you get a badge for your site.`)}</small><span class="ref-links"><a class="text-link" href="${u(`/claim/${slug}`)}" rel="nofollow">${l("소유자 확인하기", "Verify you own it")}${ico("right")}</a>${page}</span>`;
        })()
      : `<b>${l("MakerIndex에 올라 있지 않아요", "Not listed on MakerIndex")}</b><small>${l("AI가 페이지를 읽는 데 꼭 필요한 것은 아니에요. 원하면 무료로 올릴 수 있어요.", "AI doesn't need this to read your page. You can list it for free if you like.")}</small><a class="text-link" href="${u("/submit")}${o.example ? "" : `?url=${encodeURIComponent(r.url)}`}">${l("무료로 올리기", "List it for free")}${ico("right")}</a>`,
    ...(r.contact === null
      ? []
      : [
          r.contact
            ? `<b>${l("보안 연락처 파일이 있어요", "There's a security contact file")}</b><small>${l("문제를 발견한 사람이 어디로 알려야 할지 적혀 있어요(security.txt).", "It tells people where to report a problem they find (security.txt).")}</small>`
            : `<b>${l("보안 연락처 파일이 없어요", "No security contact file")}</b><small>${l("문제를 발견한 사람이 어디로 알려야 할지 적어 두는 파일(security.txt)이에요. 꼭 있어야 하는 것은 아니에요. 넣는다면 스팸 신고가 올 수 있으니 따로 만든 메일 주소를 쓰세요.", "It's a file (security.txt) that says where to report a problem someone finds. You don't have to have one. If you add it, use a separate email address, since it can bring spam reports.")}</small>`,
        ]),
    ...(r.platform
      ? []
      : [
          ...(r.refs.cloudflare ? [[l("Cloudflare를 쓰는 사이트예요", "This site uses Cloudflare"), l("Cloudflare는 설정에 따라 AI 로봇을 막기도 해요. robots.txt와는 별개예요. Cloudflare 화면의 AI Crawl Control에서 검색용 로봇이 허용돼 있는지 확인해 보세요.", "Cloudflare can block AI crawlers on its own, separately from robots.txt. In the Cloudflare dashboard, check under AI Crawl Control that search crawlers are allowed.")]] : []),
          ...r.refs.cards.map((p) => [l("AI용 소개 파일이 있어요", "There's an AI card file"), l(`찾은 파일: ${p}. 표준이 아직 정해지지 않아서 개수에는 넣지 않아요.`, `We found ${p}. The standard isn't settled yet, so we don't count it.`)]),
          ...(r.refs.registry?.length ? [[l("공식 MCP Registry에 올라 있어요", "Listed in the official MCP Registry"), l(`이 도메인의 서버: ${r.refs.registry.map((g) => g.name).join(", ")}`, `Servers on this domain: ${r.refs.registry.map((g) => g.name).join(", ")}`)]] : []),
        ].map(([h, t]) => `<b>${esc(h!)}</b><small>${esc(t!)}</small>`)),
  ];
  const q = encodeURIComponent(`site:${target}`);
  const engine = (name: string, href: string) => `<a class="btn quiet" href="${href}" target="_blank" rel="noopener">${name}${ico("external")}</a>`;
  const allSection = section(
    {
      id: "all-title",
      anchor: "all",
      num: num(),
      kicker: l("전체 점검 결과", "All the checks"),
      h: l(`${all.length}가지를<br>이렇게 확인했어요`, `All ${all.length} checks,<br>one by one`),
      p: r.platform ? l("GitHub처럼 다른 회사가 운영하는 곳의 페이지라서, 그 회사만 바꿀 수 있는 항목은 확인하지 않았어요.", "This page is on another company's site, so we skipped the items only that company can change.") : l("목록을 누르면 항목마다 확인한 내용이 열려요.", "Open a list to see what we found for each check."),
    },
    `<div class="all-grid">${list(l("페이지", "Page"), page)}${list(l("보안", "Security"), sec)}</div>
<div class="panel refs"><h3>${l("이것도 알아 두세요", "Also good to know")}</h3><ul>${refs.map((x) => `<li>${x}</li>`).join("")}</ul></div>
<aside class="panel again engines"><div><h3>${l("검색에 나오는지도 직접 볼 수 있어요", "See for yourself whether it's in search")}</h3><p>${l(`${esc(target)}의 페이지를 검색한 결과가 새 탭에서 열려요.`, `Each button opens a search for pages on ${esc(target)} in a new tab.`)}</p></div><div class="acts">${engine("Google", `https://www.google.com/search?q=${q}`)}${engine("Bing", `https://www.bing.com/search?q=${q}`)}${engine("Brave", `https://search.brave.com/search?q=${q}`)}</div></aside>
<div class="diff-note">${note(l("보안은 밖에서 보이는 기본 설정만 확인했어요. 모두 통과해도 안전하다는 뜻은 아니에요. 숨은 파일이나 노출된 키는 AI 추천 조사에서 소유자를 확인한 뒤에 봐요.", "We only checked basic settings that can be seen from outside. Passing them all doesn't mean your site is secure. Checks for hidden files and exposed keys are part of the full report, after we confirm you own the site."), "", "shield")}</div>`,
  );

  const scrapeSection = scr.length
    ? section(
        {
          id: "scrape-title",
          anchor: "scrape",
          num: num(),
          kicker: l("수집 로봇 점검", "Scraper check"),
          h: l("경쟁사가 보낸 로봇은<br>무엇을 가져갈 수 있을까요?", "What could a competitor's<br>scraper take?"),
          p: l("누구나 볼 수 있는 것만 일반 방문자처럼 한 번씩 열어 확인했어요. 사이트에 부담을 주거나 숨은 주소를 일부러 찾아 들어가지는 않아요.", "We opened only what anyone can see, once each, like a normal visitor. We don't put load on your site or go looking for hidden pages."),
        },
        `${scrapeFixes.length ? `<div class="panel fix-list">${scrapeFixes.map((i, x) => fixRow(i, x, "s")).join("\n")}</div>` : ""}
<div class="all-grid${scrapeFixes.length ? " top-gap" : ""}">${list(l("수집 로봇", "Scrapers"), scr)}<aside class="panel paid-box"><h3>${l("AI 추천 조사에서 더 보는 것", "More in the full report")}</h3><p>${l("사이트 주인임을 확인하고 점검 동의를 받은 뒤에만 봐요.", "Only after we confirm you own the site and you agree to the checks.")}</p><ul><li>${l("페이지와 스크립트에 드러난 키·비밀값", "Keys and secrets in your pages and scripts")}</li><li>${l("열려 있는 숨은 파일(.env, .git, 백업 파일)", "Private files left open (.env, .git, backups)")}</li><li>${l("페이지를 한꺼번에 가져가면 늦추는지(천천히, 30페이지만 시험)", "Whether the site slows down bulk copying (a gentle 30-page test)")}</li><li>${l("요금표·고객 사례·이메일처럼 경쟁사가 모아 갈 만한 정보", "Pricing, customer stories, emails and other things competitors collect")}</li></ul></aside></div>
<div class="diff-note">${note(l("공개된 페이지는 막을 수 없어요. 이 점검은 꼭 공개할 필요가 없는데 보이는 것을 줄이는 데 집중해요. AI에게 추천받으려면 소개 글은 오히려 잘 읽혀야 해요.", "Public pages can't be locked away. This check focuses on what's visible without needing to be. To be recommended by AI, your product description should stay easy to read."), "", "shield")}</div>`,
      )
    : "";

  // 참고: 잘못은 아니라서 고칠 것에 넣지 않고, 바꾸면 얻는 것과 잃는 것을 나란히 보인다
  const noted = withNotes([...all, ...scr]);
  const noteSection = noted.length
    ? section(
        {
          id: "notes-title",
          anchor: "notes",
          num: num(),
          kicker: l(`참고 ${noted.length}가지`, `${noted.length} to note`),
          h: l("바꿀지 말지는 <br>보고 정하세요", "Change it or leave it. <br>It's up to you"),
          p: noted.length === 1 ? l("잘못된 것은 아니에요. 바꾸면 얻는 것과 잃는 것을 나란히 적었어요.", "It isn't a mistake. See what you'd gain and what you'd lose.") : l("잘못된 것은 아니에요. 바꾸면 얻는 것과 잃는 것을 나란히 적었어요.", "None of these is a mistake. See what you'd gain and what you'd lose."),
        },
        `${noteList(l, noted)}${every.length > 1 ? `\n<p class="nt-foot">${l("「고칠 문장 모두 복사」에는 참고가 들어가지 않아요. 바꾸기로 한 것만 여기에서 따로 복사하세요.", noted.length === 1 ? "“Copy all the fixes” doesn't include this. Copy it here if you decide to change it." : "“Copy all the fixes” doesn't include these. Copy only the ones you decide to change.")}</p>` : ""}`,
      )
    : "";

  const diff = section(
    {
      id: "diff-title",
      anchor: "diff",
      num: num(),
      kicker: l("무료 점검과 조사의 차이", "Free check or report"),
      h: l("페이지를 고친 다음에는<br>AI에게 추천받을 준비를 하세요", "Once your page is fixed,<br>work on getting recommended"),
      // 사례는 첫 실제 조사(12/16). 「이름을 넣지 않고」와 「운영자가 만든 다른 서비스」를 빼면 사실과 달라진다
      p: `${l("AI 추천 조사를 받으면 추천받기 위해 할 일을 중요한 것부터 순서대로 받아요. 코드를 고칠 일에는 내 AI에게 붙여 넣을 문장도 함께 드려요. 어떤 질문에서 내 서비스가 빠지고, 그 자리에 누가 추천되는지도 볼 수 있어요.", "The AI recommendation report gives you a to-do list for getting recommended, most important first. Code changes come with a message to paste into your AI. You also see which questions leave you out and who gets recommended instead.")}${ask ? "" : `<br><br>${l("페이지 점검만으로는 알 수 없는 일이에요. MakerIndex 운영자가 만든 다른 서비스는 8가지를 모두 통과했지만, 서비스 이름을 넣지 않고 물은 AI 답 200개에서 한 번도 추천되지 않았어요.", "A page check alone can't tell you this. Another product made by MakerIndex's operator passed all 8 checks, yet it wasn't recommended once in 200 AI answers to questions that didn't use its name.")}`}`,
    },
    `${versus(lang, true, !!ask)}
<p class="free-refund">${l("「조사 시작」을 누르기 전에는 언제든 전액 환불돼요.", "Full refund any time until you press “Start analysis”.")}</p>
<div class="diff-note">${note(ask ? l("조사에서는 다른 모델도 쓰고 여러 번 물어요. 그래서 무료 점검과 결과가 다를 수 있어요. 추천이나 순위는 약속하지 않아요.", "The full report asks other models too, and asks many times, so its results may differ from the free check. We don't promise recommendations or rankings.") : l("조사 결과에 내 서비스가 한 번도 나오지 않을 수도 있어요. 추천이나 순위는 약속하지 않아요.", "Your product may not come up even once. We don't promise recommendations or rankings."))}</div>`,
  );

  return `${top}
<div class="wrap">
${fixSection}
${aiSection}${learnedSection}
${allSection}
${scrapeSection}
${noteSection}
${diff}
${ask?.stage === "done" ? `${keepBox(lang, ask, o.example)}\n` : ""}${goGrid(l("이어서 보기", "Keep going"), [
    { href: orderHref(l, u, undefined, o.example ? undefined : r.url), icon: "chart", t: l("조사 신청하기", "Order a report"), s: l(`${P.basic}부터, 한 번만 결제해요`, `From ${P.basic}, pay once`) },
    { href: u("/audit/sample"), icon: "report", t: l("샘플 리포트 보기", "See the sample report"), s: l("조사를 하면 무엇을 받는지 봐요", "What you get from a full report") },
    { href: u(`${LEARNED_PATH}#models`), icon: "clock", t: l("AI마다 언제까지 학습했을까요?", "How recent is each AI's knowledge?"), s: l("ChatGPT, Claude, Gemini의 날짜를 한곳에서 봐요", "See the dates for ChatGPT, Claude and Gemini") },
    { href: u("/submit"), icon: "site", t: l("내 서비스 올리기", "List your tool"), s: l("AI가 찾는 목록에 무료로 올려요", "Free, in an index that AI searches") },
  ])}
</div>`;
}

export function checkedPage(o: CheckedOpt) {
  const l = pick(o.lang);
  return v2page({
    lang: o.lang,
    path: o.path ?? CHECK_PATH,
    baseUrl: o.baseUrl,
    sheet: "free",
    loggedIn: o.loggedIn,
    noindex: true,
    title: o.example ? l("점검 결과 예시 · MakerIndex", "Example check result · MakerIndex") : l("무료 점검 결과 · MakerIndex", "Free check result · MakerIndex"),
    description: l(`AI가 이 페이지를 읽을 수 있는지 ${PAGE_CHECKS}가지, 보안 설정 ${SECURITY_CHECKS}가지, 수집 로봇이 가져갈 수 있는 것 ${SCRAPE_CHECKS}가지를 확인한 결과예요.`, `The result of ${PAGE_CHECKS} page checks, ${SECURITY_CHECKS} security checks and ${SCRAPE_CHECKS} scraper checks.`),
    main: checkedMain(o),
  });
}
