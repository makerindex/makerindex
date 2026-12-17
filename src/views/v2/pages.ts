// 새 디자인의 첫 화면, 조사 소개, 샘플 리포트, 요금, 운영자 소개(시안 design/mockup-v2)
import { ORDER_OPEN, PLANS, prices } from "../../lib/plans";
import type { Lang } from "../../i18n";
import { CHECK_PATH } from "../find-check";
import { auditMain } from "./audit-main";
import { casePage } from "./case";
import { homeMain } from "./home-main";
import { MAIL, PUBLIC_CODE_URL, ico, pick, urlFor, v2page } from "./layout";
import { orderHref } from "./order-link";
import { goGrid, mailto, overview, section, sym } from "./parts";
import { beforePaying, compareTable, deepLine, modelNote, priceBoard } from "./price-parts";
import { sampleMain } from "./sample-main";

type Page = { lang: Lang; baseUrl: string; loggedIn?: boolean };
const setup = (o: Page) => ({ l: pick(o.lang), u: urlFor(o.lang), P: prices(o.lang) });

/** AI와 검색 엔진이 읽는 상품 정보 */
function reportOffers(o: Page) {
  const l = pick(o.lang), ko = o.lang === "ko";
  const offer = (name: string, p: { won: number; usd: number }) => ({
    "@type": "Offer",
    name,
    price: String(ko ? p.won : p.usd),
    priceCurrency: ko ? "KRW" : "USD",
    availability: `https://schema.org/${ORDER_OPEN[o.lang] ? "InStock" : "PreOrder"}`,
    description: ORDER_OPEN[o.lang] ? l("한 번만 결제해요. 「조사 시작」을 누르기 전에는 전액 환불돼요.", "One payment, no auto-renewal. Full refund until you press “Start analysis”.") : l("지금은 메일로 신청을 받아요. 카드 결제는 준비하고 있어요.", "Applications are taken by email for now. Card payment is not open yet."),
    url: `${o.baseUrl}${urlFor(o.lang)("/pricing")}`,
  });
  return [offer(l("기본 조사", "Basic report"), PLANS.basic), offer(l("표준 조사", "Standard report"), PLANS.standard)];
}

/** 첫 화면의 도구 정보(SoftwareApplication 계열 WebApplication): 이름, 설명, 가격(무료 점검과 열린 조사 상품만), 지원 OS */
function homeAppLd(o: Page) {
  const l = pick(o.lang);
  const ko = o.lang === "ko";
  return {
    "@type": "WebApplication",
    name: "MakerIndex",
    url: `${o.baseUrl}${urlFor(o.lang)("/")}`,
    description: l(
      "ChatGPT, Claude, Gemini가 내 서비스를 추천하는지 직접 여러 번 물어 알려 주는 AI 추천 조사와, AI가 내 페이지를 읽을 수 있는지 보는 무료 점검.",
      "An AI recommendation report that asks ChatGPT, Claude and Gemini many times whether they recommend your product, plus a free check of whether AI can read your page.",
    ),
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    browserRequirements: "Any modern web browser",
    inLanguage: ["ko", "en"],
    offers: [
      { "@type": "Offer", name: l("무료 점검", "Free check"), price: "0", priceCurrency: ko ? "KRW" : "USD", availability: "https://schema.org/InStock", url: `${o.baseUrl}${urlFor(o.lang)(CHECK_PATH)}` },
      ...reportOffers(o),
    ],
    publisher: { "@id": `${o.baseUrl}/#org` },
  };
}

export function homePageV2(o: Page) {
  const { l, u, P } = setup(o);
  return v2page({
    ...o,
    path: "/",
    sheet: "home",
    title: l("MakerIndex: 고객이 AI에게 물을 때 내 서비스도 추천받을 수 있게", "MakerIndex: when customers ask AI, give it a reason to pick you"),
    description: l("ChatGPT, Claude, Gemini에 여러 번 물어 내 서비스가 빠지는 질문을 찾고, 추천받기 위해 무엇부터 고칠지 순서대로 정리해 드려요. AI가 내 페이지를 읽는지는 10초 만에 무료로 점검해요.", "We ask ChatGPT, Claude and Gemini many times to find the questions that leave your product out, then list what to fix first. Check for free in 10 seconds whether AI can read your page."),
    main: homeMain(l, u, P),
    jsonLd: [homeAppLd(o), { "@type": "WebSite", name: "MakerIndex", url: o.baseUrl, publisher: { "@id": `${o.baseUrl}/#org` }, potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${o.baseUrl}${u("/tools")}?q={q}` }, "query-input": "required name=q" } }],
  });
}

export function auditPage(o: Page) {
  const { l, u, P } = setup(o);
  return v2page({
    ...o,
    path: "/audit",
    sheet: "main",
    title: l("AI 추천 조사: 추천받고 싶다면 무엇부터 고칠지 찾아 드려요 · MakerIndex", "AI recommendation report: find out what to fix first · MakerIndex"),
    description: l(`AI에게 추천받기 위해 할 일을 중요한 것부터 순서대로 드려요. ChatGPT, Claude, Gemini에 고객이 할 만한 질문을 여러 번 물어, 내 서비스가 빠지는 질문과 그 자리에 추천된 서비스를 찾아요. ${P.basic}부터, 자동 갱신 없음.`, `Get a to-do list for being recommended, most important first. We ask ChatGPT, Claude and Gemini your customers' questions many times to find where you're left out and who comes up instead. From ${P.basic}, no auto-renewal.`),
    main: auditMain(l, u, P),
  });
}

export function samplePage(o: Page) {
  const { l, u, P } = setup(o);
  const freeMail = mailto(
    l("무료 조사 신청", "Free report application"),
    l("무료 조사를 신청해요.\n\n1. 서비스 주소:\n2. 누가 쓰는 서비스인지:\n3. 어떤 상황에서 추천받고 싶은지:\n4. 서비스 이름을 가린 결과를 MakerIndex에 공개하는 데 동의해요(예 또는 아니요):", "I'd like to apply for the free report.\n\n1. Product address:\n2. Who uses it:\n3. Situations where I want it recommended:\n4. I agree that MakerIndex may publish the results with my product's name hidden (yes or no):"),
  );
  return v2page({
    ...o,
    path: "/audit/sample",
    sheet: "report",
    title: l("샘플 리포트: 조사 결과를 처음부터 끝까지 · MakerIndex", "Sample report: the whole result, start to finish · MakerIndex"),
    description: l("AI 추천 조사를 사면 받는 리포트를 가상 서비스로 만들어 본 예시예요. 질문별 결과, 사이트 점검, AI가 인용한 곳, 고칠 것 9건까지 모두 볼 수 있어요.", "An example of the report you get, made for a made-up service: results by question, site checks, the sources AI cited and 9 things to fix."),
    band: `\n<div class="sample-band"><div class="wrap"><span><b>${l("가상 예시", "Made-up example")}</b> · ${l("두레셈은 없는 서비스이고, 숫자와 AI 답은 모두 지어낸 것이에요.", "Duresem doesn't exist. All the numbers and AI answers are made up.")} <a href="${u("/audit/example")}">${l("실제 조사를 바탕으로 한 예시 보기", "See an example based on a real report")}</a></span><a class="btn primary small" href="${orderHref(l, u)}">${l("조사 신청하기", "Order a report")}${ico("right")}</a></div></div>`,
    main: sampleMain(l, u, P, freeMail),
  });
}

/** 조사 결과 예시: 실제 조사를 바탕으로 이름과 숫자를 바꾼 예시(대표 결정 12/16). 고객 리포트는 이렇게 바꾸지 않는다 */
export function examplePage(o: Page) {
  const { l } = setup(o);
  return v2page({
    ...o,
    path: "/audit/example",
    sheet: "case",
    title: l("조사 결과 예시: 같은 질문에 AI 세 곳의 답이 모두 달랐어요 · MakerIndex", "Example findings: three AIs gave three different answers · MakerIndex"),
    description: l("실제 조사를 바탕으로 이름과 숫자를 바꾼 예시예요. PC 관리 앱 하나를 ChatGPT, Claude, Gemini에 물었을 때 어떤 답이 나왔는지, 왜 그랬는지, 먼저 고칠 세 가지를 보여 줘요.", "An example based on a real report, with names and numbers changed. What ChatGPT, Claude and Gemini said about a PC monitoring app, why, and the three fixes to make first."),
    main: casePage(o.lang),
  });
}

/** 신청하는 방법. 카드 결제가 열리기 전까지는 메일로 받고, 열면(ORDER_OPEN) 신청 화면으로 보낸다 */
function applySection(o: Page) {
  const { l, u, P } = setup(o);
  const steps = `<ol class="way3 apply-steps">${ORDER_OPEN[o.lang] ? `<li>${sym("lock")}<h3>${l("주소와 이메일을 적고 결제해요", "Enter your address and email, then pay")}</h3><p>${l("로그인 없이 신청해요. 자동으로 다시 결제되지 않아요.", "No account needed. You're never charged again automatically.")}</p></li><li>${sym("chat")}<h3>${l("질문을 확인하고 시작해요", "Check the questions, then start")}</h3><p>${l("MakerIndex AI가 사이트를 읽고 질문을 만들어요. 원하는 대로 고친 뒤 「조사 시작」을 눌러요. 누르기 전에는 언제든 전액 환불돼요.", "MakerIndex AI reads your site and writes the questions. Change whatever you like, then press “Start analysis”. Full refund any time until you do.")}</p></li>` : `<li>${sym("chat")}<h3>${l("질문을 확인해요", "Review the questions")}</h3><p>${l("보내 드린 질문 초안을 읽고 원하는 대로 고쳐 주세요.","Read the draft questions and change whatever you like.")}</p></li><li>${sym("check")}<h3>${l("결제하고 직접 시작해요", "Pay, then start the analysis yourself")}</h3><p>${l("「시작해 주세요」라고 답장하기 전에는 언제든 전액 환불돼요.", "Full refund any time until you reply “Please start”.")}</p></li>`}<li>${sym("report")}<h3>${l("결과를 받아요", "Get the results")}</h3><p>${l("시작한 때부터 24시간 안에 웹 리포트와 PDF를 보내 드려요.", "A web report and a PDF within 24 hours of the start.")}</p><a class="text-link" href="${u("/audit/sample")}">${l("결과 화면 보기", "See a sample result")}${ico("right")}</a></li></ol>`;
  if (ORDER_OPEN[o.lang])
    return section(
      { id: "apply-title", anchor: "apply", num: "02", kicker: l("신청하는 방법", "How to order"), h: l("결제하고, 질문을 확인한 뒤 시작해요", "Pay, check the questions, then start"), p: l("로그인 없이 바로 신청해요. 「조사 시작」을 누르기 전에는 언제든 전액 환불돼요.", "No account needed. Full refund any time until you press “Start analysis”.") },
      `${steps}
<div class="acts top-gap"><a class="btn primary" href="${orderHref(l, u)}">${l("조사 신청하기", "Order a report")}${ico("right")}</a></div>`,
    );
  const ask = l(
    `AI 추천 조사를 신청해요.\n\n1. 서비스 주소:\n2. 누가 쓰는 서비스인지:\n3. 어떤 상황에서 추천받고 싶은지:\n4. 상품(기본 ${P.basic} 또는 표준 ${P.standard}):`,
    `I'd like to order an AI recommendation report.\n\n1. Product address:\n2. Who uses it:\n3. Situations where I want it recommended:\n4. Report (Basic ${P.basic} or Standard ${P.standard}):`,
  );
  return section(
    { id: "apply-title", anchor: "apply", num: "02", kicker: l("신청하는 방법", "How to order"), h: l("지금은 메일로 신청을 받아요", "Orders are by email for now"), p: l("카드 결제를 준비하고 있어요. 신청하면 질문 초안을 먼저 보내 드리고, 카드로 결제할 수 있게 되면 메일로 알려 드려요. 결제하기 전에는 돈이 들지 않아요.", "Card payment is coming soon. Send us your details and we'll email you the draft questions first, then tell you when card payment is ready. You won't be charged until you choose to pay.") },
    `<div class="panel apply-panel"><div><h3>${l("이 네 가지를 적어 주세요", "Tell us these four things")}</h3><ol class="apply-list"><li>${l("서비스 주소", "Your product's address")}</li><li>${l("누가 쓰는 서비스인지", "Who uses it")}</li><li>${l("어떤 상황에서 추천받고 싶은지", "Situations where you want it recommended")}</li><li>${l(`상품(기본 ${P.basic} 또는 표준 ${P.standard})`, `Which report (Basic ${P.basic} or Standard ${P.standard})`)}</li></ol></div>
<div class="apply-mail"><div class="prompt-header">${ico("mail")}${l("메일에 쓸 내용", "What to write")}</div><blockquote id="apply-text">${ask}</blockquote><div class="acts"><a class="btn primary" href="${mailto(l("AI 추천 조사 신청", "AI recommendation report order"), ask)}">${ico("mail")}${l("메일 쓰기", "Write the email")}</a><button class="btn with-js" type="button" data-copy="apply-text" data-toast="${l(`복사했어요. ${MAIL}로 보내 주세요.`, `Copied. Send it to ${MAIL}.`)}">${ico("copy")}<span>${l("내용 복사", "Copy")}</span></button></div><p class="mini">${l(`받는 곳: ${MAIL}`, `Send to: ${MAIL}`)}</p></div></div>
${steps}`,
  );
}

export function pricingPageV2(o: Page) {
  const { l, u, P } = setup(o);
  // 결제하면 얻는 것(할 일 77). 실제 리포트에 들어 있는 것만 적는다
  const gets = [
    [l("추천받기 위해 할 일", "A to-do list for getting recommended"), l("중요한 것부터 순서대로 받아서 바로 시작할 수 있어요.", "Most important first, so you can start right away.")],
    [l("그대로 붙여 넣을 문장", "Messages ready to paste"), l("코드를 고칠 일은 내 AI에게 맡기면 돼요.", "Hand the code changes to your own AI.")],
    [l("내 서비스가 빠지는 질문", "The questions that leave you out"), l("어떤 고객을 놓치고 있는지, 그 자리에 누가 추천되는지 봐요.", "See which customers you may be missing and who gets recommended instead.")],
  ];
  const left = `<h1 id="page-title">${l(`${P.basic}으로 찾는<br><em>AI에게 추천받을 길</em>`, `For ${P.basic}, see what to fix<br><em>so AI can recommend you</em>`)}</h1><p class="lead">${l(`AI는 같은 질문에도 매번 다르게 답해요. 한두 번 물어본 답만 믿고 고치면 엉뚱한 곳에 시간을 쓸 수 있어요. 기본 조사는 답 ${PLANS.basic.answers}개를 모아 먼저 할 일을 가려 드려요.`, `AI answers the same question differently each time. Act on one or two answers and you could spend your time on the wrong fix. The Basic report uses ${PLANS.basic.answers} answers to work out what to do first.`)}</p><ul class="panel gets">${gets.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join("")}</ul><p class="lead">${l("부가세가 들어 있는 출시 가격이에요. 자동으로 다시 결제되지 않아요.", "Launch prices in US dollars, tax added at checkout. You are never charged again automatically.")}<br><strong>${l("「조사 시작」을 누르기 전에는 언제든 전액 환불돼요.", "Full refund any time until you press “Start analysis”.")}</strong></p><div class="hero-actions"><a class="btn primary" href="${u("/audit/sample")}">${l("결제 전에 샘플 보기", "See the sample first")}${ico("right")}</a><a class="btn" href="${u("/refund")}">${l("환불 안내", "Refund policy")}</a><a class="btn quiet" href="#which">${l("나에게 맞는 것 고르기", "Which one fits me?")}${ico("down")}</a></div>`;
  const pickRow = (icon: string, h: string, p: string, btn: string) => `<li>${sym(icon, "small cool")}<div><h3>${h}</h3><p>${p}</p></div><div class="right">${btn}</div></li>`;
  const main = `${overview(left)}
<div class="wrap">
<div class="body-first">${priceBoard(l, u, P)}
${modelNote(l)}
<article class="panel future-plan" aria-labelledby="future-title"><div class="plan-title"><h3 id="future-title">${l("정밀", "Deep")}</h3><span class="tag">${l("준비 중", "Coming later")}</span></div><p class="future-price">${P.deepBig}</p><div class="future-info"><p>${deepLine(l)}</p><p>${l("물어볼 AI 한 곳의 이용 조건을 확인하고 있어서 아직 신청할 수 없어요.", "Not available yet. We are checking the terms of one of the AI services it would use.")}</p></div></article>
${compareTable(l, u, P)}
<aside class="panel again"><div><h3>${l("기본에서 표준으로 올릴 수 있어요", "Move up from Basic to Standard")}</h3><p>${l(`「조사 시작」을 누르기 전까지 차액 <strong>${P.upgrade}</strong>만 내면 돼요.`, `Before you press “Start analysis”, pay only the <strong>${P.upgrade}</strong> difference.`)}</p></div></aside></div>
${section({ id: "which-title", anchor: "which", num: "01", kicker: l("고르기", "Choosing"), h: l("나에게는 어떤 게 맞을까요?", "Which one fits you?") }, `<ul class="panel lines">
${pickRow("eye", l("AI가 내 페이지를 읽는지만 궁금해요", "I only want to know whether AI can read my page"), l("무료 점검이면 충분해요. 10초 걸려요.", "The free check is enough. It takes 10 seconds."), `<a class="btn small" href="${u(CHECK_PATH)}">${l("무료 점검하기", "Check for free")}${ico("right")}</a>`)}
${pickRow("flag", l("꼭 필요한 상황 몇 가지만 확인하고 싶어요", "I want to check a few key situations"), l("기본 조사가 맞아요. 질문 10개로 살펴봐요.", "Basic fits. It uses 10 questions."), `<a class="btn small" href="${ORDER_OPEN[o.lang] ? orderHref(l, u, "basic") : "#apply"}">${l("기본으로 신청", "Order Basic")}${ico("right")}</a>`)}
${pickRow("chart", l("왜 추천되지 않는지 제대로 알고 고치고 싶어요", "I want to know why I'm not recommended, and fix it"), l("표준 조사가 맞아요. 질문 20개를 AI 모델 9개에 묻고, 비교 서비스 5곳까지 봐요.", "Standard is the right fit. It asks 9 AI models 20 questions and compares up to 5 services."), `<a class="btn primary small" href="${ORDER_OPEN[o.lang] ? orderHref(l, u, "standard") : "#apply"}">${l("표준으로 신청", "Order Standard")}${ico("right")}</a>`)}
${pickRow("repeat", l("AI 답이 매일 어떻게 달라지는지 지켜봐야 해요", "I need to watch how AI answers change every day"), l("매달 요금을 내는 다른 회사의 구독 서비스가 더 맞아요. MakerIndex는 한 번씩 조사해요.", "A monthly subscription tool fits better. MakerIndex measures once per order."), "")}</ul>`)}
${applySection(o)}
${section({ id: "t3", num: "03", kicker: l("결제 전 안내", "Before you pay"), h: l("결제 전에 알아 두세요", "Good to know before you pay") }, beforePaying(l, u))}
${goGrid(l("결제하기 전에<br>무료로 확인해 보세요", "See for yourself,<br>free, before you pay"), [
    { href: u("/audit/sample"), icon: "report", t: l("샘플 리포트 보기", "See the sample report"), s: l("받을 결과를 처음부터 끝까지 볼 수 있어요", "The whole result, start to finish") },
    { href: u(CHECK_PATH), icon: "search", t: l("무료 점검 먼저 하기", "Try the free check first"), s: l("로그인 없이 10초면 돼요", "10 seconds, no login") },
    { href: u("/audit"), icon: "list", t: l("무엇을 조사하는지 보기", "See what we measure"), s: l("받을 리포트와 진행 방법을 설명해요", "What you receive and how it works") },
    { href: `mailto:${MAIL}`, icon: "mail", t: l("메일로 물어보기", "Ask by email"), s: MAIL, end: "mail" },
  ])}
</div>`;
  return v2page({
    ...o,
    path: "/pricing",
    sheet: "main",
    title: l(`요금: ${P.basic}으로 찾는 AI에게 추천받을 길 · MakerIndex`, `Pricing: for ${P.basic}, see what to fix so AI can recommend you · MakerIndex`),
    description: ORDER_OPEN[o.lang] ? l(`AI 추천 조사 기본 ${P.basic}, 표준 ${P.standard}. 결제하면 MakerIndex AI가 질문을 만들고, 확인한 뒤 시작해요. 자동 갱신이 없고, 「조사 시작」을 누르기 전에는 전액 환불돼요.`, `AI recommendation report: Basic ${P.basic}, Standard ${P.standard}, plus tax. After you pay, MakerIndex AI writes the questions and you check them before we start. No auto-renewal, and a full refund until you press “Start analysis”.`) : l(`AI 추천 조사 기본 ${P.basic}, 표준 ${P.standard}. 지금은 메일로 신청을 받고 카드 결제는 준비하고 있어요. 자동 갱신이 없고, 조사를 시작하기 전에는 전액 환불돼요.`, `AI recommendation report: Basic ${P.basic}, Standard ${P.standard}, plus tax. Order by email for now; card payment is coming. No auto-renewal, and a full refund until the analysis starts.`),
    main,
    jsonLd: [{ "@type": "Service", name: l("AI 추천 조사", "AI recommendation report"), serviceType: l("AI 추천 조사", "AI recommendation report"), description: l("고객이 할 만한 질문을 ChatGPT, Claude, Gemini에게 여러 번 물어 몇 번 나왔는지, 누가 대신 추천됐는지, 무엇부터 고칠지 알려 주는 1회 조사.", "A one-time report that asks ChatGPT, Claude and Gemini the questions customers would ask, many times, and shows how often a product comes up, who comes up instead, and what to fix first."), url: `${o.baseUrl}${u("/pricing")}`, provider: { "@id": `${o.baseUrl}/#org` }, offers: reportOffers(o) }],
  });
}

export function aboutPage(o: Page) {
  const { l, u } = setup(o);
  const card = (icon: string, t: string, p: string) => `<div>${sym(icon, "small")}<div><b>${t}</b><p>${p}</p></div></div>`;
  const step = (icon: string, t: string, p: string) => `<li>${sym(icon)}<h3>${t}</h3><p>${p}</p></li>`;
  const main = `${overview(`<h1 id="page-title">${l("AI 답을 직접 조사하고<br><em>결과마다 근거를 붙여 드려요</em>", "We measure AI answers<br><em>and show the evidence</em>")}</h1><p class="lead">${l("좋은 서비스를 만들어도 AI가 추천하지 않으면 고객을 만나기 어려워요. 왜 추천에서 빠지는지 조사하는 곳이 필요해서 MakerIndex를 만들었어요.", "Even a good product struggles to reach customers when AI doesn't recommend it. We built MakerIndex to find out why AI leaves a product out.")}</p><div class="hero-actions"><a class="btn primary" href="${u("/research")}">${l("연구 글 보기", "Read our research")}${ico("right")}</a><a class="btn" href="${u("/audit/sample")}">${l("샘플 리포트 보기", "See the sample report")}${ico("right")}</a></div>`)}
<div class="wrap">
${section({ id: "t7", cls: "tight", h: l("이렇게 조사하고, 이렇게 확인해요", "How we measure and check") }, `<ol class="way3">${step("chat", l("공식 방법으로 물어요", "We ask AI the official way"), l("AI 회사가 허락한 공식 API만 써요. 같은 질문을 여러 번 물어요.", "We use only the official APIs the AI companies provide, and ask each question many times."))}${step("chart", l("횟수를 세고, 오차를 함께 적어요", "We count, and show the margin of error"), l("한 번 나온 답을 결과라고 말하지 않아요. 차이가 우연일 수 있으면 그렇다고 적어요.", "One answer is never a result. When a gap could be chance, we say so."))}${step("eye", l("보내기 전에 사람이 봐요", "A person checks before sending"), l("시험 판매 동안 모든 리포트를 대표가 확인한 뒤 보내요.", "During our trial run, Jinho Lee reviews every report before it goes out."))}</ol>`)}
${section({ id: "t8", h: l("누가 만드나요", "Who makes it") }, `<div class="cards one"><article class="panel person"><div class="photo mono" aria-hidden="true">${l("이진호", "JL")}</div><div><h3>${l("이진호 · Jinho Lee", "Jinho Lee · <span lang=\"ko\">이진호</span>")}</h3><p class="role">${l("대표 · 조사 책임", "Founder · Head of research")}</p><p>${l("조사 설계·방향·검증은 이진호가 맡고, 자료 수집·개발·초안에는 지시에 따라 AI 도구를 씁니다.", "Jinho Lee designs, directs and verifies the research. AI tools, working under his instructions, help with data collection, development and drafts.")}</p></div></article></div>`)}
${section({ id: "t9", h: l("지키는 것", "What we stand by") }, `<div class="glance">${card("list", l("돈으로 순서를 바꾸지 않아요", "Money doesn't change the order"), l("조사를 사도 소프트웨어 목록의 순서와 배지는 그대로예요.", "Buying a report doesn't move a tool in our index or change its badge."))}${card("shield", l("추천을 약속하지 않아요", "We don't promise recommendations"), l("누구도 AI의 답을 정할 수 없어요. 확인한 사실만 말해요.", "Nobody can decide what AI answers. We report only what we checked."))}${card("file", l("답을 원문으로 드려요", "You get the AI answers in full"), l("요약만 보지 않고, AI가 한 답 원문을 직접 확인할 수 있어요.", "You don't have to trust a summary. You can read each AI answer word for word."))}</div>`)}
${section({ id: "t10", h: l("연락과 사업자 정보", "Contact and business details") }, `<div class="panel contact" style="margin-top:0"><div><h3>${MAIL}</h3><p>${l("1영업일 안에 답해요. 사업자 정보는 이 페이지 맨 아래에 있어요.", "We reply within one business day. Business details are at the bottom of this page.")}</p></div><div class="contact-actions"><a class="btn primary" href="mailto:${MAIL}">${ico("mail")}${l("메일로 물어보기", "Ask by email")}</a><a class="btn quiet" href="${PUBLIC_CODE_URL}" target="_blank" rel="noopener">${l("공개 코드", "Public code")}${ico("external")}</a><a class="btn quiet" href="https://www.ftc.go.kr/bizCommPop.do?wrkr_no=1875200849" target="_blank" rel="noopener noreferrer">${l("사업자 정보 확인", "Business registration")}${ico("external")}</a></div></div>`)}
${goGrid(l("이어서 보기", "Keep going"), [
    { href: u("/audit"), icon: "chart", t: l("AI 추천 조사", "AI recommendation report"), s: l("무엇을 어떻게 조사하는지 봐요", "What we measure, and how") },
    { href: u("/research"), icon: "report", t: l("연구", "Research"), s: l("직접 측정한 결과를 매달 올려요", "Our own measurements, every month") },
    { href: u("/ranking"), icon: "list", t: l("순위 정하는 법", "How ranking works"), s: l("소프트웨어 목록의 순서를 정하는 기준이에요", "How the tool index is ordered") },
  ])}
</div>`;
  return v2page({
    ...o,
    path: "/about",
    sheet: "main",
    title: l("운영자 소개 · MakerIndex", "About MakerIndex: who makes it and how we measure"),
    description: l("MakerIndex는 AI 답을 직접 조사하고 근거와 함께 알려 드려요. 누가 만들고, 어떻게 조사하고, 무엇을 지키는지 알려 드려요.", "MakerIndex measures AI answers and shows the evidence. Meet who makes it, how we measure and what we stand by."),
    main,
    jsonLd: [{ "@type": "AboutPage", url: `${o.baseUrl}${u("/about")}`, about: { "@id": `${o.baseUrl}/#org` } }],
  });
}

/** 정보를 다루는 방법(할 일 67): 개인정보 처리방침과 약관에 이미 있는 사실만 한 페이지에 모은다. 없는 보안 인증은 적지 않는다 */
export function securityPage(o: Page) {
  const { l, u } = setup(o);
  const card = (icon: string, t: string, p: string) => `<div>${sym(icon, "small")}<div><b>${t}</b><p>${p}</p></div></div>`;
  const main = `${overview(`<h1 id="page-title">${l("맡긴 정보를<br><em>이렇게 다뤄요</em>", "How we handle<br><em>what you share</em>")}</h1><p class="lead">${l("조사를 맡기기 전에 궁금할 만한 것을 한 페이지에 모았어요. 모두 개인정보 처리방침에도 적혀 있어요.", "What you may want to know before ordering a report, on one page. All of it is also in our privacy policy.")}</p>`)}
<div class="wrap">
${section({ id: "s1", num: "01", kicker: l("조사할 때", "When we measure"), h: l("밖에서 보이는 것만, 공식 방법으로 봐요", "Only what's public, only the official way") }, `<div class="glance">${card("chat", l("AI에게는 공식 API로만 물어요", "We ask AI only through official APIs"), l("AI 앱 화면을 긁어 오지 않아요. 기본·표준 상품의 조사에서는 답을 받으려고 질문과 사이트 이름을 OpenAI, Anthropic, Google(미국)에 보내요.", "We don't scrape AI apps. For Basic and Standard reports, we send your questions and site name to OpenAI, Anthropic and Google (USA) to get answers."))}${card("shield", l("보안 점검은 밖에서 보이는 것만 봐요", "Security checks look only at what's public"), l("숨겨야 할 파일이나 관리자 페이지 같은 주소는 사이트 소유자가 확인하고 동의한 경우에만 열어요. 찾은 키·비밀번호·파일 내용은 저장하지 않고, 종류와 주소만 적어요.", "We open addresses like hidden files or admin pages only when the site owner has verified the site and agreed. We never store keys, passwords or file contents we find; we note only what kind they are and where."))}${card("eye", l("내 사이트의 Google·Bing 자료는 읽기만 해요", "We read your site's Google and Bing data but never change it"), l("연결하면 아무것도 바꾸지 않고 읽기만 해요. 내 리포트에만 쓰고, 연구 통계에는 쓰지 않아요.", "If you connect them, we read without changing anything. We use the data only for your report, never for research statistics."))}</div>`)}
${section({ id: "s2", num: "02", kicker: l("보관", "Storage"), h: l("어디에, 얼마나 보관하는지 알려 드려요", "Where we keep it, and for how long") }, `<div class="glance">${card("globe", l("사이트와 데이터베이스는 Cloudflare(미국)가 맡아요", "Site and database: Cloudflare (USA)"), l("정보는 Cloudflare 네트워크(국외일 수 있어요)에 저장되고, 주고받을 때는 늘 암호화된 연결을 써요.", "Data is stored on Cloudflare's network, which may be outside your country, and always travels over an encrypted connection."))}${card("file", l("리포트는 1년 보관해요", "Reports are kept for one year"), l("요청하면 바로 지워요. 조사에 쓴 질문·답 자료도 운영자의 컴퓨터에 1년 보관한 뒤 지워요.", "If you ask, we delete yours right away. The questions and answers behind it are kept on our own computer for one year, then deleted."))}${card("lock", l("카드번호는 받지 않아요", "We never receive card numbers"), l("결제는 Polar·Stripe(미국)가 처리해요. 결제·환불 기록처럼 법이 보관하라고 한 것은 5년 보관해요.", "Polar and Stripe (USA) handle payment. Records the law requires us to keep, such as payments and refunds, are kept for five years."))}${card("clock", l("기간이 지나면 저절로 지워요", "Expired data is deleted automatically"), l("보관 기간이 지난 정보는 매일 자동으로 지워요.", "Anything past its retention period is deleted automatically every day."))}</div>`)}
${section({ id: "s3", num: "03", kicker: l("쓰지 않는 곳", "What we never do"), h: l("팔지 않고, 광고에 쓰지 않아요", "Not sold, not used for ads") }, `<div class="glance">${card("close", l("개인정보를 팔지 않아요", "We don't sell personal data"), l("위에 적은 곳 말고는 법이 요구할 때만 다른 곳에 줘요. 광고 추적 도구도 쓰지 않아요.", "Beyond the services named above, we share it only when the law requires it. We use no ad trackers."))}${card("report", l("연구 글에는 합계만 써요", "Research uses totals only"), l("내 조사 결과는 누구의 것인지 알 수 없는 합계로만 연구 글에 쓸 수 있어요. 사이트 이름과 질문 원문은 쓰지 않고, 빼 달라고 하면 합계에서도 빼요.", "Only totals that can't be traced to you may appear in research. We never use site names or question wording, and you can ask to be left out of the totals too."))}</div>`)}
${section({ id: "s4", num: "04", kicker: l("요청", "Requests"), h: l("내 정보는 언제든 요청할 수 있어요", "Ask about your data any time") }, `<div class="panel contact" style="margin-top:0"><div><h3>${MAIL}</h3><p>${l("내 정보를 보거나, 고치거나, 내려받거나, 지워 달라고 할 수 있어요. 메일로 요청하면 10일 안에 답해요.", "You can ask us to show, correct, export or delete your data. Email us and we'll answer within 10 days.")}</p></div><div class="contact-actions"><a class="btn primary" href="mailto:${MAIL}">${ico("mail")}${l("메일로 요청하기", "Email a request")}</a><a class="btn quiet" href="${u("/privacy")}">${l("개인정보 처리방침", "Privacy policy")}${ico("right")}</a><a class="btn quiet" href="${u("/terms")}">${l("이용 약관", "Terms")}${ico("right")}</a></div></div>`)}
${goGrid(l("이어서 보기", "Keep going"), [
    { href: u("/audit"), icon: "chart", t: l("AI 추천 조사", "AI recommendation report"), s: l("무엇을 어떻게 조사하는지 봐요", "What we measure, and how") },
    { href: u("/pricing"), icon: "list", t: l("요금", "Pricing"), s: l("한 번 결제하면 한 번 조사해 드려요", "Pay once, measure once") },
    { href: u("/refund"), icon: "refund", t: l("환불 안내", "Refund policy"), s: l("「조사 시작」을 누르기 전에는 전액 환불돼요", "Full refund until you press “Start analysis”") },
  ])}
</div>`;
  return v2page({
    ...o,
    path: "/security",
    sheet: "main",
    title: l("정보를 다루는 방법 · MakerIndex", "Security and data: how MakerIndex handles what you share"),
    description: l("AI에게는 공식 API로만 묻고, 보안 점검은 밖에서 보이는 것만 봐요. 어디에 얼마나 보관하는지, 무엇에 쓰지 않는지, 어떻게 지워 달라고 하는지 알려 드려요.", "We ask AI only through official APIs and check only what's public. Where we keep your data, for how long, what we never use it for, and how to have it deleted."),
    main,
    jsonLd: [{ "@type": "WebPage", url: `${o.baseUrl}${u("/security")}`, about: { "@id": `${o.baseUrl}/#org` } }],
  });
}
