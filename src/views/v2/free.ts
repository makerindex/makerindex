// 무료 점검 시작 화면: AI에게도 물어볼 수 있을 때의 본문(개편안 5-7 · 할 일 55). 물어볼 수 없을 때의 본문과 페이지 틀은 check.ts에 있다.
import type { Lang } from "../../i18n";
import { FREE_CHECK, prices } from "../../lib/plans";
import { CHECK_PATH, type CheckError, checkErrorText } from "../find-check";
import { ASKS, USED } from "./ask-parts";
import { units, versus } from "./checked";
import { PAGE_CHECKS, SECURITY_CHECKS } from "./free-say";
import { SCRAPE_CHECKS } from "../../db/scrape-check";
import { esc, ico, pick, urlFor } from "./layout";
import { learnedAsk } from "./learned-part";
import { faq, goGrid, overview, section, sym } from "./parts";

/** 주소를 넣기 전 화면 */
export function freeStart(lang: Lang, o: { input?: string; error?: CheckError } = {}): string {
  const l = pick(lang), u = urlFor(lang), P = prices(lang);
  const left = `<h1 id="page-title">${l("AI가 내 서비스를<br><em>알고 있나요?</em>", "Does AI know<br><em>your product?</em>")}</h1>
<p class="lead">${l("주소를 넣으면 페이지와 보안을 먼저 확인해요. 이어서 ChatGPT, Claude, Gemini에게 직접 물어보고 답을 그대로 보여 드려요.", "Enter your address. We check your page and its security first. Then we ask ChatGPT, Claude and Gemini and show you exactly what they say.")}</p>
<form class="go-form" action="${u(CHECK_PATH)}" method="post">${ico("globe")}<label class="sr" for="go-input">${l("점검할 주소", "Address to check")}</label><input id="go-input" name="url" type="text" inputmode="url" enterkeyhint="go" autocomplete="url" autocapitalize="none" spellcheck="false" maxlength="2000" required placeholder="${l("예: myapp.com", "e.g. myapp.com")}" value="${esc(o.input ?? "")}"${o.error ? ' aria-invalid="true" aria-describedby="check-error"' : ""}><button class="btn primary" type="submit">${l("무료로 점검하기", "Check for free")}${ico("right")}</button></form>${o.error ? `<p class="form-error" id="check-error" role="alert">${ico("alert")}${checkErrorText(lang, o.error)}</p>` : ""}
<div class="under-form"><span>${ico("check")}${l("로그인 없이 바로", "No login")}</span><span>${ico("check")}${l("무료", "Free")}</span><span>${ico("clock")}${l("첫 결과까지 약 10초", "First results in about 10 seconds")}</span></div>
<div class="acts top-gap"><a class="btn quiet" href="${u(CHECK_PATH)}?example=1">${l("결과 예시 보기", "See an example result")}${ico("right")}</a></div>`;
  const peekRow = (icon: string, t: string, v: string, body: string) => `<li><span class="peek-ico">${ico(icon)}</span><div><p><b>${t}</b><span>${v}</span></p>${body}</div></li>`;
  const peek = `<figure class="panel peek" aria-labelledby="peek-title"><figcaption id="peek-title">${l("한 번에 다섯 가지를 알려 드려요", "One check, five answers")}<span class="example">${l("가상 예시", "Made-up example")}</span></figcaption><ul>
${peekRow("robot", l("AI가 읽을 수 있나요?", "Can AI read it?"), l(`${PAGE_CHECKS}개 중 6개 통과`, `6 of ${PAGE_CHECKS} passed`), units(6, 1, 0, PAGE_CHECKS - 7))}
${peekRow("shield", l("보안 설정은 괜찮나요?", "Are the security settings OK?"), l(`${SECURITY_CHECKS}개 중 4개 통과`, `4 of ${SECURITY_CHECKS} passed`), units(4, SECURITY_CHECKS - 4))}
${peekRow("site", l("경쟁사의 수집 로봇이 무엇을 가져갈 수 있나요?", "What could a competitor's scraper take?"), l(`${SCRAPE_CHECKS}개 중 2개 통과`, `2 of ${SCRAPE_CHECKS} passed`), units(2, 1, 0, SCRAPE_CHECKS - 3))}
${peekRow("clock", learnedAsk(l), l("연 달을 고르면 바로", "Pick your launch month"), "")}
${peekRow("chat", l("AI 답에 내 서비스가 나오나요?", "Does AI mention you?"), l("한 곳의 답에 나옴", "Mentioned by 1 of 3"), `<div class="who3">${USED.map((m, i) => `<span class="say${i ? "" : " on"}">${i ? "" : ico("check")}${m.ai}</span>`).join("")}</div>`)}</ul></figure>`;
  const trio = (icon: string, h: string, p: string, xs: string[]) =>
    `<div>${sym(icon)}<h3>${h}</h3><p class="mini">${p}</p><ul>${xs.map((x) => `<li><i>${ico("check")}</i><span>${x}</span></li>`).join("")}</ul></div>`;

  return `${overview(left, peek)}
<div class="wrap">
${section({ id: "t1", num: "01", kicker: l("확인하는 것", "What we check"), h: l("페이지, 보안, 수집 로봇, AI 답을<br>차례로 확인해요", "Your page, its security, what scrapers<br>can take, and what AI says") }, `<div class="panel trio four">
${trio("robot", l(`페이지 ${PAGE_CHECKS}가지`, `${PAGE_CHECKS} page checks`), l("AI 로봇이 내 페이지를 읽을 수 있는지 봐요. 약 10초 걸려요.", "Whether AI crawlers can read your page. Takes about 10 seconds."), [l("AI 로봇을 막고 있지 않나요?", "Are AI crawlers blocked?"), l("글이 처음부터 보이나요?", "Is the text there from the start?"), l("제목, 설명, 가격을 표시했나요?", "Are the title, description and price stated?"), l("검색에서 찾을 수 있게 해 뒀나요?", "Can search engines find it?")])}
${trio("shield", l(`보안 ${SECURITY_CHECKS}가지`, `${SECURITY_CHECKS} security checks`), l("누구나 볼 수 있는 설정만 봐요. 페이지와 함께 나와요.", "Only settings anyone can see. You get these along with the page checks."), [l("암호화된 주소로 연결되나요?", "Is the connection encrypted?"), l("인증서가 유효한가요?", "Is the certificate valid?"), l("내 주소를 사칭한 메일을 막나요?", "Is email spoofing blocked?"), l("브라우저 보호 설정이 켜져 있나요?", "Are browser protections on?")])}
${trio("site", l(`수집 로봇 ${SCRAPE_CHECKS}가지`, `${SCRAPE_CHECKS} scraper checks`), l("누구나 볼 수 있는 것만 한 번씩 열어 봐요. 페이지 점검 결과와 함께 나와요.", "Only what anyone can see, opened once each. You get these with the page checks."), [l("robots.txt가 숨길 주소를 알려 주지 않나요?", "Does robots.txt keep hidden addresses to itself?"), l("원본 코드 지도가 공개되어 있지 않나요?", "Are source maps kept private?"), l("이메일과 개발용 주소가 드러나 있지 않나요?", "Are emails and development addresses hidden?"), l("경쟁사 분석 도구의 로봇이 들어오나요?", "Do competitor research crawlers get in?")])}
${trio("chat", l(`AI 답 ${FREE_CHECK.answers}개`, `${FREE_CHECK.answers} AI answers`), l("질문을 확인하고 버튼을 누르면 약 1분 걸려요.", "Review the questions, press a button, and wait about a minute."), [l("이름 없이 물어도 내 서비스가 나오나요?", "Do you come up when nobody says your name?"), l("나 대신 누가 나오나요?", "Who comes up instead of you?"), l("내 서비스를 맞게 설명하나요?", "Does AI describe you correctly?"), l("ChatGPT는 어떤 페이지를 보고 답했나요?", "Which pages did ChatGPT use?")])}
</div>`)}
${section({ id: "t2", num: "02", kicker: l("무료 점검과 조사의 차이", "Free check or report"), h: l("무료로 먼저 보고,<br>더 궁금하면 조사해요", "Start free,<br>then go deeper if you need to"), p: l("무료 점검에서는 모델마다 같은 질문을 한 번씩만 물어요. 얼마나 자주 나오는지는 여러 번 물어야 알 수 있어요.", "The free check asks each model every question just once. To learn how often you come up, AI has to be asked many times.") }, versus(lang, false, true))}
${faq(l, "03", [
    [l("로그인해야 하나요?", "Do I need to log in?"), `<p>${l("아니요. 주소만 넣으면 돼요. AI에게 묻기 전에 사람인지 자동으로 확인해요.", "No. Just enter an address. Before we ask AI, we automatically check that you're a person.")}</p>`],
    [l("어떤 AI 모델에 묻나요?", "Which AI models do you ask?"), `<p>${l(`${USED.map((m) => m.full).join(", ")}에 물어요. 모두 빠르게 답하는 가벼운 모델이에요. 더 깊이 따져 보고 답하는 모델에는 AI 추천 조사에서 물어요. 웹은 ChatGPT만 검색해요. Claude와 Gemini에는 검색 없이 물어서, 새로 나온 서비스를 모를 수 있어요.`, `We ask ${USED.map((m) => m.full).join(", ").replace(/, ([^,]*)$/, " and $1")}. All three are lightweight models that answer fast. The full report also asks models that think harder. Only ChatGPT searches the web. We ask Claude and Gemini without search, so they may not know about newer products.`)}</p>`],
    [l("내 사이트가 아니어도 되나요?", "Can I check a site that isn't mine?"), `<p>${l("네. 로그인 없이 누구나 볼 수 있는 페이지면 돼요. 그래서 보안도 누구나 볼 수 있는 설정만 확인해요. 숨은 파일이나 공개된 키는 조사에서 소유자를 확인한 뒤에 봐요.", "Yes, any page that anyone can open without logging in. That's why we only check security settings anyone can see. Hidden files and exposed keys are part of the full report, after we confirm you own the site.")}</p>`],
    [l("보안을 모두 통과하면 안전한가요?", "Does passing every security check mean I'm safe?"), `<p>${l("그런 뜻은 아니에요. 밖에서 보이는 기본 설정만 본 결과예요. 로그인한 뒤의 화면이나 데이터베이스는 보지 않아요.", "No. These are basic settings that can be seen from outside. We don't look behind your login or at your database.")}</p>`],
    [l("결과를 저장하나요?", "Do you keep the results?"), `<p>${l("페이지와 보안만 점검하면 주소는 저장하지 않고, 항목별 결과만 주소 없이 통계에 써요. AI에게 물어보면 결과를 다시 볼 수 있게 30일 동안 보관해요. 결과 주소를 아는 사람만 볼 수 있어요.", "If you only check your page and its security, we don't store the address; we use each item's result in statistics without it. If you ask AI, we keep the result for 30 days so you can come back to it. Only people with the result link can see it.")}</p><a class="text-link" href="${u("/privacy")}">${l("개인정보 처리방침 보기", "Read the privacy policy")}${ico("right")}</a>`],
    [l("AI에게 몇 번이나 물을 수 있나요?", "How often can I ask AI?"), `<p>${l("같은 사이트는 30일에 한 번이에요. 한 달에 준비한 무료 답을 모두 쓰면 다음 달 1일에 다시 물을 수 있어요. 페이지와 보안은 언제든 다시 점검할 수 있어요.", "Once every 30 days for the same site. If we run out of free answers for the month, you can ask again from the 1st of the next month. You can check the page and its security again at any time.")}</p>`],
  ])}
${goGrid(l("이어서 보기", "Keep going"), [
    { href: u("/audit"), icon: "chart", t: l("AI 추천 조사", "AI recommendation report"), s: l(`AI에게 여러 번 물어봐요. ${P.basic}부터`, `We ask AI the questions your customers might ask, many times. From ${P.basic}`) },
    { href: u("/audit/sample"), icon: "report", t: l("샘플 리포트 보기", "See the sample report"), s: l("조사를 하면 무엇을 받는지 봐요", "What you get from a full report") },
    { href: u("/submit"), icon: "site", t: l("내 서비스 올리기", "List your tool"), s: l("AI가 찾는 목록에 무료로 올려요", "Free, in an index that AI searches") },
  ])}
</div>`;
}
