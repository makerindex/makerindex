// 결제한 뒤의 화면: 질문 확인과 시작 → 조사 중 → 리포트 도착, 그리고 환불 완료와 결제 확인 중(시안 design/mockup-order, 12/17 대표 확정).
// 신청 화면, 질문을 쓰는 동안, 질문 고치기 화면은 order.ts.
import { type Order, COUPON_PCT, DONE_HOURS, DRAFTS, canUpgrade, couponUntil, doneBy, hostKey, namedQuestion, startBy, upgradeDue } from "../../db/orders";
import { dnsName, metaTag, tokenLine, wellKnownUrl } from "../../db/verify";
import type { Lang } from "../../i18n";
import { FREE_CHECK, PLANS } from "../../lib/plans";
import { hasBatchim } from "../tool-answer";
import { MAIL, esc, ico, pick, urlFor } from "./layout";
import { ORDER_PATH, PAY_JS_URL, START_PATH, type Page, alertBox, day, keepLink, modelCount, money, orderNo, paidText, planName, sheet, shell, steps, time, top } from "./order";
import { PAGE_CHECKS } from "./free-say";
import { type Go, codeBox, goGrid, mailto, note, sym, tag } from "./parts";

/** mail: 메일을 보낼 수 있나 · search: Google·Bing 연결이 켜져 있나 · owner: 방금 소유자 확인을 눌러 본 결과 · problem: 질문이 덜 채워져 시작하지 못함
 *  said: 방금 한 일(저장함, 표준으로 올림, 초안 횟수가 없음) · prevDay: 전후 비교에 쓴 지난 조사의 날 */
export type OrderView = Page & { path: string; order: Order; mail: boolean; search: boolean; owner?: "fail" | "agree"; problem?: boolean; said?: "about" | "who" | "upgraded" | "drafts" | "saved" | "consent" | "noconsent" | "updown"; prevDay?: string | null };

const facts = (lang: Lang, o: Order) => {
  const l = pick(lang), name = planName(lang, o.plan);
  const rows: [string, string][] = [
    [l("주문 번호", "Order number"), `<span class="order-no">${orderNo(o)}</span>`],
    [l("상품", "Report"), l(`${name} 조사 · 질문 ${PLANS[o.plan].questions}개`, `${name} · ${PLANS[o.plan].questions} questions`)],
    [l("결제 금액", "Paid"), `${paidText(o)}${o.up_at ? l(" (표준으로 올린 차액 포함)", " (including the upgrade)") : ""}${o.receipt_url ? ` · <a class="inline-link" href="${esc(o.receipt_url)}" target="_blank" rel="noopener">${l("영수증", "Receipt")}</a>` : ""}`],
    [l("결제한 날", "Paid on"), day(lang, o.paid_at!)],
  ];
  if (o.started_at) rows.push([l("시작한 때", "Started"), time(lang, o.started_at)]);
  if (o.done_at) rows.push([l("결과를 드린 때", "Delivered"), time(lang, o.done_at)]);
  return `<dl class="panel sumlist order-facts">${rows.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join("")}</dl>`;
};
const factSection = (lang: Lang, o: Order) => `<section aria-labelledby="facts-title"><h2 class="h2s" id="facts-title">${pick(lang)("주문 내용", "Order details")}</h2>${facts(lang, o)}</section>`;
const helpGrid = (lang: Lang, o: Order, first: Go[] = []) => {
  const l = pick(lang), u = urlFor(lang);
  return goGrid(l("도움이 필요하면", "Need help?"), [
    ...first,
    { href: u("/refund"), icon: "refund", t: l("환불 안내", "Refund policy"), s: l("언제 얼마를 돌려받는지 봐요", "When you get money back, and how much") },
    { href: mailto(l(`주문 문의 ${orderNo(o)}`, `Order ${orderNo(o)}`), ""), icon: "mail", t: l("메일로 물어보기", "Ask by email"), s: MAIL, end: "mail" },
  ]);
};

/** 내 사이트일 때만 하는 세 가지 점검: 소유자 확인과 동의를 함께 받는다(시작하기 전에만) */
function ownerBlock(o: OrderView): string {
  const { lang, order } = o, l = pick(lang), here = urlFor(lang)(`${ORDER_PATH}/${order.token}`), host = new URL(order.site).hostname.toLowerCase(), code = order.owner_token!;
  const what: [string, string, string][] = [
    ["lock", l("숨겨야 할 파일이 열리는지", "Files that should be hidden"), l("비밀값이 든 설정 파일이나 백업 파일이 밖에서 열리는지 봐요.", "Whether settings files with secrets, or backups, open from outside.")],
    ["search", l("공개된 코드에 비밀 키가 있는지", "Secret keys in public code"), l("화면에 나가는 코드에 결제나 AI 서비스의 비밀 키가 들어 있는지 봐요. 찾은 값은 저장하지 않아요.", "Whether code sent to browsers contains secret keys for payments or AI services. We never store the keys themselves.")],
    ["shield", l("관리자 페이지가 열려 있는지", "Open admin pages"), l("로그인하지 않아도 들어갈 수 있는 관리자 페이지가 있는지 봐요.", "Whether any admin page opens without signing in.")],
  ];
  const way = (t: string, p: string, title: string, text: string) => `<details><summary>${t}</summary><div><p class="mini">${p}</p>${codeBox(l, title, text)}</div></details>`;
  const done = order.owner_agreed_at ? day(lang, order.owner_agreed_at) : "";
  // 로그인한 뒤 이 주문 페이지로 돌아온다(auth.safeNext는 #를 받지 않음)
  const login = `${lang === "ko" ? "/ko" : ""}/login?next=${encodeURIComponent(here)}`;
  const body = done
    ? `<div style="margin-top:18px">${note(l(`${done}에 소유자 확인과 점검 동의를 마쳤어요. 리포트를 받을 때까지 확인 문자를 지우지 마세요.`, `You confirmed ownership and gave permission on ${done}. Leave the code in place until you have the report.`), "", "check")}
<p class="mini" style="margin-top:12px">${l(`이 확인으로 MakerIndex 카드도 「소유자 확인됨」으로 만들 수 있어요. 아직 올리지 않았다면 올리면서 할 수 있어요. 주문할 때 쓴 메일과 같은 메일의 GitHub 계정으로 로그인해 주세요. <a href="${here}/card">카드 소유자 확인하기</a>`, `You can use this to mark your MakerIndex listing as “Owner verified” too. If you haven't listed it yet, you can do it as you list it. Sign in with a GitHub account that uses the same email as this order. <a href="${here}/card">Verify my listing</a>`)}</p></div>`
    : `<h4 class="sub-h">${l("세 방법 중 하나로 소유자를 확인해요", "Confirm ownership in one of three ways")}</h4><div class="owner-ways">
${way(l("첫 화면의 코드에 한 줄 넣기", "Add a line to your home page"), l("첫 화면의 &lt;head&gt; 안에 이 줄을 넣어 주세요.", "Put this line inside the &lt;head&gt; of your home page."), l("메타 태그", "Meta tag"), metaTag(code))}
${way(l("파일 하나 올리기", "Upload a file"), l(`이 한 줄이 든 파일을 ${esc(wellKnownUrl(host))} 주소에서 열리게 올려 주세요.`, `Upload a file containing this line so that it opens at ${esc(wellKnownUrl(host))}`), "makerindex.txt", tokenLine(code))}
${way(l("DNS에 기록 더하기", "Add a DNS record"), l(`도메인 설정에서 이름은 ${esc(dnsName(host))}, 종류는 TXT로 해서 이 값을 넣어 주세요.`, `In your domain settings, add a TXT record named ${esc(dnsName(host))} with this value.`), "TXT", tokenLine(code))}</div>
<p class="mini" style="margin-top:14px">${l(`MakerIndex 카드의 소유자 확인을 이미 했다면 새 줄을 넣지 않아도 돼요. GitHub로 로그인한 상태에서 아래 버튼을 누르면, 그때 사이트에 넣은 줄로도 확인해요. <a href="${login}">로그인하기</a>`, `Already verified your MakerIndex listing? You don't need to add anything new. Sign in with GitHub and press the button below, and we'll also look for the line you added then. <a href="${login}">Sign in</a>`)}</p>
<form class="owner-form" method="post" action="${here}/owner#owner-title"><label class="agree"><input type="checkbox" name="agree" value="1" required><span>${l(`저는 ${esc(host)}의 소유자이거나 점검을 맡길 권한이 있어요. MakerIndex가 위 세 가지를 확인하는 데 동의해요.`, `I own ${esc(host)} or have permission to have it checked, and I agree to MakerIndex running these three checks.`)}</span></label>
${o.owner ? `<p class="form-error" role="alert">${ico("alert")}<span>${o.owner === "fail" ? l("확인 문자를 찾지 못했어요. 넣은 뒤 몇 분 지나서 다시 눌러 주세요. 카드 소유자 확인 때 넣은 줄로 하려면 그 카드를 확인한 GitHub 계정으로 로그인해 주세요.", "We couldn't find the code. Wait a few minutes after adding it, then try again. To use the line from your listing's verification, sign in with the GitHub account that verified it.") : l("동의 칸을 눌러 주세요.", "Please tick the box first.")}</span></p>` : ""}
<button class="btn" type="submit" data-busy="${l("확인하는 중…", "Checking…")}">${l("소유자 확인하기", "Confirm ownership")}</button></form>`;
  return `<li id="owner-title">${sym("shield", "small")}<div><h3>${l("내 사이트 더 깊이 점검하기", "Run deeper checks on your own site")}</h3><p>${l("숨겨야 할 파일이 열려 있는지 같은 점검은 남의 사이트에 함부로 하면 안 돼서, 내 사이트라는 확인을 받은 뒤에만 해요.", "Checks like whether private files are exposed shouldn't be run on someone else's site, so we only run them after you confirm the site is yours.")}</p><ul class="what-list tight-list">${what.map(([i, h, p]) => `<li>${ico(i)}<div><h4>${h}</h4><p>${p}</p></div></li>`).join("")}</ul>${body}</div></li>`;
}
/** Google·Bing 검색 자료 연결(시작 전에도, 조사 중에도) */
const searchItem = (o: OrderView) => {
  const { lang, order } = o, l = pick(lang), here = urlFor(lang)(`${ORDER_PATH}/${order.token}`);
  return `<li>${sym("search", "small")}<div><h3>${l("검색 자료 연결하기", "Connect your search data")}</h3><p>${l("Google·Bing의 기록을 보기만 하는 권한으로 한 번 읽으면, 검색에 왜 안 나오는지까지 리포트에 넣을 수 있어요.", "Give one-time, read-only access to your Google and Bing data, and the report can also explain why pages don't show up in search.")}</p><form method="post" action="${here}/search"><button class="btn small" type="submit">${order.search_token ? l("연결 화면 열기", "Open") : l("연결하기", "Connect")}${ico("right")}</button></form></div></li>`;
};

// ── 이해한 내용 고치기, 고객 알려 주기: 창(dialog)으로 열고, 자바스크립트가 없으면 같은 양식의 페이지 ──
function aboutForm(o: OrderView): string {
  const { lang, order } = o, l = pick(lang), here = urlFor(lang)(`${ORDER_PATH}/${order.token}`), r = PLANS[order.plan].rivals;
  const f = (id: string, name: string, label: string, value: string, why = "", opt = false, ph = "", max = 200) => `<div class="field"><label for="${id}">${label}${opt ? ` <span class="opt">${l("(선택)", "(optional)")}</span>` : ""}</label><input id="${id}" name="${name}" type="text" maxlength="${max}" autocomplete="off" value="${esc(value)}"${ph ? ` placeholder="${esc(ph)}"` : ""}${why ? ` aria-describedby="${id}-why"` : ""}>${why ? `<small id="${id}-why">${why}</small>` : ""}</div>`;
  return `<form method="post" action="${here}/about"><div class="sh-fields">
${f("u-name", "name", l("서비스 이름", "Name"), order.name, "", false, "", 60)}
${f("u-about", "about", l("하는 일", "What it does"), order.about, "", false, l("예: 동호회 회비 관리 웹서비스", "e.g. Web app for club membership dues"), 80)}
${f("u-who", "who", l("고객", "Customers"), order.who, l("이 사람이 AI에게 물을 만한 질문으로 조사해요.", "We'll use questions this person might ask an AI."), false, l("예: 동호회 회비를 걷는 총무", "e.g. club treasurers who collect dues"), 120)}
${f("u-aliases", "aliases", l("다르게 부르는 이름", "Other names"), order.aliases.join(", "), l("AI가 줄임말이나 영어 이름으로 불러도 빠짐없이 세려고 여쭤요. 쉼표로 나눠 적어 주세요.", "So we count every mention, even when AI uses a short name or a name in another language. Separate them with commas."), true, "", 320)}
${f("u-rivals", "rivals", l("비교할 서비스", "Compared with"), order.rivals.join(", "), l(`적어 주시면 그 서비스와 나란히 비교해 드려요(${r}곳까지). 비워 두어도 AI가 대신 추천한 서비스는 리포트에 따로 보여 드려요.`, `We'll compare you side by side with these (up to ${r}). Even if you leave it blank, the report shows which services AI recommended instead.`), true, l("쉼표로 나눠 적어 주세요", "Separate with commas"), 400)}
</div><div class="sh-acts"><button type="submit" class="btn primary big full">${l("저장", "Save")}</button><a class="btn big full quiet" href="${here}" data-close>${l("닫기", "Close")}</a></div></form>`;
}
function whoForm(o: OrderView): string {
  const { lang, order } = o, l = pick(lang), here = urlFor(lang)(`${ORDER_PATH}/${order.token}`), left = DRAFTS - order.drafts;
  const f = (id: string, name: string, label: string, value: string, why: string, ph: string, opt = false) => `<div class="field"><label for="${id}">${label}${opt ? ` <span class="opt">${l("(선택)", "(optional)")}</span>` : ""}</label><input id="${id}" name="${name}" type="text" maxlength="320" autocomplete="off" value="${esc(value)}" placeholder="${esc(ph)}" aria-describedby="${id}-why"><small id="${id}-why">${why}</small></div>`;
  return `<form method="post" action="${here}/who"><div class="sh-fields">
${f("w-who", "who", l("누가 쓰는 서비스인가요?", "Who uses it?"), order.who, l("이 사람이 AI에게 물을 만한 질문으로 조사해요.", "We'll use questions this person might ask an AI."), l("예: 동호회 회비를 걷는 총무", "e.g. club treasurers who collect dues"))}
${f("w-needs", "needs", l("어떤 상황에서 추천받고 싶나요?", "When should AI recommend you?"), order.needs.join(", "), l("이 상황에서 내 서비스가 추천되는지 살펴봐요. 쉼표로 나눠 적어 주세요.", "We'll check whether AI recommends you in these situations. Separate them with commas."), l("예: 회비 관리, 미납 알림", "e.g. tracking dues, payment reminders"), true)}
</div>${left > 0 ? "" : `<p class="mini">${l(`질문은 ${DRAFTS}번까지 새로 만들 수 있어서, 이번에는 저장만 해요. 질문은 「질문 고치기」에서 직접 바꿔 주세요.`, `You can rewrite the questions up to ${DRAFTS} times, so this only saves your answers. Change the questions yourself under “Edit questions”.`)}</p>`}<div class="sh-acts"><button type="submit" class="btn primary big full" data-busy="${l("질문을 다시 쓰는 중… 30초쯤 걸려요", "Rewriting the questions… about 30 seconds")}">${left > 0 ? l("이 고객에 맞춰 질문 다시 쓰기", "Rewrite the questions for them") : l("저장", "Save")}</button><a class="btn big full quiet" href="${here}" data-close>${l("닫기", "Close")}</a></div></form>`;
}
const formPage = (o: OrderView, h: string, sub: string, form: string) => {
  const l = pick(o.lang);
  return shell({ ...o, title: h, main: `<div class="wrap">${steps(o.lang, 2)}</div>\n${top({ h1: h, lead: sub })}\n<div class="wrap"><div class="one"><section class="panel pad">${form}</section></div></div>`, description: l("AI 추천 조사 주문 페이지예요.", "Your AI recommendation report order.") });
};
export const aboutPage = (o: OrderView) => formPage(o, pick(o.lang)("이해한 내용 고치기", "Edit what MakerIndex AI understood"), pick(o.lang)("틀린 곳만 고치면 돼요.", "Only fix what's wrong."), aboutForm(o));
export const whoPage = (o: OrderView) => formPage(o, pick(o.lang)("고객이 누구인지 알려 주기", "Tell us about your customers"), pick(o.lang)("MakerIndex AI가 사이트를 읽고 채운 내용이에요. 다르거나 더 알려 주실 게 있으면 적어 주세요.", "This is what MakerIndex AI filled in from your site. Change it or add to it if you can."), whoForm(o));

/** 서비스를 처음 연 때(선택). 조사 시작 양식에 함께 보낸다(form="start-form").
 *  같은 창에서 이 사이트를 무료 점검하며 고른 달이 있으면 PAY_JS가 미리 골라 둔다. 주문에는 「조사 시작」을 누를 때만 저장된다 */
function launchField(lang: Lang, site: string, now = new Date()): string {
  const l = pick(lang), year = now.getUTCFullYear(), years = Array.from({ length: year - 2018 + 1 }, (_, i) => String(year - i));
  const MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `<div class="askmore launch" role="group" data-site="${esc(hostKey(site))}" aria-labelledby="ln-h" aria-describedby="ln-why"><span class="am-t" id="ln-h">${l("서비스를 처음 연 때", "When did you launch?")} <span class="opt">${l("(선택)", "(optional)")}</span></span>
<div class="ym"><select name="launch_y" form="start-form" aria-label="${l("연도", "Year")}"><option value="">${l("연도", "Year")}</option>${years.map((y) => `<option value="${y}">${l(`${y}년`, y)}</option>`).join("")}<option value="old">${l("2017년 이전", "Before 2018")}</option></select><select name="launch_m" form="start-form" aria-label="${l("달", "Month")}"><option value="">${l("달", "Month")}</option>${MN.map((m, i) => `<option value="${i + 1}">${l(`${i + 1}월`, m)}</option>`).join("")}</select></div>
<span class="pre" data-from-check hidden>${ico("check")}${l("무료 점검에서 고른 달을 채워 두었어요.", "Filled in from your free check.")}</span><small id="ln-why">${l("알려 주시면 AI마다 내 서비스를 학습할 시간이 있었는지 리포트에 적어 드려요. 몰라도 괜찮아요.", "Tell us and your report will show which AI models had time to learn about your product. It's fine to skip this.")}</small></div>`;
}

// ── 결제한 뒤, 시작하기 전: 이해한 내용과 질문을 보고 시작 ──
export function reviewPage(o: OrderView) {
  const { lang, order } = o, l = pick(lang), u = urlFor(lang), here = u(`${ORDER_PATH}/${order.token}`), plan = PLANS[order.plan], n = plan.questions, m = modelCount(order.plan), until = day(lang, startBy(order));
  const blank = order.questions.filter((q) => !q).length;
  const refundMail = mailto(l(`환불 요청 ${orderNo(order)}`, `Refund request ${orderNo(order)}`), l("조사를 시작하기 전이에요. 전액 환불해 주세요.", "I haven't started the analysis. Please refund the full amount."));
  const said = {
    about: l("고친 내용을 저장했어요.", "Saved your changes."),
    who: l("고객 정보를 반영해 질문을 다시 썼어요.", "We rewrote the questions for your customers."),
    saved: l("질문을 저장했어요.", "Saved your questions."),
    upgraded: l(`표준으로 올렸어요. 질문을 ${n}개로 늘렸어요.`, `Upgraded to Standard. You now have ${n} questions.`),
    drafts: l(`질문은 ${DRAFTS}번까지 새로 만들 수 있어서, 고객 정보만 저장했어요.`, `You can rewrite the questions up to ${DRAFTS} times, so we only saved your customer details.`),
    updown: l("결제 회사에 연결하지 못했어요. 잠시 뒤에 다시 해 주세요.", "We couldn't reach the payment provider. Please try again in a moment."),
  } as Record<string, string>;
  const notes = [
    o.problem ? alertBox(`${l("질문을 모두 채운 뒤에 시작할 수 있어요.", "Fill in every question before you start.")} <a class="inline-link" href="${here}/questions">${l("질문 고치기", "Edit questions")}</a>`) : "",
    o.said && said[o.said] ? alertBox(said[o.said]!, o.said !== "drafts" && o.said !== "updown") : "",
  ].filter(Boolean).join("\n");
  const none = l("없음", "None");
  const rows: [string, string][] = [
    [l("서비스 이름", "Name"), esc(order.name)],
    [l("하는 일", "What it does"), order.about ? esc(order.about) : `<span class="muted">${l("알아내지 못했어요", "Couldn't tell")}</span>`],
    [l("고객", "Customers"), order.who ? esc(order.who) : `<span class="muted">${l("알아내지 못했어요", "Couldn't tell")}</span>`],
    [l("다르게 부르는 이름", "Other names"), order.aliases.length ? esc(order.aliases.join(", ")) : none],
    [l("비교할 서비스", "Compared with"), order.rivals.length ? esc(order.rivals.join(", ")) : `${none}<small>${l("AI가 대신 추천한 서비스는 리포트에 따로 보여 드려요", "The report still shows which services AI recommended instead")}</small>`],
  ];
  const q = (x: string, i: number) => `<li><span class="n">${i + 1}</span><span>${x ? esc(x) : `<span class="muted">${l("빈칸 · 질문 고치기에서 채워 주세요", "Blank · fill it in under Edit questions")}</span>`}${x && namedQuestion(order, x) ? ` <span class="tag nm">${l("이름 포함", "Uses your name")}</span>` : ""}</span></li>`;
  const shown = order.questions.slice(0, 4).map(q).join(""), rest = order.questions.slice(4);
  const gains: [string, string, string][] = [
    ["search", l("AI가 내 서비스를 추천하는지", "Whether AI recommends you"), l(`질문 ${n}개를 AI 모델 ${m}개에 여러 번 물어, 답 ${plan.answers}개로 확인해요.`, `We ask ${m} AI models ${n} questions, several times over, and check ${plan.answers} answers.`)],
    ["list", l("누가 대신 추천되는지", "Who gets recommended instead"), l("AI가 추천한 다른 서비스와, AI가 근거로 읽은 글을 알려 드려요.", "The other services AI suggests, and the pages AI read to decide.")],
    ["shield", l("내 사이트가 AI에게 잘 읽히는지", "Whether AI can read your site"), l(`페이지 ${PAGE_CHECKS}가지와 보안 11가지를 점검하고(보안 3가지는 사이트 소유자 확인 뒤), Google·Bing 색인 상태를 봐요.`, `${PAGE_CHECKS} page checks and 11 security checks (3 of them after you confirm you own the site), plus your Google and Bing index status.`)],
    ["done", l("무엇부터 고칠지", "What to fix first"), l("고칠 순서와 그대로 복사해 쓸 수 있는 할 일을 드려요. 리포트를 받고 30일 동안은 페이지와 보안을 무료로 다시 확인할 수 있어요.", "Fixes in order, each ready to copy. For 30 days after your report, you can re-check your pages and security for free.")],
  ];
  const up = canUpgrade(order)
    ? `<section class="panel pad up-card" aria-labelledby="up-h"><h2 id="up-h" class="panel-title">${l("표준으로 올리기", "Upgrade to Standard")}</h2><p class="panel-desc">${l(`차액 ${money(lang, upgradeDue(order))}만 내면 질문 ${PLANS.standard.questions}개, AI 모델 ${modelCount("standard")}개, 비교 서비스 ${PLANS.standard.rivals}곳까지로 넓혀요. 지금 질문은 그대로 두고 더 만들어 채워요.`, `Pay only the ${money(lang, upgradeDue(order))} difference for ${PLANS.standard.questions} questions, ${modelCount("standard")} AI models and up to ${PLANS.standard.rivals} competitors. We keep your current questions and add more.`)}</p><form method="post" action="${here}/upgrade"><button class="btn" type="submit" data-busy="${l("결제 화면을 여는 중…", "Opening the payment page…")}">${l(`차액 ${money(lang, upgradeDue(order))} 내고 올리기`, `Pay ${money(lang, upgradeDue(order))} and upgrade`)}${ico("right")}</button></form></section>`
    : "";
  const extra = [o.search ? searchItem(o) : "", order.owner_token ? ownerBlock(o) : ""].filter(Boolean);
  const more = extra.length
    ? `<details class="more"${o.owner ? " open" : ""}><summary>${l("시작하기 전에 해도 좋아요", "Before you start, you can also")} <span class="opt">${l("(선택)", "(optional)")}</span><small>${l("안 해도 조사는 그대로 진행돼요.", "Your analysis runs either way.")}</small></summary><ul class="opts">${extra.join("")}</ul></details>`
    : "";
  const startSheet = sheet(lang, "start-sheet", "st-h", `<h2 id="st-h" class="sh-title">${l("이 질문으로 시작할까요?", "Start with these questions?")}</h2><p class="sh-sub strong">${l("누르는 순간 AI에게 묻기 시작해요. 그때부터는 단순 변심 환불이 어려워서, 질문이 마음에 들 때 눌러 주세요.", "As soon as you press Start, we begin asking AI. After that, we can't refund a change of mind, so start only when you're happy with the questions.")}</p><p class="mini tight">${l(`늦어도 ${DONE_HOURS}시간 안에 리포트 링크를 메일로 보내 드려요.`, `We'll email you the report link within ${DONE_HOURS} hours at the latest.`)}</p><div class="sh-acts"><button type="submit" form="start-form" class="btn primary big full" data-sure>${l("시작하기", "Start")}${ico("right")}</button><button type="button" class="btn big full quiet" data-close>${l("질문 다시 보기", "Back to the questions")}</button></div>`, true);
  const main = `<div class="wrap">${steps(lang, 2)}</div>
${top({ h1: blank ? l("질문을 확인해 주세요", "Check your questions") : l(`질문 ${n}개를 만들었어요`, `Here are your ${n} questions`), lead: blank ? l(`MakerIndex AI가 채우지 못한 빈칸이 ${blank}개 있어요. 「질문 고치기」에서 채워 주세요.`, `MakerIndex AI couldn't fill ${blank} ${blank === 1 ? "question" : "questions"}. Fill ${blank === 1 ? "it" : "them"} in under “Edit questions”.`) : l("내 고객이 AI에게 물을 만한 말로 만들었어요. 그대로 시작해도 충분해요.", "They're written the way your customers would ask an AI. You can start with them as they are.") })}
<div class="wrap"><div class="one">
${notes}
<section class="panel pad" aria-labelledby="und-h"><div class="ph-row"><h2 id="und-h" class="panel-title">${l("MakerIndex AI가 이렇게 이해했어요", "How MakerIndex AI understood your product")}</h2><a class="btn quiet small" href="${here}/about" data-open="und-sheet" aria-haspopup="dialog">${ico("edit")}${l("고치기", "Edit")}</a></div>
<dl class="und">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>
<p class="mini">${l("서비스 이름을 정확히 알아야 AI 답에서 빠짐없이 셀 수 있어서 먼저 보여 드려요. 틀렸으면 고쳐 주세요.", "We need the exact name to count every mention in AI answers, so we're showing it first. Fix anything that's wrong.")}</p>
<a class="askmore" href="${here}/who" data-open="who-sheet" aria-haspopup="dialog"><span class="am-t">${l("＋ 고객이 누구인지 더 알려 주기", "+ Tell us more about your customers")} <span class="opt">${l("(선택)", "(optional)")}</span></span><small>${l("알려 주시면 그 고객의 말투로 질문을 다시 써서 결과가 더 정확해져요. 몰라도 괜찮아요.", "If you tell us, we'll rewrite the questions the way those customers talk, so the results are more accurate. It's fine to skip this.")}</small></a>
${launchField(lang, order.site)}</section>
<section class="panel pad" aria-labelledby="q-h"><h2 id="q-h" class="panel-title">${l("AI에게 물어볼 질문", "Questions we'll ask AI")}</h2>
<ol class="ql">${shown}</ol>${rest.length ? `<details class="qmore"><summary class="btn quiet small">${l(`${rest.length}개 더 보기`, `Show ${rest.length} more`)}</summary><ol class="ql" start="5">${rest.map((x, i) => q(x, i + 4)).join("")}</ol></details>` : ""}</section>
${up}
<h2 class="h2s">${l("이 질문으로 사이트를 여러 방향에서 살펴봐요", "We'll look at your site from several angles")}</h2><p class="sub">${l("리포트에서 이런 걸 알 수 있어요.", "Here's what your report will tell you.")}</p>
<ul class="panel opts gain">${gains.map(([ic, h, d]) => `<li>${sym(ic, "small")}<div><h3>${h}</h3><p>${d}</p></div></li>`).join("")}</ul>
${note(l("Google·Bing에 사이트를 등록했는지는 MakerIndex AI가 사이트의 확인 태그와 DNS로 살펴봐요. 따로 답하지 않아도 돼요.", "MakerIndex AI checks your site's verification tags and DNS to see whether it's registered with Google and Bing, so you don't need to tell us."))}
${more}
<p class="mini tight"><a class="inline-link" href="${refundMail}">${l("질문이 마음에 들지 않으면 전액 환불 요청하기", "Not happy with the questions? Ask for a full refund")}</a><br>${l(`${until}까지 시작하지 않으면 자동으로 전액 환불해 드려요.`, `If you don't start by ${until}, we refund you in full automatically.`)}${o.mail ? ` ${l("이 주문 페이지 주소는 메일로도 보내 드렸어요.", "We've also emailed you the link to this order page.")}` : ""}</p>
${keepLink(o, order)}
<div class="actbar"><form method="post" action="${here}/start" id="start-form" data-confirm="start-sheet"><button type="submit" class="btn primary big full" data-busy="${l("시작하는 중…", "Starting…")}">${l("추천 질문으로 조사 시작", "Start with these questions")}${ico("right")}</button></form><a class="btn full" href="${here}/questions">${ico("edit")}${l("질문 고치기", "Edit questions")}</a><p class="mini">${l("누르기 전에는 질문을 고치거나 전액 환불할 수 있어요.", "Before you start, you can still edit the questions or get a full refund.")}</p></div>
</div></div>
${sheet(lang, "und-sheet", "und-sh", `<h2 id="und-sh" class="sh-title">${l("이해한 내용 고치기", "Edit what MakerIndex AI understood")}</h2><p class="sh-sub">${l("틀린 곳만 고치면 돼요.", "Only fix what's wrong.")}</p>${aboutForm(o)}`)}
${sheet(lang, "who-sheet", "who-h", `<h2 id="who-h" class="sh-title">${l("고객이 누구인지 알려 주기", "Tell us about your customers")}</h2><p class="sh-sub">${l("MakerIndex AI가 사이트를 읽고 채운 내용이에요. 다르거나 더 알려 주실 게 있으면 적어 주세요.", "This is what MakerIndex AI filled in from your site. Change it or add to it if you can.")}</p>${whoForm(o)}`)}
${startSheet}
<script src="${PAY_JS_URL}" defer></script>`;
  return shell({ ...o, title: l("질문 확인", "Review your questions"), main });
}

/** 30일 동안 시작하지 않은 주문. 하루 한 번 자동으로 환불하기 전까지 잠깐 보인다 */
export function expiredPage(o: OrderView) {
  const { lang, order } = o, l = pick(lang), until = day(lang, startBy(order));
  const main = `${top({ h1: l("전액 환불해 드릴게요", "We're refunding you in full"), lead: l(`${until}까지 조사를 시작하지 않아서 결제한 금액을 모두 돌려드려요. 따로 하실 일은 없어요.`, `The analysis wasn't started by ${until}, so your payment is being returned. You don't need to do anything.`) })}
<div class="wrap"><div class="one">${factSection(lang, order)}</div>
${helpGrid(lang, order)}</div>`;
  return shell({ ...o, title: l("환불 진행 중", "Refund in progress"), main });
}

/** 시작한 뒤. 조사는 사람이 돌려서 이 화면은 시작했는지와 끝났는지만 안다: 하는 일의 순서와 늦어도 끝나는 때만 적는다(12/17 대표 「단계만 보이기」, 걸리는 시간은 재기 전까지 24시간만) */
export function runningPage(o: OrderView, now = Date.now()) {
  const { lang, order } = o, l = pick(lang), u = urlFor(lang), end = time(lang, doneBy(order)), late = now > Date.parse(doneBy(order)), plan = PLANS[order.plan], m = modelCount(order.plan);
  const works: [string, string][] = [
    [l("페이지와 보안 점검", "Page and security checks"), l("AI와 검색 엔진이 페이지를 읽을 수 있는지, 밖에서 보이는 보안 문제가 있는지 봐요.", "Whether AI and search engines can read your page, and any security issues visible from outside.")],
    [l("AI에게 묻기", "Asking AI"), l(`질문 ${plan.questions}개를 AI 모델 ${m}개에 여러 번 물어 답 ${plan.answers}개를 받아요.`, `We ask ${m} AI models ${plan.questions} questions, more than once, and collect ${plan.answers} answers.`)],
    [l("결과 정리와 확인", "Putting the report together"), l("고칠 순서를 정하고, 보내기 전에 사람이 한 번 더 봐요.", "We put the fixes in order, and a person checks the report before it goes out.")],
  ];
  const head = late
    ? top({ h1: l("약속한 시간이 지났어요", "We're past the promised time"), lead: l(`${end}까지 리포트를 드리지 못했어요. 죄송해요. 결제한 금액을 전액 환불해 드릴게요.`, `We didn't deliver the report by ${end}. We're sorry. We'll refund you in full.`) })
    : top({ h1: l("MakerIndex AI가 조사를 시작했어요", "MakerIndex AI has started your analysis"), lead: l(`늦어도 <strong>${end}</strong>까지 리포트를 드려요. ${o.mail ? "리포트가 나오면 바로 메일로 알려 드릴게요. 이 페이지는 닫아도 돼요." : "이 페이지를 닫았다가 나중에 다시 열어 주세요."}`, `You'll have your report by <strong>${end}</strong> at the latest. ${o.mail ? "We'll email you as soon as it's ready. You can close this page." : "You can close this page and open it again later."}`) });
  const main = `${head}
<div class="wrap"><div class="one">
${late ? "" : `<section class="panel pad why">${sym("clock", "small")}<div><h2 class="panel-title">${l("정확하게 보려고 여러 번 물어요", "We ask more than once to get it right")}</h2><p>${l(`AI의 답은 물을 때마다 조금씩 달라요. 그래서 질문 ${plan.questions}개를 AI 모델 ${m}개에 여러 번 물어, 우연히 한 번 나온 답이 아니라 자주 나오는 답을 찾아요.`, `AI gives slightly different answers each time. So we ask ${m} AI models ${plan.questions} questions several times, to find the answers that come up often, not one that appeared once by chance.`)}</p></div></section>
<h2 class="h2s">${l("이런 순서로 진행해요", "How it works")}</h2>
<ol class="panel steps-run">${works.map(([h, p], i) => `<li><span class="mark" aria-hidden="true">${i + 1}</span><div><h3>${h}</h3><p>${p}</p></div></li>`).join("")}</ol>
${note(l(`늦어도 ${DONE_HOURS}시간 안에 드려요. ${DONE_HOURS}시간을 넘기면 전액 환불해 드려요.`, `You'll have it within ${DONE_HOURS} hours at the latest. If it takes longer, we refund you in full.`), "", "refund")}`}
${o.search && !late ? `<h2 class="h2s">${l("기다리는 동안 해도 좋아요", "While you wait")} <span class="opt">${l("(선택)", "(optional)")}</span></h2><p class="sub">${l("안 해도 조사는 그대로 진행돼요.", "Your analysis runs either way.")}</p><ul class="panel opts">${searchItem(o)}</ul>` : ""}
${factSection(lang, order)}
${keepLink(o, order)}</div>
${helpGrid(lang, order, [{ href: u("/audit/sample"), icon: "report", t: l("샘플 리포트 보기", "See the sample report"), s: l("결과를 어떻게 읽는지 먼저 봐요", "Learn how to read the result") }])}</div>`;
  return shell({ ...o, title: l("조사 진행 중", "Analysis in progress"), main });
}

/** 리포트가 왔을 때: 리포트 보기, 전후 비교 안내, 연구 사용 동의(다음 조사 20% 할인 쿠폰) */
export function donePage(o: OrderView) {
  const { lang, order } = o, l = pick(lang), u = urlFor(lang), here = u(`${ORDER_PATH}/${order.token}`);
  if (!order.report_url) {
    const main = `${top({ h1: l("리포트를 지웠어요", "The report has been deleted"), lead: l("요청하신 대로 리포트와 AI 답, 적어 주신 조사 내용을 지웠어요. 결제 기록은 법에 따라 5년 동안 보관해요.", "As you asked, we deleted the report, the AI answers and the details you gave us. Korean law requires us to keep the payment record for five years.") })}
<div class="wrap"><div class="one">${factSection(lang, order)}</div>
${helpGrid(lang, order)}</div>`;
    return shell({ ...o, title: l("리포트 삭제됨", "Report deleted"), main });
  }
  const on = !!order.stats_at, until = day(lang, couponUntil(order));
  const again = `${u(START_PATH)}?coupon=${encodeURIComponent(order.id)}&amp;site=${encodeURIComponent(order.site)}`;
  const compare = order.prev_id
    ? l(`이번 리포트에 ${o.prevDay ? `${o.prevDay} ` : "지난 "}조사와 비교한 결과를 함께 넣었어요.`, `This report also compares the results with your ${o.prevDay ? `analysis from ${o.prevDay}` : "last analysis"}.`)
    : l("고친 뒤 1년 안에 다시 조사를 맡기시면, 이번 결과와 비교해 무엇이 바뀌었는지 함께 보여 드려요.", "If you order again within a year after making fixes, your new report will show what changed since this one.");
  const consent = `<section class="panel pad consent-card" id="consent" aria-labelledby="cc-h"><div class="cc-top">${tag(l("혜택", "Bonus"), "good")}<strong id="cc-h">${l(`동의하면 다음 조사 ${COUPON_PCT}% 할인`, `Agree and get ${COUPON_PCT}% off your next analysis`)}</strong></div>
<form method="post" action="${here}/consent" data-autosend><input type="hidden" name="on" value="${on ? "0" : "1"}"><label class="agree"><input type="checkbox"${on ? " checked" : ""} aria-describedby="cc-why" data-toggle><span>${l("누구 것인지 알 수 없는 합계만 연구 글에 써도 좋아요", "You may use anonymous totals from my report in research articles")} <span class="opt">${l("(선택)", "(optional)")}</span><small id="cc-why">${l("사이트 이름·주소는 빼고, 여러 리포트를 합친 숫자만 써요. 다른 개발자들이 AI 검색을 이해하는 데 보탬이 돼요. 동의하지 않아도 이번 리포트는 똑같아요.", "We leave out your site's name and address and only use numbers combined across many reports. It helps other developers understand AI search. If you don't agree, this report stays the same.")}</small></span></label>
<noscript><button class="btn small" type="submit">${on ? l("동의 거두기", "Withdraw") : l("동의하기", "Agree")}</button></noscript></form>
${on ? `<p class="cc-ok" role="status">${ico("check")}<span>${l(`${o.mail ? "할인 쿠폰을 메일로 보내 드렸어요. " : ""}${until}까지 쓸 수 있어요. <a class="inline-link" href="${again}">${COUPON_PCT}% 할인으로 다시 신청하기</a>`, `${o.mail ? "We've emailed you the coupon. " : ""}You can use it until ${until}. <a class="inline-link" href="${again}">Order again with ${COUPON_PCT}% off</a>`)}</span></p>` : ""}</section>`;
  const main = `${top({ h1: l("리포트가 준비됐어요", "Your report is ready"), lead: o.mail ? l("메일로도 링크를 보내 드렸어요.", "We've also emailed you the link.") : l(`${esc(order.name)}의 조사 결과와 먼저 고칠 일을 정리했어요.`, `It shows the results for ${esc(order.name)} and what to fix first.`) })}
<div class="wrap"><div class="one">
${o.said === "consent" ? alertBox(l("동의해 주셔서 고마워요.", "Thank you for agreeing."), true) : o.said === "noconsent" ? alertBox(l("동의를 거뒀어요. 이 리포트의 숫자는 연구 글에 쓰지 않아요.", "Withdrawn. We won't use numbers from this report in research."), true) : ""}
<section class="panel pad"><a class="btn primary big full" href="${here}/report">${ico("report")}${l("리포트 보기", "View the report")}</a>
${note(compare, "", "repeat")}</section>
${consent}
${factSection(lang, order)}
${keepLink(o, order)}</div>
${helpGrid(lang, order)}</div>
<script src="${PAY_JS_URL}" defer></script>`;
  return shell({ ...o, title: l("리포트 준비 완료", "Your report is ready"), main });
}

export function refundedPage(o: OrderView) {
  const { lang, order } = o, l = pick(lang), u = urlFor(lang), sum = paidText(order), on = day(lang, order.refunded_at!);
  const main = `${top({ h1: l("전액 환불했어요", "Refunded in full"), lead: l(`${on}에 ${sum}${hasBatchim(sum) ? "을" : "를"} 환불했어요. 결제한 수단으로 돌아가고, 카드 회사에 따라 며칠 걸릴 수 있어요.`, `We refunded ${sum} to your original payment method on ${on}. It may take a few days to show up.`) })}
<div class="wrap"><div class="one">${factSection(lang, order)}</div>
${helpGrid(lang, order, [{ href: u("/makers/check"), icon: "search", t: l("무료 점검하기", "Try the free check"), s: FREE_CHECK.open ? l("AI 답과 페이지 점검을 무료로 봐요", "AI answers and page checks, free") : l("AI가 내 페이지를 읽을 수 있는지 봐요", "See whether AI can read your page") }])}</div>`;
  return shell({ ...o, title: l("환불 완료", "Refunded"), main });
}

/** 결제 페이지에서 돌아왔는데 확인이 아직일 때. 몇 초마다 다시 본다 */
/** held: 들어온 결제가 주문과 맞지 않아 대표가 확인하는 중. 저절로 다시 보지 않고, 다시 결제하지 않게 알린다 */
export function waitingPage(o: Page & { path: string; order: Order; held?: boolean }) {
  const { lang, order } = o, l = pick(lang), tell = l(`다시 결제하지 마세요. ${MAIL}로 주문 번호를 알려 주시면 확인해서 답해 드릴게요. 주문 번호는 ${orderNo(order)}이에요.`, `Please don't pay again. Write to ${MAIL} with your order number, ${orderNo(order)}, and we'll look into it.`);
  if (o.held) {
    const main = `${top({ h1: l("결제 내용을 확인하고 있어요", "We're checking your payment"), lead: l("들어온 결제가 지금 주문 내용과 달라요. 확인한 뒤 주문할 때 적은 메일로 연락드릴게요.", "The payment we received doesn't match this order. We'll check it and write to the email on your order.") })}
<div class="wrap">${note(tell, "", "clock")}</div>`;
    return shell({ ...o, title: l("결제 확인 중", "Checking your payment"), main });
  }
  const main = `${top({ h1: l("결제를 확인하고 있어요", "Confirming your payment"), lead: l("몇 초면 끝나요. 화면이 저절로 바뀌어요.", "This takes a few seconds. The page updates by itself.") })}
<div class="wrap"><div data-recheck="4000"><div data-late>${note(l(`1분이 지나도 바뀌지 않으면 ${MAIL}로 주문 번호를 알려 주세요. 주문 번호는 ${orderNo(order)}이에요.`, `If nothing changes after a minute, write to ${MAIL} with your order number, ${orderNo(order)}.`), "", "clock")}</div><div data-late hidden>${note(`${l("아직 확인되지 않았어요.", "We haven't been able to confirm it yet.")} ${tell}`, "", "clock")}</div></div></div>
<script src="${PAY_JS_URL}" defer></script>`;
  return shell({ ...o, title: l("결제 확인 중", "Confirming payment"), main });
}
