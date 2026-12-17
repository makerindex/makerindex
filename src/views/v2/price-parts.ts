// 요금표와 결제 전 안내: 조사 소개와 요금 페이지가 함께 쓴다
// 글과 구성은 확정 시안(design/mockup-v2) 그대로이고, 한국어와 영어를 나란히 적는다. 서비스 두레셈과 조사 숫자는 모두 지어낸 예시다.
import { DEEP_PENDING, FREE_CHECK, MODELS, PLANS, type Prices, SEARCH_CHECK } from "../../lib/plans";
import { PAGE_CHECKS, SECURITY_CHECKS } from "./free-say";
import { PAID_SCRAPE, SCRAPE_CHECKS } from "../../db/scrape-check";
import type { L, Url } from "./layout";
import { orderHref, orderOpen } from "./order-link";

export const PAID_SECURITY = 11;
const MOST_CHECKS = PAGE_CHECKS + PAID_SECURITY;
type Plan = "free" | "basic" | "standard" | "deep";
type Model = (typeof MODELS)[number];
const asked = (m: Model, p: Plan) => (p === "free" ? (FREE_CHECK.models[m.id] ?? 0) : m.answers[p]);
/** 질문 하나에 받는 답과 묻는 모델의 수. 상품 글에 적는 숫자는 모두 여기서 센다 */
export const perQuestion = (p: "basic" | "standard") => PLANS[p].answers / PLANS[p].questions;
export const modelCount = (p: Plan) => MODELS.filter((m) => asked(m, p)).length;
/** 무료 점검의 AI 답을 열기 전까지 붙이는 표시 */
const notYet = (l: L) => (FREE_CHECK.open ? "" : `<small class="not-yet">${l("준비 중", "Coming later")}</small>`);
const groups = (l: L) => [
  ["light", l("가벼운 모델", "Lightweight models")],
  ["mid", l("중간 모델", "Mid-range models")],
  ["top", l("상위 모델", "High-end models")],
] as const;
const none = (l: L) => `<span class="sr">${l("묻지 않음", "Not asked")}</span><span aria-hidden="true">–</span>`;
const bits = (on: number, all: number) => Array.from({ length: all }, (_, i) => (i < on ? '<i class="on"></i>' : "<i></i>")).join("");

/** 무료 점검, 기본, 표준을 같은 순서로 나란히 보여 준다. 없는 것도 빈칸으로 둬서 차이가 보이게 한다 */
export const priceBoard = (l: L, u: Url, P: Prices) => {
  const count = (n: number, ko: string) => l(`${n}<small>${ko}</small>`, `${n}`);
  const no = `<span class="no">${l("없음", "None")}</span>`;
  const metric = (name: string, value: string, figure: string, empty = false) => `<div${empty ? ' class="nil"' : ""}><dl class="metric-head"><dt>${name}</dt><dd>${value}</dd></dl>${figure}</div>`;
  const plan = (p: "free" | "basic" | "standard", o: { name: string; tag?: string; price: string; about: string; repeat: string; btn: string }) => {
    const d = p === "free" ? { ...FREE_CHECK, rivals: 0 } : PLANS[p], wait = p === "free" ? notYet(l) : "";
    const checks = PAGE_CHECKS + (p === "free" ? SECURITY_CHECKS : PAID_SECURITY), models = modelCount(p);
    return `<article class="plan ${p}" aria-labelledby="plan-${p}-title"><div class="plan-title"><h3 id="plan-${p}-title">${o.name}</h3>${o.tag ? `<span class="tag good">${o.tag}</span>` : ""}</div>
<p class="plan-price">${o.price}</p><p class="plan-description">${o.about}</p>
<div class="metrics">
${metric(l("페이지·보안 점검", "Page and security checks"), count(checks, "가지"), `<div class="check-units" aria-hidden="true">${bits(checks, MOST_CHECKS)}</div>`)}
${metric(l("질문", "Questions") + wait, d.questions ? count(d.questions, "개") : no, `<div class="question-units" aria-hidden="true">${bits(d.questions, PLANS.standard.questions)}</div>`, !d.questions)}
${metric(l("물어볼 AI 모델", "AI models asked") + wait, models ? count(models, "개") : no, `<div class="model-units">${groups(l).map(([tier, name]) => `<p>${name}</p><ul>${MODELS.filter((m) => m.tier === tier).map((m) => { const n = asked(m, p); return `<li${n ? ` class="on" style="--n:${n}"` : ""}><span><small>${m.ai}</small> ${m.model}</span><b>${n ? l(`${n}개`, `${n}`) : none(l)}</b></li>`; }).join("")}</ul>`).join("")}</div>`, !models)}
${metric(l("AI 답 전체", "Total AI answers") + wait, d.answers ? count(d.answers, "개") : no, `<div class="answer-meter" aria-hidden="true"><i style="--n:${d.answers}"></i></div>`, !d.answers)}
${metric(l("비교 서비스", "Services compared"), d.rivals ? count(d.rivals, "곳") : no, `<div class="site-units" aria-hidden="true">${Array.from({ length: PLANS.standard.rivals }, (_, i) => (i < d.rivals ? '<i class="on"><span></span></i>' : "<i></i>")).join("")}</div>`, !d.rivals)}
</div>
<p class="plan-repeat">${o.repeat}</p>${o.btn}</article>`;
  };
  const arrow = '<svg class="ico" aria-hidden="true"><use href="#i-right"/></svg>';
  const order = (cls: string, name: string, p: "basic" | "standard") => `<a class="btn ${cls}" href="${orderHref(l, u, p)}" aria-label="${name}">${l("조사 신청하기", "Order a report")}${arrow}</a>`;
  return `<div class="price-board" role="group" aria-label="${l("무료 점검, 기본 조사, 표준 조사 비교", "Compare the free check, Basic and Standard")}">
${plan("free", { name: l("무료 점검", "Free check"), price: l("0<small>원</small>", "$0"), about: l("AI가 내 페이지를 읽을 수 있는지 먼저 봐요.", "See first whether AI can read your page."), repeat: FREE_CHECK.open ? l("질문 하나에 AI 답을 <strong>3개</strong> 받아요.", "You get <strong>3 AI answers</strong> to each question.") : l("지금은 페이지와 보안만 <strong>10초</strong> 만에 봐요.", "For now, page and security checks in <strong>10 seconds</strong>."), btn: `<a class="btn quiet" href="${u("/makers/check")}">${l("무료 점검하기", "Check for free")}${arrow}</a>` })}
${plan("basic", { name: l("기본", "Basic"), price: P.basicBig, about: l("꼭 궁금한 상황부터 살펴봐요.", "Start with the situations that matter most."), repeat: l(`질문 하나에 AI 답을 <strong>${perQuestion("basic")}개</strong> 받아요.`, `You get <strong>${perQuestion("basic")} AI answers</strong> to each question.`), btn: order("quiet", l("기본 조사 신청하기", "Order a Basic report"), "basic") })}
${plan("standard", { name: l("표준", "Standard"), tag: l("추천", "Recommended"), price: P.standardBig, about: l("질문을 두 배로 늘리고 상위 모델까지 물어봐요.", "Twice the questions, plus the high-end models."), repeat: l(`질문 하나에 AI 답을 <strong class="mint-light">${perQuestion("standard")}개</strong> 받아요.`, `You get <strong class="mint-light">${perQuestion("standard")} AI answers</strong> to each question.`), btn: order("primary", l("표준 조사 신청하기", "Order a Standard report"), "standard") })}
</div>`;
};

/** 요금표 아래 설명. 모델마다 답 수가 다른 까닭과 모델의 기준 날짜 */
export const modelNote = (l: L) => `<div class="price-unit-note"><p>${l("모델 옆의 숫자는 그 모델에게 받는 답의 수예요. ChatGPT와 Claude에는 웹 검색을 켠 채로, 끈 채로 나눠 물어서 답이 Gemini의 두 배예요. 기본과 표준에서는 질문마다 검색 방식별로 가벼운 모델과 중간 모델에 2번씩, 표준에서는 상위 모델에도 1번씩 물어요.", "The number next to each model is how many answers we get from it. ChatGPT and Claude are asked both with and without web search, so they give twice as many answers as Gemini. In Basic and Standard, we ask lightweight and mid-range models each question twice per search mode. Standard also asks high-end models once per search mode.")}</p><p>${l("가벼운 모델은 빠르게 답하는 모델이고, 상위 모델은 더 깊이 따져 보고 답하는 모델이에요. 같은 회사의 AI라도 모델에 따라 추천하는 서비스가 다를 수 있어서 나눠서 물어요.", "Lightweight models answer fast. High-end models think harder before they answer. Two models from the same company can recommend different products, so we ask each kind.")}</p><p>${l("무료 점검에서는 모든 질문을 모델마다 한 번씩만 묻고, 웹은 ChatGPT만 검색해요. 그래서 내 서비스가 나왔는지만 보여 드리고 비율은 계산하지 않아요.", "The free check asks each model every question just once, and only ChatGPT searches the web. So it shows whether you came up, not how often.")}</p><p>${l("모델은 2026년 12월 기준이에요. AI 회사가 새 모델을 내면 바뀔 수 있어요.", "Models are as of December 2026 and may change when the AI companies release new ones.")}</p></div>`;

/** 정밀 상품 한 줄 설명 */
export const deepLine = (l: L) => l(`질문 ${PLANS.deep.questions}개 · 표준의 모델 ${modelCount("standard")}개와 AI 한 곳 더 · 답 ${PLANS.deep.answers}개 · 비교 서비스 ${PLANS.deep.rivals}곳`, `${PLANS.deep.questions} questions · the ${modelCount("standard")} models in Standard plus one more AI · ${PLANS.deep.answers} answers · ${PLANS.deep.rivals} services compared`);

/** 첫 화면의 비교표. 넓은 화면은 표, 휴대폰은 상품마다 한 칸 */
export const planTable = (l: L, P: Prices) => {
  const n = (x: number, ko: string) => (x ? l(`${x}${ko}`, `${x}`) : "");
  const cols = [
    { p: "free", name: l("무료 점검", "Free check"), price: l("0<small>원</small>", "$0"), checks: PAGE_CHECKS + SECURITY_CHECKS, questions: FREE_CHECK.questions, answers: FREE_CHECK.answers, rivals: 0 },
    { p: "basic", name: l("기본", "Basic"), price: P.basicBig, checks: MOST_CHECKS, ...PLANS.basic },
    { p: "standard", name: l("표준", "Standard"), price: P.standardBig, checks: MOST_CHECKS, ...PLANS.standard },
    { p: "deep", name: l('정밀 <span class="tag">준비 중</span>', 'Deep <span class="tag">Coming later</span>'), price: P.deepBig, checks: MOST_CHECKS, ...PLANS.deep },
  ] as const;
  const cls = (p: Plan) => (p === "deep" ? ' class="upcoming"' : "");
  const no = `<span class="no">${l("없음", "None")}</span>`;
  const row = (name: string, cell: (c: (typeof cols)[number]) => string, c = "") => `<tr${c ? ` class="${c}"` : ""}><th scope="row">${name}</th>${cols.map((x) => `<td${cls(x.p)}>${cell(x)}</td>`).join("")}</tr>`;
  const wait = (p: Plan) => (p === "free" ? notYet(l) : "");
  const bar = (x: number) => (x ? `${n(x, "개")}<i class="cell-bar" aria-hidden="true" style="--n:${x}"></i>` : none(l));
  const table = `<table class="price-table"><caption class="sr">${l("무료 점검과 기본, 표준, 정밀 조사의 가격, 점검 수, 질문 수, 모델마다 받는 답의 수, 비교 서비스 수", "Free check, Basic, Standard and Deep: price, checks, questions, answers from each model and services compared")}</caption>
<thead><tr><th scope="col">${l("상품", "Product")}</th>${cols.map((x) => `<th scope="col"${cls(x.p)}><span class="plan">${x.name}</span><span class="price">${x.price}</span></th>`).join("")}</tr></thead>
<tbody>
${row(l("페이지·보안 점검", "Page and security checks"), (x) => n(x.checks, "가지"))}
${row(l("물어볼 질문", "Questions"), (x) => n(x.questions, "개") + wait(x.p))}
${groups(l).map(([tier, name]) => `<tr class="model-cap"><th colspan="5" scope="rowgroup">${name} · ${l("받는 답의 수", "number of answers")}</th></tr>${MODELS.filter((m) => m.tier === tier).map((m) => row(m.full, (x) => bar(asked(m, x.p)), "model")).join("")}`).join("")}
${row(l("이용 조건 확인 중인 AI 한 곳", "One more AI, terms being checked"), (x) => bar(x.p === "deep" ? DEEP_PENDING : 0), "model extra")}
${row(l("AI 답 전체", "Total AI answers"), (x) => n(x.answers, "개") + wait(x.p), "answers")}
${row(l("비교할 서비스", "Services compared"), (x) => n(x.rivals, "곳") || no)}
</tbody></table>`;
  const compact = `<div class="price-compact">${cols.map((x) => {
    const kinds = groups(l).map(([tier, name]) => ({ name, list: MODELS.filter((m) => m.tier === tier && asked(m, x.p)) })).filter((g) => g.list.length);
    const item = (name: string, value: string, c = "") => `<div><dt>${name}</dt><dd${c}>${value}</dd></div>`;
    return `<article class="plan-row${x.p === "deep" ? " upcoming" : ""}"><div class="plan-name"><h3>${x.name}</h3><strong>${x.price}</strong></div>
<dl>${item(l("점검", "Checks"), n(x.checks, "가지"))}${item(l("질문", "Questions"), n(x.questions, "개"))}${item(l("AI 답 전체", "AI answers"), n(x.answers, "개"), x.p === "basic" || x.p === "standard" ? ' class="mint"' : "")}${item(l("비교 서비스", "Services compared"), n(x.rivals, "곳") || no)}</dl>${x.p === "free" && !FREE_CHECK.open ? `<p class="plan-wait">${l("AI에게 묻는 기능은 준비 중이에요. 지금은 페이지와 보안만 점검해요.", "AI answers are coming later. For now, we check your page and its security.")}</p>` : ""}
${kinds.length ? `<ul class="plan-models">${kinds.map((g, i) => `<li class="cap">${g.name}${i ? "" : ` · ${l("받는 답의 수", "answers")}`}</li>${g.list.map((m) => `<li><span>${m.full}</span><b>${n(asked(m, x.p), "개")}</b></li>`).join("")}`).join("")}${x.p === "deep" ? `<li><span>${l("이용 조건 확인 중인 AI 한 곳", "One more AI, terms being checked")}</span><b>${n(DEEP_PENDING, "개")}</b></li>` : ""}</ul>` : ""}</article>`;
  }).join("")}</div>`;
  return table + compact;
};

/** 리포트에 드는 것 목록의 한 줄 */
export const indexedLine = (l: L) => (SEARCH_CHECK.open ? l("Google·Bing 등록 페이지 수(연결했을 때만)", "Pages indexed in Google and Bing (if you connect them)") : l("Google·Bing 등록 페이지 수(준비 중)", "Pages indexed in Google and Bing (coming later)"));
/** 요금 페이지의 전체 비교표: 가격, 모델, 기능, 다시 확인까지. 아직 만들지 않은 기능은 「준비 중」으로 적는다(개편안 할 일 60) */
export const compareTable = (l: L, u: Url, P: Prices) => {
  const yes = `<svg class="ico" aria-hidden="true"><use href="#i-check"/></svg><span class="sr">${l("있음", "Included")}</span>`;
  const no = `<span class="sr">${l("없음", "Not included")}</span><span class="dash" aria-hidden="true">–</span>`;
  const soon = `<span class="soon">${l("준비 중", "Coming later")}</span>`;
  const n = (x: number, ko: string) => l(`${x}${ko}`, `${x}`);
  type Cells = [string, string, string, string];
  const paid = (x: string, free = no): Cells => [free, x, x, x];
  const wait = (x: string) => `${x}${notYet(l)}`, later = FREE_CHECK.open ? yes : soon;
  const row = (name: string, c: Cells, sub = "") => `<tr role="row"><th scope="row" role="rowheader">${name}${sub ? `<small>${sub}</small>` : ""}</th>${c.map((x, i) => `<td role="cell"${i === 3 ? ' class="later"' : ""}>${x}</td>`).join("")}</tr>`;
  const group = (name: string, rows: string[]) => `<tbody role="rowgroup"><tr role="row" class="cap"><th colspan="5" scope="rowgroup" role="rowheader">${name}</th></tr>${rows.join("")}</tbody>`;
  const models = (tier: Model["tier"]) => MODELS.filter((m) => m.tier === tier).map((m) => row(m.full, (["free", "basic", "standard", "deep"] as const).map((p) => (asked(m, p) ? n(asked(m, p), "개") : no)) as Cells));
  const security = `${n(PAID_SECURITY, "가지")}<small>${l("3가지는 사이트 소유자 동의 뒤", "3 need the site owner's consent")}</small>`;
  const scrape = `${n(PAID_SCRAPE, "가지")}<small>${l(`${PAID_SCRAPE - SCRAPE_CHECKS}가지는 사이트 소유자 동의 뒤`, `${PAID_SCRAPE - SCRAPE_CHECKS} need the site owner's consent`)}</small>`;
  const again = l("30일 동안<br>하루 5번", "5 a day<br>for 30 days");
  return `<section class="compare" id="compare" aria-labelledby="compare-title"><h2 id="compare-title">${l("기능까지 모두 비교해요", "Compare every feature")}</h2>
<table role="table"><caption class="sr">${l("무료 점검, 기본, 표준, 정밀의 가격, AI 모델, 기능, 다시 확인 비교", "Price, AI models, features and re-checks for the free check, Basic, Standard and Deep")}</caption>
<thead role="rowgroup"><tr role="row"><td class="corner"></td><th scope="col" role="columnheader">${l("무료 점검", "Free check")}<b>${l("0원", "$0")}</b></th><th scope="col" role="columnheader">${l("기본", "Basic")}<b>${P.basic}</b></th><th scope="col" role="columnheader" class="pick">${l("표준", "Standard")}<b>${P.standard}</b></th><th scope="col" role="columnheader" class="later">${l("정밀", "Deep")}<b>${P.deep}</b><small>${l("준비 중", "Coming later")}</small></th></tr></thead>
${group(l("AI에게 묻기", "Asking AI"), [
    row(l("질문", "Questions"), [wait(n(FREE_CHECK.questions, "개")), n(PLANS.basic.questions, "개"), n(PLANS.standard.questions, "개"), n(PLANS.deep.questions, "개")]),
    row(l("질문 미리 보고 고치기", "Preview and edit the questions"), paid(yes, later)),
    row(l("비교할 서비스", "Services compared"), [no, n(PLANS.basic.rivals, "곳"), n(PLANS.standard.rivals, "곳"), n(PLANS.deep.rivals, "곳")]),
  ])}
${groups(l).slice(0, 2).map(([tier, name]) => group(`${name} · ${l("받는 답의 수", "number of answers")}`, models(tier))).join("")}
${group(l("상위 모델 · 받는 답의 수", "High-end models · number of answers"), [
    ...models("top"),
    row(l("이용 조건 확인 중인 AI 한 곳", "One more AI, terms being checked"), [no, no, no, n(DEEP_PENDING, "개")]),
    row(`<strong>${l("AI 답 전체", "Total AI answers")}</strong>`, [wait(n(FREE_CHECK.answers, "개")), `<strong>${n(PLANS.basic.answers, "개")}</strong>`, `<strong>${n(PLANS.standard.answers, "개")}</strong>`, `<strong>${n(PLANS.deep.answers, "개")}</strong>`]),
  ])}
${group(l("리포트에서 보는 것", "What the report shows"), [
    row(l("질문마다 추천된 횟수", "Times recommended, by question"), paid(yes, wait(l("나왔는지만", "Yes or no")))),
    row(l("추천 비율과 오차", "Recommendation rate and margin of error"), paid(yes)),
    row(l("나 대신 추천된 서비스", "Who was recommended instead"), paid(yes, wait(l("이름만", "Names")))),
    row(l("AI가 근거로 든 페이지", "Pages AI cited"), paid(yes, later)),
    row(l("내 서비스 이름으로 물으면 AI가 맞게 답하는지", "Is AI right when asked about you by name?"), paid(yes, later)),
    row(l("AI가 답한 원문 전체", "Every AI answer in full"), paid(yes, later)),
    row(l("웹 리포트와 PDF", "Web report and PDF"), paid(yes)),
  ])}
${group(l("내 사이트 점검", "Checks on your site"), [
    row(l("AI가 읽을 수 있는지 보는 페이지 점검", "Page checks: can AI read it?"), [n(PAGE_CHECKS, "가지"), n(PAGE_CHECKS, "가지"), n(PAGE_CHECKS, "가지"), n(PAGE_CHECKS, "가지")]),
    row(l("보안 점검", "Security checks"), [n(SECURITY_CHECKS, "가지"), security, security, security]),
    row(l("수집 로봇 점검", "Scraper checks"), [n(SCRAPE_CHECKS, "가지"), scrape, scrape, scrape], l("경쟁사의 수집 로봇이 가져갈 수 있는 것", "What a competitor's scraper could take")),
    row(l("Google·Bing에 등록된 페이지 수", "Pages indexed by Google and Bing"), paid(SEARCH_CHECK.open ? yes : soon), l("관리 도구를 연결했을 때만", "Only if you connect your site's Google and Bing tools")),
  ])}
${group(l("고치고 다시 확인하기", "Fixing and checking again"), [
    row(l("고칠 것과 내 AI에게 줄 문장", "What to fix, with messages for your coding AI"), [l("페이지·보안·수집 로봇", "Page, security and scrapers only"), l("전체", "All of it, including AI answers"), l("전체", "All of it, including AI answers"), l("전체", "All of it, including AI answers")]),
    row(l("페이지·보안 다시 확인", "Page and security re-checks"), [l("언제든 무료", "Free any time"), again, again, again]),
  ])}
${group(l("이용 방법", "How it works"), [
    orderOpen(l) ? row(l("신청", "How to order"), [l("주소만 입력", "Enter your address"), l("화면에서 바로", "Online"), l("화면에서 바로", "Online"), soon]) : row(l("신청", "How to order"), [l("주소만 입력", "Enter your address"), l("메일", "Email"), l("메일", "Email"), soon], l("카드 결제는 준비 중이에요", "Card payment is coming")),
    row(l("결과가 나오는 시간", "Time to results"), [`${l("10초", "10 seconds")}<small>${l("AI 답은 약 1분", "AI: about 1 min")}</small>`, l("24시간 안", "Within 24 hours"), l("24시간 안", "Within 24 hours"), l("24시간 안", "Within 24 hours")]),
    row(l("결과 보관", "How long we keep results"), [`${l("저장 안 함", "Not stored")}<small>${l("AI 답만 30일", "AI: 30 days")}</small>`, l("1년", "1 year"), l("1년", "1 year"), l("1년", "1 year")]),
    row(l("자동 결제", "Automatic charges"), [l("없음", "None"), l("없음", "None"), l("없음", "None"), l("없음", "None")]),
    row(l("전액 환불", "Full refund"), [no, l("조사 시작 전", "Before it starts"), l("조사 시작 전", "Before it starts"), l("조사 시작 전", "Before it starts")]),
  ])}</table>
<div class="compare-go"><a class="btn" href="${u("/makers/check")}">${l("무료 점검하기", "Check for free")}${'<svg class="ico" aria-hidden="true"><use href="#i-right"/></svg>'}</a><a class="btn primary" href="${orderOpen(l) ? orderHref(l, u) : "#apply"}">${l("조사 신청하기", "Order a report")}${'<svg class="ico" aria-hidden="true"><use href="#i-right"/></svg>'}</a></div></section>`;
};

export const beforePaying = (l: L, u: Url) => `<div class="disclosures">
<article class="disclosure"> <svg class="ico" aria-hidden="true"><use href="#i-chart"/></svg> <div>
<h3>${l("추천이 0번이어도 정상 결과예요", "Zero recommendations is still a normal result")}</h3> <p>${l("추천이나 순위를 약속하지 않아요. 한 번도 나오지 않으면 확인한 원인과 먼저 고칠 일을 알려 드려요.", "We don't promise recommendations or ranking. If you never come up, we tell you the causes we found and what to fix first.")}</p> <p>${l("최근에 나온 서비스는 AI가 아직 학습하지 못했을 수 있어요.", "AI may not have learned about recent products yet.")}</p></div></article>
<article class="disclosure"> <svg class="ico" aria-hidden="true"><use href="#i-chat"/></svg> <div>
<h3>${l("앱에서 보는 답과 다를 수 있어요", "Answers can differ from the apps")}</h3> <p>${l("AI 회사의 공식 API로 물은 답이라 앱에서 보는 답과 다를 수 있어요. API는 프로그램끼리 질문과 답을 주고받는 연결 방법이에요.", "We ask through the AI companies' official APIs, so answers can differ from what you see in their apps. An API is how programs exchange questions and answers.")}</p> <p>${l("Gemini에는 웹 검색 없이 물어요.", "Gemini is asked without web search.")}</p></div></article>
<article class="disclosure"> <svg class="ico" aria-hidden="true"><use href="#i-info"/></svg> <div>
<h3>${l("작은 차이는 조심해서 봐요", "Be careful with small gaps")}</h3> <p>${l("AI는 같은 질문에도 다르게 답해요. 추천 비율의 차이가 기본은 약 20%p, 표준은 약 15%p 안쪽이면 우연일 수 있어요. 리포트에는 추천 비율의 오차를 함께 적어요. %p는 두 비율 사이의 차이를 나타내는 단위예요.", "AI answers the same question differently each time. Gaps in recommendation rate under about 20 points in Basic, or 15 in Standard, can be chance. The report gives the margin of error with your recommendation rate. A point is the difference between two percentages.")}</p> <p>${l("AI 답은 틀릴 수 있어 확인이 필요해요. 받은 답을 원문으로 직접 볼 수 있어요.", "AI answers can be wrong and need checking. You can read every answer in full.")}</p></div></article>
<article class="disclosure"> <svg class="ico" aria-hidden="true"><use href="#i-list"/></svg> <div>
<h3>${l("소프트웨어 목록의 순서와 배지는 그대로예요", "Tool listings and badges stay the same")}</h3> <p>${l("리포트를 구매해도 MakerIndex 소프트웨어 목록에 나오는 순서와 배지는 바뀌지 않아요.", "Buying a report does not change the order of tools on MakerIndex or any badge.")}</p> <a class="text-link" href="${u("/ranking")}">${l("순위 정하는 법", "How ranking works")}<svg class="ico" aria-hidden="true"><use href="#i-right"/></svg> </a></div></article>
<article class="disclosure wide"> <svg class="ico" aria-hidden="true"><use href="#i-close"/></svg> <div>
<h3>${l("이런 일은 하지 않아요", "What we don't do")}</h3> <ul class="nots">
<li><b>${l("AI 답을 매일 지켜보지는 않아요.", "We don't monitor AI answers daily.")}</b> ${l("한 번 조사해요. 결과를 받은 뒤 30일 동안은 페이지와 보안을 무료로 다시 확인할 수 있어요.", "We measure once. For 30 days after you get the results, you can re-check your page and its security for free.")}</li>
<li><b>${l("AI 앱 화면을 긁어 오지 않아요.", "We don't scrape AI apps.")}</b> ${l("AI 회사의 공식 API로만 물어요.", "We ask only through the AI companies' official APIs.")}</li>
<li><b>${l("Google 검색의 AI 개요는 확인하지 않아요.", "We don't check Google's AI Overviews.")}</b> ${l("검색 결과 화면을 자동으로 가져오지 않아서예요.", "We don't collect search result pages automatically.")}</li>
<li><b>${l("다른 AI에는 묻지 않아요.", "We don't ask other AI apps.")}</b> ${l("기본과 표준은 ChatGPT, Claude, Gemini에만 물어요.", "Basic and Standard ask only ChatGPT, Claude and Gemini.")}</li>
<li><b>${l("사이트를 대신 고치지 않아요.", "We don't edit your site.")}</b> ${l("무엇을 왜 고칠지, 어떻게 고칠지 알려 드려요.", "We tell you what to fix, why, and how.")}</li>
</ul> <a class="text-link" href="${u("/security")}">${l("정보를 다루는 방법", "How we handle your data")}<svg class="ico" aria-hidden="true"><use href="#i-right"/></svg> </a></div></article></div>`;
