// AI 추천 조사의 신청(주소·이메일·상품 → 결제), 결제한 뒤 질문을 쓰는 동안, 질문 고치기 화면(시안 design/mockup-order, 12/17 대표 확정).
// 질문 확인과 시작, 조사 중, 리포트 도착 화면은 order-after.ts. 주문 주소를 아는 사람만 연다. 고객이 적은 글은 모두 esc()를 거친다.
import { type ApplyError, type Order, type OrderPlan, type Provider, type QuestionProblem, COUPON_PCT, DONE_HOURS, DRAFTS, Q_MAX, START_DAYS, dueFor } from "../../db/orders";
import type { Lang } from "../../i18n";
import { MODELS, PLANS } from "../../lib/plans";
import { fingerprint } from "../css";
import { MAIL, esc, ico, pick, urlFor, v2page } from "./layout";
import { copyBtn } from "./parts";

export const START_PATH = "/audit/start", ORDER_PATH = "/audit/order";
export type Page = { lang: Lang; baseUrl: string };

/** 날짜. 한국어는 한국 시각, 영어는 UTC */
export const day = (lang: Lang, iso: string) => {
  const d = new Date(Date.parse(iso) + (lang === "ko" ? 9 * 36e5 : 0));
  return lang === "ko" ? `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일` : d.toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" });
};
export const time = (lang: Lang, iso: string) => {
  const d = new Date(Date.parse(iso) + (lang === "ko" ? 9 * 36e5 : 0)), h = d.getUTCHours(), m = String(d.getUTCMinutes()).padStart(2, "0");
  return lang === "ko" ? `${day(lang, iso)} ${h < 12 ? "오전" : "오후"} ${h % 12 || 12}시 ${m}분` : `${day(lang, iso)} at ${String(h).padStart(2, "0")}:${m} UTC`;
};
export const orderNo = (o: { id: string }) => o.id.toUpperCase();
export const planName = (lang: Lang, p: OrderPlan) => (p === "basic" ? pick(lang)("기본", "Basic") : pick(lang)("표준", "Standard"));
const won = (n: number) => `${n.toLocaleString("en-US")}원`;
/** 금액 글자. 한국어는 원(부가세 포함), 영어는 센트로 받은 값을 달러로 */
export const money = (lang: Lang, n: number) => (lang === "ko" ? won(n) : `$${n % 100 ? (n / 100).toFixed(2) : n / 100}`);
/** 낸 돈 모두(표준으로 올린 차액까지) */
export const paidText = (o: Order) => { const n = (o.amount ?? 0) + (o.up_amount ?? 0); return o.currency === "KRW" ? won(n) : `$${(n / 100).toFixed(2)}`; };
/** 상품마다 묻는 모델 수(src/lib/plans.ts의 MODELS에서 답을 받는 것) */
export const modelCount = (p: OrderPlan) => MODELS.filter((m) => m.answers[p] > 0).length;

/** 상품마다 숫자 말고 얻는 것(12/17 대표: 질문·답 개수는 차이가 체감되지 않음). 실제 코드의 차이만 적는다(src/lib/plans.ts, src/data/question-drafts.ts) */
export function planGain(lang: Lang, p: OrderPlan): { tag: string; li: string[] } {
  const l = pick(lang), n = modelCount(p), r = PLANS[p].rivals;
  return p === "basic"
    ? { tag: l("AI 추천에 내 서비스가 나오는지 먼저 확인해요", "Find out first whether AI recommends you"),
        li: [l("고객이 서비스를 찾는 여러 상황에서 확인해요", "Checks several situations in which customers look for a service like yours"), l(`ChatGPT·Claude·Gemini 모델 ${n}개에 물어봐요`, `Asks ${n} ChatGPT, Claude and Gemini models`), l(`경쟁 서비스를 ${r}곳까지 비교해요`, `Compares you with up to ${r} competitors`)] }
    : { tag: l("어디서 빠지는지, 누구에게 밀리는지 더 넓고 정확하게 봐요", "See where you're missing and who you're losing to, more widely and accurately"),
        li: [l("고객 상황을 두 배로 넓혀 확인해요", "Checks twice as many customer situations"), l(`각 회사의 상위 모델까지 모두 ${n}개에 물어봐요`, `Also asks each company's top models, ${n} models in all`), l(`경쟁 서비스를 ${r}곳까지 비교해요`, `Compares you with up to ${r} competitors`), l("AI가 요금·기능을 틀리게 말하는 곳을 더 많이 찾아요", "Catches more places where AI gets your price or features wrong"), l(`답을 ${PLANS.standard.answers / PLANS.basic.answers}배 받아, 결과가 우연에 덜 흔들려요`, `${PLANS.standard.answers / PLANS.basic.answers} times as many answers, so results depend less on chance`)] };
}

/** 신청 단계 세 개: 주소·이메일 → 결제 → 질문 보고 시작 */
export const steps = (lang: Lang, n: number) => {
  const l = pick(lang), names = [l("주소·이메일", "Address & email"), l("결제", "Payment"), l("질문 보고 시작", "Review & start")];
  return `<ol class="steps4 s3" aria-label="${l("신청 단계", "Order steps")}">${names.map((x, i) => `<li class="${i < n ? "done" : i === n ? "on" : ""}"${i === n ? ' aria-current="step"' : ""}><i aria-hidden="true">${i < n ? ico("check") : i + 1}</i><span>${x}${i < n ? `<span class="sr"> ${l("끝남", "done")}</span>` : ""}</span></li>`).join("")}</ol>`;
};
export const top = (o: { step?: string; h1: string; lead: string; after?: string }) => `<div class="order-top"><div class="overview"><div class="wrap"><div class="ph calm"><div>${o.step ? `<p class="kicker">${o.step}</p>` : ""}<h1 id="page-title">${o.h1}</h1><p class="lead">${o.lead}</p>${o.after ?? ""}</div></div></div></div></div>`;
export const shell = (o: Page & { path: string; title: string; main: string; description?: string }) =>
  v2page({ lang: o.lang, baseUrl: o.baseUrl, path: o.path, sheet: "order", noindex: true, oneLang: o.path !== START_PATH, title: `${o.title} · MakerIndex`, description: o.description ?? pick(o.lang)("AI 추천 조사 주문 페이지예요.", "Your AI recommendation report order."), main: o.main });
/** 화면 위쪽의 알림 한 줄 */
export const alertBox = (text: string, good = false) => `<p class="form-error box${good ? " fine-box" : ""}" role="${good ? "status" : "alert"}">${ico(good ? "check" : "alert")}<span>${text}</span></p>`;

/** 로그인이 없어서 주소가 열쇠다 */
export function keepLink(o: Page, order: Order): string {
  const l = pick(o.lang), url = `${o.baseUrl}${urlFor(o.lang)(`${ORDER_PATH}/${order.token}`)}`;
  return `<section class="panel keep-link" aria-label="${l("주문 주소", "Order link")}"><h3>${l("이 주소를 저장해 두세요", "Save this link")}</h3><p>${l("로그인하지 않아도 이 주소로 주문을 다시 열 수 있어요. 주소를 아는 사람은 누구나 볼 수 있으니 다른 사람에게 보내지 마세요.", "It opens your order without signing in. Anyone who has the link can see the order, so don't share it.")}</p><div class="url-line"><code>${url}</code>${copyBtn(l("주소 복사", "Copy link"), url, "small", l("주문 주소를 복사했어요", "Order link copied"))}</div></section>`;
}

/** 아래에서 올라오는 창. 자바스크립트가 없으면 열리지 않으므로, 여는 링크는 같은 내용의 페이지로 간다 */
export const sheet = (lang: Lang, id: string, label: string, inner: string, modal = false) =>
  `<dialog class="${modal ? "modal" : "sheet"}" id="${id}" aria-labelledby="${label}">${modal ? "" : `<button type="button" class="sh-x" data-close aria-label="${pick(lang)("닫기", "Close")}">${ico("close")}</button>`}${inner}</dialog>`;

/** 결제 전에 읽을 것: 샘플 리포트, 환불 안내, 이용 약관. 링크는 실제 페이지(새 탭)이고, 자바스크립트가 있으면 요약 창을 연다 */
type Doc = "sample" | "refund" | "terms";
const DOC_PATH: Record<Doc, string> = { sample: "/audit/sample", refund: "/refund", terms: "/terms" };
const docLink = (lang: Lang, k: Doc, text: string) => `<a class="inline-link" href="${urlFor(lang)(DOC_PATH[k])}" target="_blank" rel="noopener" data-open="doc-${k}" aria-haspopup="dialog">${text}</a>`;
function docSheets(lang: Lang): string {
  const l = pick(lang), u = urlFor(lang);
  const D: Record<Doc, { h: string; sub: string; li: [string, string][]; more: string }> = {
    sample: {
      h: l("샘플 리포트 미리 보기", "Sample report preview"),
      sub: l("지어낸 예시 서비스 두레셈으로 만든 리포트예요. 결제하면 내 사이트로 이런 리포트를 받아요.", "A report for Duresem, a made-up example product. When you pay, you get a report like this for your own site."),
      li: [
        [l("어디서 빠지는지", "Where you're missing"), l("질문 묶음마다 AI가 내 서비스를 말한 횟수를 보여 줘요. 예: 요금·알림 질문 40번 중 0번", "How often AI mentioned you, by question group. For example, 0 of 40 answers about price and reminders.")],
        [l("AI가 읽은 곳", "What AI read"), l("AI가 답의 근거로 쓴 페이지예요. 예: 23번 인용한 비교 글에 두레셈이 없음", "The pages AI cited as sources. For example, a comparison post cited 23 times that doesn't mention Duresem.")],
        [l("사이트 점검", "Site checks"), l("AI가 글을 읽을 수 있는지와 보안을 봐요. 예: 페이지 8개 중 6개, 보안 11개 중 8개 통과", "Whether AI can read your pages, plus security. For example, 6 of 8 page checks and 8 of 11 security checks passed.")],
        [l("고칠 것과 순서", "What to fix, in order"), l("무엇부터 고칠지 알려 드려요. 예시에서는 9건이고, 할 일마다 복사 버튼이 있어요.", "The fixes, most important first. The example has 9, each with a copy button.")],
      ],
      more: l("샘플 리포트 전체 보기", "See the full sample report"),
    },
    refund: {
      h: l("환불 안내", "Refund policy"),
      sub: l("결제 전에 알아 두실 것만 모았어요.", "The key points to know before you pay."),
      li: [
        [l("「조사 시작」을 누르기 전", "Before your analysis starts"), l(`언제든 전액 환불해요. 결제하고 ${START_DAYS}일 안에 시작하지 않아도 전액 환불해요.`, `Full refund any time. If you don't start within ${START_DAYS} days of paying, we refund you in full.`)],
        [l("「조사 시작」을 누른 뒤", "After it starts"), l("조사가 시작돼서 단순 변심 환불은 되지 않아요.", "No change-of-mind refunds.")],
        [l("그래도 환불해요", "We still refund"), l(`${DONE_HOURS}시간 안에 리포트를 못 드리면 전액, AI 한 곳이 끝내 답하지 않으면 그 몫(3분의 1)을 환불해요. 저희 실수로 조사가 잘못됐으면 다시 조사받을지 환불받을지 고르실 수 있어요.`, `In full if the report isn't delivered within ${DONE_HOURS} hours. If one AI provider never answers, we refund its share (one third). If we made a mistake, you choose a free redo or a refund.`)],
        [l("신청하는 법", "How to ask"), l(`${MAIL}로 알려 주세요. 1영업일 안에 답하고, 3영업일 안에 결제한 수단으로 환불해요.`, `Write to ${MAIL}. We answer within 1 business day and refund to your original payment method within 3 business days.`)],
      ],
      more: l("환불 안내 전체 보기", "Read the full refund policy"),
    },
    terms: {
      h: l("이용 약관", "Terms of use"),
      sub: l("조사를 맡길 때 알아 두실 것만 모았어요.", "The points that matter when you order a report."),
      li: [
        [l("권한", "Permission"), l("조사를 맡기는 사이트에 대한 권한이 있어야 해요.", "You must be allowed to order a report on the site you enter.")],
        [l("보안 점검", "Security checks"), l("밖에서 보이는 것만 점검해요. 숨겨야 할 파일·관리자 페이지 같은 곳은 사이트 소유자임을 확인하고 동의를 받은 뒤에만 열어 봐요.", "We only look at what's visible from outside. We open addresses like hidden files and admin pages only after you confirm you own the site and agree.")],
        [l("약속하지 않는 것", "No promises"), l("AI가 내 서비스를 추천해 준다고 약속하지 않아요.", "We don't promise AI will recommend your product.")],
        [l("리포트", "Your report"), l("구매한 분만 볼 수 있어요. 1년 동안 보관하고, 요청하면 바로 지워요.", "Only you can see it. We keep it for one year and delete it right away if you ask.")],
        [l("결제", "Payment"), l("판매 대행사 Polar(미국)가 결제를 받고 세금도 신고해요. Polar의 약관도 함께 적용돼요.", "Polar takes the payment and handles tax as merchant of record. Polar's terms also apply.")],
      ],
      more: l("이용 약관 전체 보기", "Read the full terms"),
    },
  };
  return (Object.keys(D) as Doc[]).map((k) => {
    const x = D[k];
    return sheet(lang, `doc-${k}`, `doc-${k}-h`, `<h2 id="doc-${k}-h" class="sh-title">${x.h}</h2><p class="sh-sub">${x.sub}</p><ul class="sh-list doc">${x.li.map(([b, t]) => `<li><b>${b}</b>${t}</li>`).join("")}</ul><p class="mini doc-more"><a class="inline-link" href="${u(DOC_PATH[k])}" target="_blank" rel="noopener">${x.more}</a> ${l("(새 탭에서 열려서 이 페이지는 그대로예요)", "(opens in a new tab, so this page stays open)")}</p><div class="sh-acts"><button type="button" class="btn primary big full" data-close>${l("확인했어요", "Got it")}</button></div>`);
  }).join("\n");
}

// ── 1단계: 주소·이메일·상품 ──
/** draft: 결제를 마치지 않고 돌아온 주문(같은 화면에서 고쳐 다시 결제) · coupon: 쓸 수 있는 할인 쿠폰(연구 사용 동의) · from: 무료 점검에서 주소를 받아 옴 */
export type ApplyView = Page & {
  path: string; action: string; plan: OrderPlan; values?: { site?: string; email?: string }; bad?: ApplyError[]; problem?: "person" | "day" | "down" | "coupon";
  siteKey?: string; coupon?: string | null; from?: boolean; draft?: boolean;
  /** 결제를 받는 회사(결제 화면과 영수증 안내가 다르다) */
  by?: Provider;
};
export function startPage(o: ApplyView) {
  const { lang } = o, l = pick(lang), v = o.values ?? {}, other: OrderPlan = o.plan === "basic" ? "standard" : "basic";
  const due = (p: OrderPlan) => dueFor({ lang, plan: p, coupon_from: o.coupon }), price = (p: OrderPlan) => money(lang, due(p));
  const payLabel = (p: OrderPlan) => l(`${price(p)} 결제하기`, `Pay ${price(p)} + tax`);
  const swap = (p: OrderPlan) => l(`${planName(lang, p === "basic" ? "standard" : "basic")}으로 바꾸기`, `Switch to ${planName(lang, p === "basic" ? "standard" : "basic")}`);
  const swapHref = (p: OrderPlan) => `?plan=${p === "basic" ? "standard" : "basic"}${v.site ? `&amp;site=${encodeURIComponent(v.site)}` : ""}${o.coupon ? `&amp;coupon=${encodeURIComponent(o.coupon)}` : ""}`;
  const say: Record<ApplyError, string> = {
    site: l("사이트 주소를 확인해 주세요. 예: example.com", "Check the address, e.g. example.com"),
    email: l("메일을 받을 수 있는 주소를 적어 주세요.", "Enter an email address where we can reach you."),
    agree: l("동의에 체크해 주세요.", "Please tick the box to agree."),
  };
  const field = (id: string, name: "site" | "email", label: string, why: string, attrs: string) => {
    const bad = o.bad?.includes(name), desc = [bad ? `${id}-bad` : "", `${id}-why`].filter(Boolean).join(" ");
    return `<div class="field"><label for="${id}">${label}</label><input id="${id}" name="${name}" ${attrs} value="${esc(v[name] ?? "")}"${bad ? ' aria-invalid="true"' : ""} aria-describedby="${desc}">${bad ? `<p class="form-error" id="${id}-bad">${ico("alert")}<span>${say[name]}</span></p>` : ""}<small id="${id}-why">${why}</small></div>`;
  };
  const alert = {
    day: l(`오늘은 더 신청할 수 없어요. 내일 다시 하거나 ${MAIL}로 알려 주세요.`, `You've reached today's limit. Try again tomorrow or write to ${MAIL}.`),
    person: l("사람인지 확인하지 못했어요. 확인이 끝난 뒤 버튼을 다시 눌러 주세요.", "We couldn't confirm you're a person. Wait for the check to finish, then press the button again."),
    down: l("결제 회사에 연결하지 못했어요. 돈은 나가지 않았어요. 잠시 뒤에 다시 해 주세요.", "We couldn't reach the payment provider, and you weren't charged. Please try again in a moment."),
    coupon: l("이 할인은 쿠폰을 받은 이메일 주소로 신청할 때만 쓸 수 있어요. 이 이메일로 계속하면 할인 없이 결제해요.", "This discount only works with the email address the coupon was sent to. If you continue with this email, you'll pay the full price."),
  };
  const notes = [
    o.problem ? alertBox(alert[o.problem]) : "",
    o.draft ? alertBox(l("아직 결제하지 않았어요. 내용을 확인하고 다시 결제해 주세요.", "You haven't paid yet. Check the details and try again."), true) : "",
    o.from && !o.draft ? alertBox(l("무료 점검에서 본 주소를 채워 두었어요.", "We filled in the address from your free check."), true) : "",
    o.coupon ? alertBox(l(`연구 사용에 동의해 주셔서 ${COUPON_PCT}% 할인해 드려요. 쿠폰을 받은 이메일 주소로 신청해 주세요.`, `You get ${COUPON_PCT}% off for letting us use anonymous totals in research. Use the email address the coupon was sent to.`), true) : "",
  ].filter(Boolean).join("\n");
  const gain = planGain(lang, o.plan);
  const card = (p: OrderPlan) => {
    const x = planGain(lang, p), off = o.coupon ? ` <s class="was">${money(lang, dueFor({ lang, plan: p }))}</s>` : "";
    return `<div class="pick-opt pk"><input type="radio" name="plan" form="apply-form" id="pl-${p}" value="${p}"${o.plan === p ? " checked" : ""} data-plan data-name="${planName(lang, p)}" data-tag="${esc(x.tag)}" data-price="${esc(price(p))}" data-pay="${esc(payLabel(p))}" data-swap="${esc(swap(p))}" data-href="${swapHref(p)}"><label for="pl-${p}"><span class="pk-h"><span class="pt">${planName(lang, p)}</span><span class="pp">${price(p)}${off}</span></span><span class="pk-tag">${x.tag}</span><span class="pk-li">${x.li.map((t) => `<span>${ico("check")}<span>${t}</span></span>`).join("")}</span><span class="pd">${l(`질문 ${PLANS[p].questions}개 · AI 답 ${PLANS[p].answers}개`, `${PLANS[p].questions} questions · ${PLANS[p].answers} AI answers`)}</span></label></div>`;
  };
  const upTip = l("처음이면 기본으로 충분해요. 「조사 시작」 전에는 차액만 내고 표준으로 올릴 수 있어요.", "Basic is enough for a first report. Until your analysis starts, you can upgrade to Standard by paying the difference.");
  const planSheet = sheet(lang, "plan-sheet", "plan-h", `<h2 id="plan-h" class="sh-title">${l("상품 고르기", "Choose a plan")}</h2><p class="sh-sub">${upTip}</p><div class="pick2 pk2">${card("basic")}${card("standard")}</div><p class="mini pk-same">${l("페이지·보안 점검, Google·Bing 색인 상태, 고칠 것 목록, 30일 무료 재확인은 두 상품 모두 같아요.", "Page and security checks, Google and Bing index status, the list of fixes and 30 days of free re-checks are the same in both.")}</p><div class="sh-acts stick"><button type="button" class="btn primary big full" data-close>${l("이걸로 할게요", "Use this plan")}</button></div>`);
  const person = o.siteKey && !o.draft, agreeBad = o.bad?.includes("agree");
  const main = `<div class="wrap">${steps(lang, 0)}</div>
${top({ h1: l("어느 사이트를 조사할까요?", "Which site should we analyze?"), lead: l("주소만 알려 주시면 나머지는 MakerIndex AI가 사이트를 읽고 채워요.", "Just give us the address. MakerIndex AI reads your site and fills in the rest.") })}
<div class="wrap"><div class="one">
${notes}
<section class="panel pad" aria-label="${l("신청 내용", "Your order")}"><form class="order-form" id="apply-form" method="post" action="${o.action}" data-apply>
${field("o-site", "site", l("사이트 주소", "Site address"), l("이 주소의 페이지를 AI와 검색 엔진이 어떻게 보는지 조사해요.", "We look at how AI tools and search engines see the pages at this address."), `type="text" inputmode="url" autocapitalize="none" autocomplete="url" spellcheck="false" maxlength="300" required placeholder="example.com"`)}
${field("o-email", "email", l("결과 받을 이메일", "Email for your report"), l("결제 확인과 리포트 링크를 보내 드릴 곳이에요. 이 주문 소식에만 써요.", "We'll send your receipt and report link here, and use it only for this order."), `type="email" autocomplete="email" maxlength="254" required placeholder="you@example.com"`)}
<div class="field"><span class="lab">${l("상품", "Plan")}</span><div class="planrow"><div><b data-plan-name>${planName(lang, o.plan)}</b><span data-plan-tag>${gain.tag}</span></div><strong data-plan-price>${price(o.plan)}</strong></div><a class="linkbtn" href="${swapHref(o.plan)}" data-open="plan-sheet" data-swap aria-haspopup="dialog">${swap(o.plan)}</a><small>${upTip}</small></div>
${o.coupon ? `<input type="hidden" name="coupon" value="${esc(o.coupon)}">` : ""}
<p class="mini tight">${l("추천을 약속하지는 않아요. 나오지 않으면 그 이유와 먼저 고칠 일을 알려 드려요.", "We can't promise AI will recommend you. If it doesn't, we'll show you why and what to fix first.")}</p>
${person ? `<div class="cf-turnstile" data-sitekey="${esc(o.siteKey!)}" data-language="${lang}" data-theme="dark" data-size="flexible" data-action="order"></div>` : ""}
</form></section>
<p class="mini tight pay-by">${ico("lock")}<span>${o.by === "toss" ? "토스페이먼츠의 결제 화면에서 결제해요. 저희는 카드 번호를 받지 않아요." : l("판매 대행사 Polar의 화면에서 결제해요. 국내 카드와 카카오페이, 네이버페이를 쓸 수 있어요. 저희는 카드 번호를 받지 않아요. 결제 확인 메일과 영수증은 Polar가 보내요. Polar는 미국 회사라서 세금계산서와 현금영수증은 나오지 않아요.", "You pay on a page run by Polar, the seller of record, which also handles tax. We never see your card number.")}</span></p>
<p class="mini links tight">${docLink(lang, "sample", l("샘플 리포트", "Sample report"))} · ${docLink(lang, "refund", l("환불 안내", "Refund policy"))}</p>
<div class="actbar"><label class="agree slim${agreeBad ? " bad" : ""}"><input type="checkbox" name="agree" value="1" form="apply-form" required${agreeBad ? ' aria-invalid="true" aria-describedby="o-agree-bad"' : ""}><span>${l(`${docLink(lang, "terms", "이용 약관")}과 ${docLink(lang, "refund", "환불 안내")}에 동의해요`, `I agree to the ${docLink(lang, "terms", "Terms")} and the ${docLink(lang, "refund", "Refund policy")}`)}</span></label>${agreeBad ? `<p class="form-error" id="o-agree-bad">${ico("alert")}<span>${say.agree}</span></p>` : ""}
<button class="btn primary big full" type="submit" form="apply-form" data-pay-btn data-wait="${l("결제 화면을 여는 중…", "Opening the payment page…")}"><span data-pay-label>${payLabel(o.plan)}</span>${ico("right")}</button>
<p class="mini">${l("「조사 시작」을 누르기 전에는 이유를 묻지 않고 전액 돌려드려요.", "Until your analysis starts, you can get a full refund, no questions asked.")}${o.draft ? "" : ` ${l(`결제하지 않은 신청은 ${START_DAYS}일 뒤에 지워요.`, `Orders you don't pay for are deleted after ${START_DAYS} days.`)}`}</p></div>
</div></div>
${planSheet}
${docSheets(lang)}
<script src="${PAY_JS_URL}" defer></script>${person ? '\n<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>' : ""}`;
  return shell({ ...o, title: l("AI 추천 조사 신청", "Order an AI recommendation report"), description: l("사이트 주소와 이메일만 적고 결제하면, MakerIndex AI가 사이트를 읽고 질문을 만들어요. 질문을 보고 「조사 시작」을 누르기 전에는 전액 환불돼요.", "Enter your site address and email and pay. MakerIndex AI reads your site and writes the questions. Full refund until you press “Start analysis”."), main });
}

// ── 결제한 뒤: MakerIndex AI가 사이트를 읽고 질문을 쓰는 동안 ──
/** busy: 다른 창에서 이미 쓰는 중이라 몇 초마다 다시 본다. 아니면 들어오자마자 쓰기를 시작한다(자바스크립트가 없으면 버튼) */
export function makingPage(o: Page & { path: string; order: Order; action: string; busy: boolean; mail: boolean }) {
  const { lang, order } = o, l = pick(lang), n = PLANS[order.plan].questions;
  const items = [l("사이트 읽기", "Reading your site"), l("서비스와 고객 알아보기", "Working out your product and customers"), l(`질문 ${n}개 쓰기`, `Writing ${n} questions`)];
  const run = o.busy
    ? `<div data-recheck="5000"><p class="mini" data-late>${l("화면이 저절로 바뀌어요.", "The page updates by itself.")}</p><p class="mini" data-late hidden>${l(`오래 걸리고 있어요. 이 페이지를 다시 열거나 ${MAIL}로 주문 번호 ${orderNo(order)}를 알려 주세요.`, `This is taking a while. Reopen this page, or write to ${MAIL} with your order number, ${orderNo(order)}.`)}</p></div>`
    : `<form method="post" action="${o.action}" data-auto><button class="btn primary" type="submit">${l("질문 만들기", "Write the questions")}${ico("right")}</button></form>`;
  const main = `<div class="wrap">${steps(lang, 2)}</div>
${top({ h1: l("질문을 만들고 있어요", "Writing your questions"), lead: l("MakerIndex AI가 사이트를 읽고, 내 고객이 AI에게 물을 만한 질문을 써요.", "MakerIndex AI is reading your site and writing questions your customers might ask an AI.") })}
<div class="wrap"><div class="one">
${alertBox(o.mail ? l("결제가 끝났어요. 이 주문 페이지 주소를 메일로도 보내 드렸어요.", "Payment complete. We've also emailed you the link to this order page.") : l("결제가 끝났어요.", "Payment complete."), true)}
<section class="panel pad" aria-label="${l("하는 일", "What's happening")}"><p class="mk-now" role="status"><span class="spin" aria-hidden="true"></span>${l("1분쯤 걸려요. 끝나면 화면이 저절로 바뀌어요.", "This takes about a minute. The page changes when it's done.")}</p><ol class="mk">${items.map((x) => `<li><span class="st" aria-hidden="true"></span><span>${x}</span></li>`).join("")}</ol>
${run}</section>
</div></div>
<script src="${PAY_JS_URL}" defer></script>`;
  return shell({ ...o, title: l("질문을 만드는 중", "Writing your questions"), main });
}

// ── 질문 고치기(결제한 뒤, 시작하기 전) ──
/** 새로 만들기는 모두 다시 쓰고, 빈칸만 채우기는 적은 질문은 그대로 두고 빈칸만 채운다(할 일 65) */
export function editPage(o: Page & { path: string; order: Order; problem?: QuestionProblem | "drafts" | null; saved?: boolean }) {
  const { lang, order } = o, l = pick(lang), here = urlFor(lang)(`${ORDER_PATH}/${order.token}`), need = PLANS[order.plan].questions, left = DRAFTS - order.drafts;
  const p = o.problem && o.problem !== "drafts" ? o.problem : null;
  const msg = o.problem === "drafts" ? l(`질문은 ${DRAFTS}번까지 새로 만들 수 있어요. 직접 고쳐 주세요.`, `You can rewrite the questions up to ${DRAFTS} times. Please edit them yourself.`)
    : !p ? ""
    : p.why === "same" ? l("같은 질문이 두 번 들어 있어요.", "The same question appears twice.")
    : p.why === "named" ? l("서비스 이름이 들어간 질문이 너무 많아요. 이름이 없는 질문이 절반은 되어야 AI가 먼저 추천하는지 알 수 있어요.", "Too many questions name a service. At least half must leave names out, or we can't tell whether AI brings you up on its own.")
    : l(`질문 ${need}개를 모두 6자 이상으로 적어 주세요.`, `Please fill in all ${need} questions, at least 6 characters each.`);
  const rows = order.questions.map((q, i) => {
    const bad = p?.at === i;
    return `<div class="qline${bad ? " bad" : ""}"><span class="n" aria-hidden="true">${i + 1}</span><textarea name="q" rows="2" maxlength="${Q_MAX}" aria-label="${l(`질문 ${i + 1}`, `Question ${i + 1}`)}"${bad ? ' aria-invalid="true"' : ""} placeholder="${l("고객이 AI에게 물을 만한 말로 적어 주세요", "Write it the way a customer would ask an AI")}">${esc(q)}</textarea>${bad ? `<p class="form-error">${ico("alert")}<span>${p!.why === "same" ? l("다른 질문과 똑같아요.", "Same as another question.") : l("이 질문을 6자 이상으로 적어 주세요.", "Write at least 6 characters here.")}</span></p>` : ""}</div>`;
  }).join("");
  const redo = left > 0
    ? `<div class="acts"><button type="submit" class="btn quiet small" name="do" value="draft">${ico("repeat")}${l(`새로 만들기 (${left}번 남음)`, `Rewrite (${left} left)`)}</button><button type="submit" class="btn quiet small" name="do" value="fill">${ico("list")}${l("빈칸만 채우기", "Fill blanks only")}</button></div><p class="mini">${l("빈칸만 채우기는 적어 둔 질문은 그대로 두고, 지운 자리만 MakerIndex AI가 다시 채워요.", "Fill blanks only keeps what you've written and has MakerIndex AI fill in the empty ones.")}</p>`
    : `<p class="mini">${l(`질문은 ${DRAFTS}번까지 새로 만들 수 있어요.`, `You can rewrite the questions up to ${DRAFTS} times.`)}</p>`;
  const main = `<div class="wrap">${steps(lang, 2)}</div>
${top({ h1: l("질문 고치기", "Edit questions"), lead: l("고객이 실제로 묻는 말을 알고 있으면 바꿔 넣으세요. 이름이 없는 질문이 절반은 있어야 AI가 먼저 추천하는지 볼 수 있어요.", "If you know what customers actually ask, put that in. Keep at least half the questions without your product's name, so we can see whether AI suggests you on its own.") })}
<div class="wrap"><div class="one"><form method="post" action="${here}/questions" id="q-form"><section class="panel pad" aria-label="${l("질문", "Questions")}">
${msg ? alertBox(msg) : o.saved ? alertBox(l("저장했어요.", "Saved."), true) : ""}
${redo}
<div class="qls">${rows}</div></section>
<div class="actbar"><button type="submit" class="btn primary big full" name="do" value="next">${ico("check")}${l("저장하고 돌아가기", "Save and go back")}</button><a class="btn full quiet" href="${here}">${l("고치지 않고 돌아가기", "Go back without saving")}</a></div></form>
</div></div>`;
  return shell({ ...o, title: l("질문 고치기", "Edit questions"), main });
}

// ── 토스로 받을 때의 결제 창(KO_PAY가 toss일 때만). Polar는 신청 화면에서 바로 결제 페이지로 간다 ──
export function payPage(o: Page & { path: string; order: Order; error?: "no" | "down"; by: Provider }) {
  const { lang, order } = o, l = pick(lang), u = urlFor(lang), here = u(`${ORDER_PATH}/${order.token}`);
  const say = { no: l("결제가 되지 않았어요. 돈은 빠져나가지 않았어요. 다시 해 주세요.", "The payment didn't go through and you weren't charged. Please try again."), down: l("결제 회사에 연결하지 못했어요. 잠시 뒤에 다시 해 주세요.", "We couldn't reach the payment provider. Please try again in a moment.") };
  const rows: [string, string][] = [
    [l("조사할 사이트", "Site"), esc(new URL(order.site).hostname.replace(/^www\./, ""))],
    [l("상품", "Report"), l(`${planName(lang, order.plan)} 조사`, `${planName(lang, order.plan)} report`)],
    [l("결제 금액", "Price"), money(lang, order.due ?? dueFor(order))],
  ];
  const main = `<div class="wrap">${steps(lang, 1)}</div>
${top({ h1: l("결제해 주세요", "Complete your payment"), lead: l("결제해도 조사는 바로 시작되지 않아요. 질문을 본 뒤 직접 시작해요.", "Paying doesn't start the analysis. You start it yourself after you see the questions.") })}
<div class="wrap"><div class="one"><section class="panel pad pay-box" aria-labelledby="pay-title"><h2 class="panel-title" id="pay-title">${l("결제할 내용", "Your order")}</h2><dl class="sumlist" style="margin-top:9px">${rows.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join("")}</dl>
<form data-pay method="post" action="${here}/pay" data-down="${esc(say.down)}"><input type="hidden" name="agree" value="1"><input type="hidden" name="js" value="1">
<p class="form-error box" role="alert"${o.error ? "" : " hidden"}>${ico("alert")}<span>${o.error ? say[o.error] : ""}</span></p>
<button class="btn primary big full" type="submit" data-wait="${l("결제 화면을 여는 중…", "Opening the payment page…")}">${l(`${money(lang, order.due ?? dueFor(order))} 결제하기`, `Pay ${money(lang, order.due ?? dueFor(order))}`)}</button>
<noscript><p class="mini">${l("결제하려면 브라우저에서 자바스크립트를 켜 주세요.", "Turn on JavaScript in your browser to pay.")}</p></noscript>
<p class="mini" style="margin-top:12px">${ico("lock")}${l("토스페이먼츠의 결제 화면에서 결제해요. 저희는 카드 번호를 받지 않아요.", "You pay on Toss Payments' page. We never see your card number.")}</p></form>
<div class="acts" style="margin-top:11px"><a class="btn quiet small" href="${here}">${l("신청 내용 고치기", "Edit your order")}</a></div></section></div></div>
<script src="${PAY_JS_URL}" defer></script>`;
  return shell({ ...o, title: l("결제", "Payment"), main });
}

/** 주문 화면의 스크립트: 아래에서 올라오는 창(dialog) 열고 닫기, 상품 바꾸기, 결제 버튼, 시작 확인, 연구 사용 동의 체크하면 바로 저장, 질문 쓰기 자동 시작, 결제 확인 중 다시 보기, 토스 결제 창 */
export const PAY_JS = `(function(){
var d=document,w=d.querySelector("[data-recheck]");if(w){var k="mi-pay-"+location.pathname,n=0;try{n=Number(sessionStorage.getItem(k))||0;sessionStorage.setItem(k,n+1)}catch(_){}
if(n>14)d.querySelectorAll("[data-late]").forEach(function(x){x.hidden=!x.hidden});else setTimeout(function(){location.reload()},Number(w.dataset.recheck)||4000);return}
d.addEventListener("click",function(e){var t=e.target.closest?e.target.closest("[data-open],[data-close]"):null;
if(t&&t.hasAttribute("data-open")){var g=d.getElementById(t.getAttribute("data-open"));if(g&&g.showModal){e.preventDefault();g.showModal()}return}
if(t){var c=t.closest("dialog");if(c)c.close();return}
var x=e.target;if(x.tagName==="DIALOG"&&x.open){var r=x.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)x.close()}});
d.querySelectorAll("input[data-plan]").forEach(function(x){x.addEventListener("change",function(){if(!x.checked)return;var s=x.dataset;
d.querySelectorAll("[data-plan-name]").forEach(function(y){y.textContent=s.name});d.querySelectorAll("[data-plan-tag]").forEach(function(y){y.textContent=s.tag});
d.querySelectorAll("[data-plan-price]").forEach(function(y){y.textContent=s.price});d.querySelectorAll("[data-pay-label]").forEach(function(y){y.textContent=s.pay});
d.querySelectorAll("a[data-swap]").forEach(function(y){y.textContent=s.swap;y.setAttribute("href",s.href)})})});
var ap=d.querySelector("form[data-apply]");if(ap)ap.addEventListener("submit",function(e){var b=d.querySelector("[data-pay-btn]");if(!b)return;if(b.dataset.idle){e.preventDefault();return}b.dataset.idle=b.innerHTML;b.setAttribute("aria-busy","true");b.textContent=b.dataset.wait});
var sf=d.querySelector("form[data-confirm]");if(sf)sf.addEventListener("submit",function(e){if(e.submitter&&e.submitter.hasAttribute("data-sure"))return;var g=d.getElementById(sf.dataset.confirm);if(g&&g.showModal){e.preventDefault();g.showModal()}});
d.querySelectorAll("form[data-autosend] input[data-toggle]").forEach(function(x){x.addEventListener("change",function(){x.disabled=true;x.form.submit()})});
var ln=d.querySelector(".launch[data-site]");if(ln){var ly=ln.querySelector("[name=launch_y]"),lm=ln.querySelector("[name=launch_m]"),lk="mi-launch",lv=null;try{lv=JSON.parse(sessionStorage.getItem(lk))}catch(_){}
if(lv&&lv.site===ln.dataset.site&&!ly.value&&!lm.value){ly.value=Number(lv.y)===2017?"old":lv.y;lm.value=ly.value==="old"?"":lv.m;if(lv.check&&ly.value)ln.querySelector("[data-from-check]").hidden=false}
[ly,lm].forEach(function(x){x.addEventListener("change",function(){ln.querySelector("[data-from-check]").hidden=true;try{sessionStorage.setItem(lk,JSON.stringify({site:ln.dataset.site,y:ly.value==="old"?2017:ly.value,m:lm.value}))}catch(_){}})})}
var au=d.querySelector("form[data-auto]");if(au){au.hidden=true;au.submit();return}
addEventListener("pageshow",function(e){if(!e.persisted)return;d.querySelectorAll("[data-idle]").forEach(function(b){b.innerHTML=b.dataset.idle;delete b.dataset.idle;b.removeAttribute("aria-busy")})});
var f=d.querySelector("form[data-pay]");if(!f)return;var b=f.querySelector("button"),box=f.querySelector(".form-error"),was=b.innerHTML,busy=false;
function free(x){busy=false;b.innerHTML=was;b.removeAttribute("aria-busy");if(x){box.querySelector("span").textContent=x;box.hidden=false}}
function toss(t){return new Promise(function(ok,no){if(window.TossPayments)return ok();var s=d.createElement("script");s.src="https://js.tosspayments.com/v2/standard";s.onload=ok;s.onerror=no;d.head.appendChild(s)}).then(function(){
return TossPayments(t.clientKey).payment({customerKey:TossPayments.ANONYMOUS}).requestPayment({method:"CARD",amount:{currency:"KRW",value:t.amount},orderId:t.orderId,orderName:t.orderName,successUrl:t.successUrl,failUrl:t.failUrl,customerEmail:t.email,windowTarget:"self"})})}
f.addEventListener("submit",function(e){e.preventDefault();if(busy)return;busy=true;box.hidden=true;b.textContent=b.dataset.wait;b.setAttribute("aria-busy","true");
fetch(f.action,{method:"POST",body:new FormData(f)}).then(function(r){return r.json()}).then(function(r){
if(r.url){location.assign(r.url);return}if(r.toss)return toss(r.toss).catch(function(x){if(x&&x.code==="USER_CANCEL")free();else throw x});free(r.message||f.dataset.down)}).catch(function(){free(f.dataset.down)})});
addEventListener("pageshow",function(e){if(e.persisted)free()});
})();`;
export const PAY_JS_URL = `/static/v2-pay.js?v=${fingerprint(PAY_JS)}`;
