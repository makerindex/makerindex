// 무료 점검 /makers/check 시작 화면(12/16 대표 확정 시안, 개편안 5-7). 주소를 넣기 전과 주소가 잘못됐을 때의 화면
import { prices } from "../../lib/plans";
import { SITES_CHECKED, SITES_MISSED } from "../../lib/readability-count";
import type { Lang } from "../../i18n";
import { CHECK_PATH, type CheckError, checkErrorText } from "../find-check";
import { READABILITY_PATH } from "../research-readability";
import { units, versus } from "./checked";
import { freeStart } from "./free";
import { learnedAsk } from "./learned-part";
import { PAGE_CHECKS, SECURITY_CHECKS } from "./free-say";
import { SCRAPE_CHECKS } from "../../db/scrape-check";
import { esc, ico, pick, urlFor, v2page } from "./layout";
import { faq, goGrid, overview, section, sym } from "./parts";

export function checkPageV2(o: { lang: Lang; baseUrl: string; loggedIn?: boolean; input?: string; error?: CheckError; asks?: boolean }) {
  const l = pick(o.lang), u = urlFor(o.lang), P = prices(o.lang);
  const left = `<h1 id="page-title">${l("AI가 내 페이지를<br><em>읽을 수 있나요?</em>", "Can AI<br><em>read your page?</em>")}</h1>
<p class="lead">${l(`10초면 내 페이지에서 무엇부터 고칠지 알 수 있어요. 고칠 것이 있으면 내 AI에게 붙여 넣을 문장까지 만들어 드려요. AI가 읽을 수 있는지 ${PAGE_CHECKS}가지, 보안 설정 ${SECURITY_CHECKS}가지, 수집 로봇 ${SCRAPE_CHECKS}가지를 확인해요. 12월에는 MakerIndex에 올라온 사이트 ${SITES_CHECKED}곳 중 ${SITES_MISSED}곳이 AI가 읽는 데 필요한 것을 하나 이상 놓쳤어요.`, `In 10 seconds, find out what to fix first on your page. If something needs fixing, you get a message to paste into your AI. We run ${PAGE_CHECKS} checks on whether AI can read the page, ${SECURITY_CHECKS} on its security settings and ${SCRAPE_CHECKS} on what a competitor's crawler could take. In December, ${SITES_MISSED} of the ${SITES_CHECKED} sites we checked on MakerIndex missed at least one thing AI needs to read a page.`)}</p>
<form class="go-form" action="${u(CHECK_PATH)}" method="post">${ico("globe")}<label class="sr" for="go-input">${l("점검할 주소", "Address to check")}</label><input id="go-input" name="url" type="text" inputmode="url" enterkeyhint="go" autocomplete="url" autocapitalize="none" spellcheck="false" maxlength="2000" required placeholder="${l("예: myapp.com", "e.g. myapp.com")}" value="${esc(o.input ?? "")}"${o.error ? ' aria-invalid="true" aria-describedby="check-error"' : ""}><button class="btn primary" type="submit">${l("무료로 점검하기", "Check for free")}${ico("right")}</button></form>${o.error ? `<p class="form-error" id="check-error" role="alert">${ico("alert")}${checkErrorText(o.lang, o.error)}</p>` : ""}
<div class="under-form"><span>${ico("check")}${l("로그인 없이 바로", "No login")}</span><span>${ico("lock")}${l("주소는 저장하지 않아요", "We don't store the address")}</span><span>${ico("clock")}${l("약 10초", "About 10 seconds")}</span></div>
<div class="acts top-gap"><a class="btn quiet" href="${u(CHECK_PATH)}?example=1">${l("결과 예시 보기", "See an example result")}${ico("right")}</a></div>`;
  const peekRow = (icon: string, t: string, v: string, body: string) => `<li><span class="peek-ico">${ico(icon)}</span><div><p><b>${t}</b><span>${v}</span></p>${body}</div></li>`;
  const peek = `<figure class="panel peek" aria-labelledby="peek-title"><figcaption id="peek-title">${l("한 번에 다섯 가지를 받아요", "One check, five results")}<span class="example">${l("가상 예시", "Made-up example")}</span></figcaption><ul>
${peekRow("robot", l("AI가 읽을 수 있나요?", "Can AI read it?"), l(`${PAGE_CHECKS}개 중 6개 통과`, `6 of ${PAGE_CHECKS} passed`), units(6, 1, 0, PAGE_CHECKS - 7))}
${peekRow("shield", l("보안 설정은 괜찮나요?", "Are the security settings OK?"), l(`${SECURITY_CHECKS}개 중 4개 통과`, `4 of ${SECURITY_CHECKS} passed`), units(4, SECURITY_CHECKS - 4))}
${peekRow("site", l("경쟁사의 수집 로봇이 무엇을 가져갈 수 있나요?", "What could a competitor's scraper take?"), l(`${SCRAPE_CHECKS}개 중 2개 통과`, `2 of ${SCRAPE_CHECKS} passed`), units(2, 1, 0, SCRAPE_CHECKS - 3))}
${peekRow("clock", learnedAsk(l), l("연 달을 고르면 바로", "Pick your launch month"), "")}
${peekRow("copy", l("어떻게 고치나요?", "How do I fix it?"), l("복사할 문장 4개", "4 messages to copy"), `<div class="peek-say">${l("“소개와 요금표가 자바스크립트 없이도 보이게 해 줘.”", "“Make the description and price table visible without JavaScript.”")}</div>`)}</ul></figure>`;
  const trio = (icon: string, h: string, p: string, xs: string[]) =>
    `<div>${sym(icon)}<h3>${h}</h3><p class="mini">${p}</p><ul>${xs.map((x) => `<li><i>${ico("check")}</i><span>${x}</span></li>`).join("")}</ul></div>`;

  const main = o.asks ? freeStart(o.lang, o) : `${overview(left, peek)}
<div class="wrap">
${section({ id: "t1", num: "01", kicker: l("확인하는 것", "What we check"), h: l("페이지, 보안, 수집 로봇을 확인하고<br>고칠 문장을 드려요", "We check your page, its security and what scrapers can take,<br>then tell you what to fix") }, `<div class="panel trio four">
${trio("robot", l(`페이지 ${PAGE_CHECKS}가지`, `${PAGE_CHECKS} page checks`), l("AI 로봇이 내 페이지를 읽을 수 있는지 봐요.", "Whether AI crawlers can read your page."), [l("AI 로봇을 막고 있지 않나요?", "Are AI crawlers blocked?"), l("자바스크립트 없이도 글이 보이나요?", "Is the text there without JavaScript?"), l("제목, 설명, 서비스 정보를 AI가 알아보게 적어 뒀나요?", "Are the title, description and product details machine-readable?"), l("검색에서 찾을 수 있게 해 뒀나요?", "Can search engines find it?")])}
${trio("shield", l(`보안 ${SECURITY_CHECKS}가지`, `${SECURITY_CHECKS} security checks`), l("밖에서 누구나 볼 수 있는 설정만 봐요.", "Only settings anyone can see from outside."), [l("암호화된 주소로 연결되나요?", "Is the connection encrypted?"), l("인증서가 유효한가요?", "Is the certificate valid?"), l("내 주소를 사칭한 메일을 막나요?", "Is email spoofing blocked?"), l("브라우저 보호 설정이 켜져 있나요?", "Are browser protections on?")])}
${trio("site", l(`수집 로봇 ${SCRAPE_CHECKS}가지`, `${SCRAPE_CHECKS} scraper checks`), l("밖에서 누구나 볼 수 있는 것만 한 번씩 열어 봐요.", "We open only what anyone can see, once each."), [l("robots.txt가 숨길 주소를 알려 주지 않나요?", "Does robots.txt keep hidden addresses to itself?"), l("원본 코드 지도가 공개되어 있지 않나요?", "Are source maps kept private?"), l("이메일과 개발용 주소가 드러나 있지 않나요?", "Are emails and development addresses hidden?"), l("경쟁사 분석 도구의 로봇이 들어오나요?", "Do competitor research crawlers get in?")])}
${trio("copy", l("고칠 문장", "Messages to copy"), l("코드를 고치는 AI에 그대로 붙여 넣으면 돼요.", "Paste them into the AI that edits your code."), [l("중요한 것부터 순서대로 적어요", "The most important fixes come first"), l("하나씩 또는 한 번에 복사해요", "Copy one at a time or all at once"), l("직접 설정할 일은 따로 표시해요", "Fixes you make yourself are marked"), l("고친 뒤에 다시 점검할 수 있어요", "Check again after you fix things")])}
</div>`)}
${section({ id: "t2", num: "02", kicker: l("무료 점검과 조사의 차이", "Free check or report"), h: l("점검에서 끝내지 말고<br>추천받기 위해 할 일까지 받으세요", "Don't stop at the check.<br>Get a to-do list for being recommended"), p: l("무료 점검으로는 AI가 내 페이지를 읽지 못하는 문제를 찾아 고쳐요. AI 추천 조사로는 내 서비스가 빠지는 질문과 그 자리에 추천된 서비스를 보고, 추천받을 기회를 만들려면 무엇부터 할지 순서대로 받아요.", "The free check finds what keeps AI from reading your page, so you can fix it. The AI recommendation report shows which questions leave you out and who gets recommended instead, then lists what to do first to give yourself a chance.") }, versus(o.lang, false))}
${faq(l, "03", [
    [l("내 사이트가 아니어도 되나요?", "Can I check a site that isn't mine?"), `<p>${l("네. 로그인 없이 누구나 볼 수 있는 페이지면 돼요. 그래서 보안도 누구나 볼 수 있는 설정만 확인해요. 숨은 파일이나 노출된 키는 AI 추천 조사에서 소유자를 확인한 뒤에 봐요.", "Yes, any page that anyone can open without logging in. That's why we only check security settings anyone can see. Checks for hidden files and exposed keys are part of the full report, after we confirm you own the site.")}</p>`],
    [l("보안을 모두 통과하면 안전한가요?", "Does passing every security check mean I'm safe?"), `<p>${l("그런 뜻은 아니에요. 밖에서 보이는 기본 설정만 본 결과예요. 로그인한 뒤의 화면이나 데이터베이스는 보지 않아요.", "No. These are basic settings that can be seen from outside. We don't look behind your login or at your database.")}</p>`],
    [l("왜 점수로 알려 주지 않나요?", "Why isn't there a score?"), `<p>${l("AI가 항목마다 얼마나 중요하게 보는지는 AI 회사 밖에서 알 수 없어요. 그래서 점수를 만들지 않고, 확인한 사실과 통과한 개수만 보여 드려요.", "Nobody outside the AI companies knows how much weight AI gives each item. So we don't make up a score. We show what we saw and how many checks passed.")}</p>`],
    [l("결과를 저장하나요?", "Do you keep the result?"), `<p>${l("주소는 저장하지 않아요. 연구 통계에 쓰려고 항목마다 통과했는지와 점검한 날짜를 1년 동안 저장해요. 같은 사이트를 두 번 세지 않게, 도메인은 알아볼 수 없는 값으로 바꿔서 함께 둬요.", "We don't store the address. For research statistics we keep whether each item passed and the date, for one year, with the domain turned into an unreadable value so the same site isn't counted twice.")}</p><a class="text-link" href="${u("/privacy")}">${l("개인정보 처리방침 보기", "Read the privacy policy")}${ico("right")}</a>`],
  ])}
${goGrid(l("이어서 보기", "Keep going"), [
    { href: u("/audit"), icon: "chart", t: l("AI 추천 조사", "AI recommendation report"), s: l(`AI에게 여러 번 물어봐요. ${P.basic}부터`, `We ask AI the questions your customers might ask, many times. From ${P.basic}`) },
    { href: u("/audit/sample"), icon: "report", t: l("샘플 리포트 보기", "See the sample report"), s: l("조사를 하면 무엇을 받는지 봐요", "What you get from a full report") },
    { href: u(READABILITY_PATH), icon: "search", t: l("사이트 86곳을 점검한 연구", "Our study of 86 sites"), s: l("절반은 무슨 서비스인지 AI가 알아보게 적어 두지 않았어요", "Half don't tell AI what they are") },
    { href: u("/submit"), icon: "site", t: l("내 서비스 올리기", "List your tool"), s: l("AI가 찾는 목록에 무료로 올려요", "Free, in an index that AI searches") },
  ])}
</div>`;

  return v2page({
    lang: o.lang,
    path: CHECK_PATH,
    baseUrl: o.baseUrl,
    sheet: "free",
    loggedIn: o.loggedIn,
    title: l("무료 점검: AI가 내 페이지를 읽을 수 있나요? · MakerIndex", "Free check: can AI read your page? · MakerIndex"),
    description: l(`주소만 넣으면 AI가 내 페이지를 읽을 수 있는지 ${PAGE_CHECKS}가지, 보안 설정 ${SECURITY_CHECKS}가지, 수집 로봇이 가져갈 수 있는 것 ${SCRAPE_CHECKS}가지를 약 10초 만에 확인해요. 고칠 문장까지 받아요. 로그인 없이 무료예요.`, `Enter your page's web address for ${PAGE_CHECKS} checks on whether AI crawlers can read it, ${SECURITY_CHECKS} on its security settings and ${SCRAPE_CHECKS} on what scrapers could take. Free, about 10 seconds, no login.`),
    main,
    jsonLd: [{ "@type": "WebApplication", name: l("MakerIndex 무료 점검", "MakerIndex free check"), url: `${o.baseUrl}${u(CHECK_PATH)}`, applicationCategory: "DeveloperApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, publisher: { "@id": `${o.baseUrl}/#org` } }],
  });
}
