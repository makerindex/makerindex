// 올리기·소유자 확인·서비스 관리 화면의 「하면 이런 점이 좋아요」 안내(개편안 5-13).
// 규칙: 실제로 그렇게 되는 것만 적는다(근거: 검색 순서는 db/tools.ts, AI가 받는 칸은 mcp.ts). 추천·순위를 약속하지 않는다.
// 두 언어는 서로 옮기지 않고 따로 썼다.
import { html } from "hono/html";
import type { Card } from "../lib/card";
import { type Lang, pathFor } from "../i18n";

type Item = [title: string, text: string];

const C = {
  en: {
    draftH: "The clearer your card, the better AI can describe it",
    draft: [
      ["Use the words people search for", "Search matches the words on your card. Write what a customer would type, like “invoice” or “meeting notes”."],
      ["Say who it's for", "Be specific. “People who run a club” helps AI suggest it to the right person."],
      ["You can change it later", "Edit the card any time after publishing. The basics are enough for now."],
    ] as Item[],
    verifyH: "Why verify",
    manage: ["You run the card yourself", "Edit it, see how people find it, or hand the updates to your AI."] as Item,
    mark: ["People and AI can see it's yours", "Your page says “Owner verified”, and the information AI reads says so too."] as Item,
    first: ["It can come up sooner", "When results in MakerIndex search match about equally well, verified ones come first."] as Item,
    badge: ["You get a badge", "It's ready right away for your site or README."] as Item,
    nextH: "Good next steps",
    next: [
      ["Add the badge", "It tells visitors that the maker verified this listing. Copy the code and paste it in.", "Get the code"],
      ["Fill in the rest of the card", "Add details like languages and what's free, so AI has more to go on.", "Edit the card"],
      ["Keep it up to date automatically", "Connect your GitHub repository and the card updates with each release.", "See how"],
      ["Check that AI can read your site", "A free check of your own site: whether AI can read it, plus its security settings. Anything to fix comes with a message to hand to your coding AI.", "Check for free"],
      ["Look for it with your own AI", "Connect MakerIndex to your AI and ask the way a customer would. You'll see whether your card comes up.", "How to connect"],
    ] as [string, string, string][],
    fillH: (n: number) => (n === 1 ? "One field on your card is still empty" : `${n} fields on your card are still empty`),
    fillP: (n: number) => `Fill ${n === 1 ? "it" : "them"} in and AI can answer more questions about your product.`,
    fillRepo: (n: number) => `Add ${n === 1 ? "it" : "them"} to makerindex.json in your repository.`,
    fillBtn: (n: number) => `Fill ${n === 1 ? "it" : "them"} in`,
    why: {
      install: "AI can answer “How do I install it?”",
      mcp_url: "AI can explain how to connect it.",
      pricing_note: "AI can say what it costs and how much is free.",
      languages: "AI can answer “Is it available in Spanish?”",
      alternative_to: "AI can tell people which product yours can replace.",
    } as Record<string, string>,
  },
  ko: {
    draftH: "자세히 적을수록 AI가 정확하게 소개할 수 있어요",
    draft: [
      ["고객이 검색할 단어를 넣어 주세요", "카드에 적힌 단어로 검색돼요. invoice, meeting notes처럼 고객이 쓸 만한 영어 단어를 넣어 주세요."],
      ["누가 쓰는지 구체적으로 적어 주세요", "「People who run a club」(동호회를 운영하는 사람)처럼 적으면 AI가 꼭 맞는 사람에게 소개하기 쉬워요."],
      ["나중에 고쳐도 돼요", "공개한 뒤에도 언제든 바꿀 수 있어요. 지금은 기본 내용만 있어도 충분해요."],
    ] as Item[],
    verifyH: "확인하면 이런 점이 좋아요",
    manage: ["내가 직접 관리할 수 있어요", "소개를 고치고 통계를 볼 수 있어요. 내 AI에게 관리를 맡겨도 돼요."] as Item,
    mark: ["내가 만들었다는 표시가 붙어요", "공개 페이지에 「소유자 확인됨」이 나와요. AI가 읽는 정보에도 똑같이 표시돼요."] as Item,
    first: ["MakerIndex 검색에서 더 앞에 나올 수 있어요", "검색어와 맞는 정도가 비슷하면 소유자가 확인된 서비스를 먼저 보여 줘요."] as Item,
    badge: ["배지를 달 수 있어요", "내 사이트나 README에 붙일 배지가 바로 생겨요."] as Item,
    nextH: "이어서 하면 좋아요",
    next: [
      ["배지 달기", "만든 사람이 직접 확인한 서비스라는 것을 방문자에게 보여 줘요. 코드를 복사해서 붙여 넣으면 돼요.", "배지 코드 보기"],
      ["소개 더 채우기", "지원 언어나 무료로 쓸 수 있는 범위까지 적으면 AI가 더 자세히 알려 줄 수 있어요.", "소개 채우기"],
      ["새 버전 내용 자동으로 반영하기", "GitHub 저장소를 연결하면 새 버전을 낼 때마다 카드도 자동으로 바뀌어요.", "연결 방법 보기"],
      ["AI가 내 사이트를 읽을 수 있는지 점검하기", "내 사이트를 AI가 읽을 수 있는지, 보안 설정은 괜찮은지 무료로 점검해요. 고칠 것이 있으면 내 AI에게 줄 문장까지 알려 줘요.", "무료로 점검하기"],
      ["내 AI에서 검색해 보기", "내 AI에 MakerIndex를 연결하고 고객이 물을 법한 말로 물어보세요. 내 카드가 나오는지 직접 확인할 수 있어요.", "연결 방법 보기"],
    ] as [string, string, string][],
    fillH: (n: number) => `아직 비어 있는 항목이 ${n}개 있어요`,
    fillP: (_: number) => "채워 두면 AI가 내 서비스에 관한 질문에 더 많이 답할 수 있어요.",
    fillRepo: (_: number) => "저장소의 makerindex.json에 적어 주세요.",
    fillBtn: (_: number) => "항목 채우기",
    why: {
      install: "「어떻게 설치해요?」라고 물으면 AI가 알려 줄 수 있어요.",
      mcp_url: "AI가 연결 방법을 알려 줄 수 있어요.",
      pricing_note: "얼마인지, 무료로 어디까지 쓸 수 있는지 AI가 알려 줄 수 있어요.",
      languages: "「한국어로도 쓸 수 있어요?」라고 물으면 AI가 답할 수 있어요.",
      alternative_to: "어떤 제품 대신 쓸 수 있는지 AI가 알려 줄 수 있어요.",
    } as Record<string, string>,
  },
};

/** empty: 아직 비어 있는 것이라 「했음」으로 보이는 체크 대신 더하기 표시 */
const cols = (items: Item[], empty = false) => html`<ul class="guide-cols${empty ? " empty" : ""}">${items.map(([h, p]) => html`<li><h3>${h}</h3><p>${p}</p></li>`)}</ul>`;

/** 초안 고치기: 무엇을 적으면 좋은지 */
export const draftGuide = (lang: Lang) => html`<div class="guide"><h3 class="guide-h">${C[lang].draftH}</h3>${cols(C[lang].draft)}</div>`;

/** 소유자 확인 화면: 확인하면 좋은 점. 남이 올린 카드를 넘겨받을 때는 직접 관리부터 */
export function verifyGuide(lang: Lang, claim: boolean) {
  const c = C[lang];
  return html`<section class="card guide"><h2>${c.verifyH}</h2>${cols(claim ? [c.manage, c.mark, c.first] : [c.mark, c.first, c.badge])}</section>`;
}

/** 공개·소유자 확인을 마친 뒤 이어서 할 것 */
export function nextSteps(lang: Lang, slug: string, o: { published: boolean; repo: boolean; url?: string }) {
  const c = C[lang];
  const manage = pathFor(lang, `/dashboard/tools/${slug}`);
  // 배지는 공개된 카드에만, 자동 반영은 저장소로 올린 카드에만 된다(db/publish.ts가 저장소 이름으로 같은 카드를 찾음)
  const rows = [
    { on: o.published, to: `${manage}#badge` },
    { on: true, to: `${manage}#edit` },
    { on: o.repo, to: `${pathFor(lang, "/makers")}#how` },
    // 고객 행동 지도(12/17): 올린 다음 내 사이트 점검과 내 AI에서 검색해 보기로 잇는다
    { on: true, to: `${pathFor(lang, "/makers/check")}${o.url ? `?url=${encodeURIComponent(o.url)}` : ""}` },
    { on: o.published, to: pathFor(lang, "/connect") },
  ].flatMap((r, i) => (r.on ? [{ to: r.to, say: c.next[i]! }] : []));
  return html`<section class="card guide"><h2>${c.nextH}</h2><div class="plist">${rows.map(({ to, say: [h, p, b] }, i) => html`<div class="pitem"><div class="body"><h3>${h}</h3><p>${p}</p></div><a class="btn${i ? "" : " btn-navy"}" href="${to}">${b}</a></div>`)}</div></section>`;
}

/** 카드에서 비어 있으면 AI가 답하지 못하는 칸 */
export function emptyFields(card: Card, verified: boolean): string[] {
  const out: string[] = [];
  if (!card.install && card.kind !== "web") out.push("install");
  if (!card.mcp_url && card.kind === "mcp_server") out.push("mcp_url");
  if (!card.pricing_note && (card.pricing === "freemium" || card.pricing === "paid")) out.push("pricing_note");
  if (!card.languages.length) out.push("languages");
  // 대체 제품은 소유자가 확인된 카드에서만 AI에게 보인다(mcp.ts)
  if (!card.alternative_to.length && verified) out.push("alternative_to");
  return out;
}

/** 서비스 관리: 비어 있는 항목과 채우면 좋은 까닭 */
export function fillGuide(lang: Lang, fields: string[], names: Record<string, string>, repo: boolean) {
  if (!fields.length) return "";
  const c = C[lang];
  return html`<section class="card guide" id="fill"><h2>${c.fillH(fields.length)}</h2><p>${c.fillP(fields.length)}${repo ? ` ${c.fillRepo(fields.length)}` : ""}</p>
${cols(fields.map((f) => [names[f] ?? f, c.why[f] ?? ""]), true)}
${repo ? "" : html`<div class="acts-row"><a class="btn btn-navy" href="#more">${c.fillBtn(fields.length)}</a></div>`}</section>`;
}
