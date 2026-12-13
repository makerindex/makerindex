// 「X 대신 쓸 작은 도구」(/alternatives/{key}) — 확정 시안 design/mockup-v1/Alternatives.dc.html
// 그 제품(X)을 설명하거나 평가하지 않는다. 관계없음을 밝히고, 만든 사람이 쓴 카드 사실만 보여 준다.
// 시안과 다른 곳: 표의 「만든 사람이 말하는 다른 점」은 카드에 따로 칸이 없어 「하는 일」(카드 한 줄 설명)으로 둔다.
import { html } from "hono/html";
import type { AltPage, AltSummary } from "../db/alternatives";
import type { CollectionSummary, ToolChange } from "../db/collections";
import type { PublicTool } from "../db/tools";
import { type Lang, formatDate, pathFor, t } from "../i18n";
import { answerText, changesSection, countsSentence, factsBox, factsFor, faqFor, faqJsonLd, faqSection, linkCell, toolListWithEvidence } from "./answer";
import { alternativesHref, collectionHref } from "./collections";
import { page } from "./layout";
import { toolHref } from "./parts";

const C = {
  en: {
    crumbTools: "Find tools",
    crumbAlt: "Alternatives",
    h1: (name: string, n: number) => `Alternatives to ${name}: ${n} small tools`,
    lead: (name: string) => `Tools whose makers wrote on their card that they can replace ${name}. Made by independent makers and small teams.`,
    asOf: (d: string) => `As of ${d} · refreshed daily · no tool is listed or ordered for money`,
    ansH: "Short answer",
    answer: (d: string, name: string, n: number) => `As of ${d}, ${n === 1 ? "1 tool's maker says" : `the makers of ${n} tools say`} it can replace ${name}. All of them are verified by their owners.`,
    note: (name: string) => `MakerIndex is not affiliated with ${name}. We do not describe or rate it. Everything below comes from the cards written by each tool's maker. If the use of this name is a problem,`,
    noteLink: "send a removal request",
    cmpH: "Compare at a glance",
    cols: ["Tool", "What it does", "Price", "Platforms", "Open source", "Link check", "Updated"],
    yes: "Yes",
    no: "No",
    cmpNote: "Descriptions are copied from the cards written by the makers, in English. Order: owner-verified tools first, then the most recently updated.",
    allH: "One by one",
    whoFor: "Who it's for:",
    details: "Details",
    howH: "How this page is made",
    how: (name: string) =>
      [
        ["What gets in:", `public tools whose card lists ${name} under “can replace”. The page appears by itself when 3 or more tools name the same product.`],
        ["Owner verified only:", "the “can replace” field counts only for tools whose owner is verified, so a famous name cannot be borrowed just for exposure."],
        ["Automatic review:", "if a listed product does not match what the tool does, the card waits for a person to look before it is shown."],
        ["Money:", "paying cannot get a tool in or move it up."],
      ] as [string, string][],
    makerH: "Made a tool like these?",
    makerP: (name: string) => `Tell your AI “Add ${name} to can-replace on my MakerIndex card.” Owner verification comes first.`,
    makerBtn: "How to publish",
    relH: "Collections with these tools · other alternatives",
    altChip: (name: string) => `Alternatives to ${name}`,
  },
  ko: {
    crumbTools: "도구 찾기",
    crumbAlt: "대신 쓸 도구",
    h1: (name: string, n: number) => `${name} 대신 쓸 수 있는 개인 개발자의 도구 ${n}개`,
    lead: (name: string) => `만든 사람이 카드에 「${name} 대신 쓸 수 있다」고 적은 도구들이에요. 개인과 작은 팀이 만들었어요.`,
    asOf: (d: string) => `${d} 기준 · 매일 업데이트 · 돈 받고 넣거나 순서를 바꾼 도구는 없어요`,
    ansH: "짧은 답",
    answer: (d: string, name: string, n: number) => `${d} 기준, 만든 사람이 ${name} 대신 쓸 수 있다고 적은 도구는 ${n}개예요. 모두 소유자가 직접 확인했어요.`,
    note: (name: string) => `MakerIndex는 ${name} 쪽과 관계가 없어요. 그 제품을 설명하거나 평가하지 않아요. 아래 내용은 모두 각 도구를 만든 사람이 쓴 카드에서 옮겼어요. 이름 사용에 문제가 있으면`,
    noteLink: "게시 중단 요청을 보내 주세요",
    cmpH: "한눈에 비교",
    cols: ["도구", "하는 일", "가격", "OS", "오픈소스", "링크 확인", "갱신"],
    yes: "예",
    no: "아니요",
    cmpNote: "표의 설명은 만든 사람이 쓴 카드를 그대로 옮긴 영어 원문이에요. 순서는 소유자 확인된 도구 먼저, 그다음 최근에 갱신된 순서예요.",
    allH: "하나씩 보기",
    whoFor: "이런 분께:",
    details: "자세히",
    howH: "이 페이지는 이렇게 만들어져요",
    how: (name: string) =>
      [
        ["넣는 기준:", `카드의 「대신할 수 있는 제품」 칸에 이 이름을 적은 공개 도구. 같은 이름이 3개 이상 모이면 페이지가 자동으로 생겨요.`],
        ["소유자 확인된 도구만:", "이 칸은 소유자 확인된 도구의 것만 쓰여요. 유명한 이름을 끌어다 노출만 늘리는 걸 막으려고요."],
        ["자동 검수:", "적은 이름이 도구가 하는 일과 맞지 않으면 사람이 확인할 때까지 공개되지 않아요."],
        ["돈:", "돈을 내도 들어가거나 위로 갈 수 없어요."],
      ] as [string, string][],
    makerH: "이런 도구를 만들었나요?",
    makerP: (name: string) => `내 AI에게 「MakerIndex 카드에 ${name} 대신 쓸 수 있다고 적어 줘」라고 하면 돼요. 소유자 확인이 먼저 필요해요.`,
    makerBtn: "올리는 법 보기",
    relH: "이 도구들이 들어간 모음 · 다른 「대신 쓸 도구」",
    altChip: (name: string) => `${name} 대신`,
  },
};

export function alternativesPage(o: {
  lang: Lang;
  baseUrl: string;
  alt: AltPage;
  verified: Record<string, string>;
  changes: ToolChange[];
  collections: CollectionSummary[];
  others: AltSummary[];
}) {
  const m = t(o.lang);
  const c = C[o.lang];
  const a = answerText(o.lang);
  const k = o.alt;
  const h1 = c.h1(k.name, k.count);
  const date = formatDate(o.lang, new Date().toISOString());
  const os = (x: PublicTool) => x.platforms.map((p) => m.platform[p] ?? p).join(" · ") || "–";
  const facts = factsFor(k.tools);
  const faqs = faqFor(o.lang, k.tools).filter((f) => f.q !== a.q.verified);

  const headExtra = html`<div class="wrap coll-head">
<div class="crumb"><a href="${pathFor(o.lang, "/tools")}">${c.crumbTools}</a> / ${c.crumbAlt} / ${k.name}</div>
<h1>${h1}</h1>
<p class="lead">${c.lead(k.name)}</p>
<p class="asof">${c.asOf(date)}</p>
</div>`;

  const body = html`<div class="stack">
<section class="ans" aria-labelledby="h-ans">
<h2 id="h-ans">${c.ansH}</h2>
<p class="ans-p">${c.answer(date, k.name, k.count)}${countsSentence(o.lang, facts, { skipVerified: true })}</p>
${factsBox(o.lang, facts)}
<p class="tiny mut" style="margin:0">${a.factsNote}</p>
</section>

<p class="alt-note">${c.note(k.name)} <a href="${pathFor(o.lang, "/takedown")}">${c.noteLink}</a>.</p>

<section class="card" aria-labelledby="h-cmp">
<h2 id="h-cmp">${c.cmpH}</h2>
<div class="tbl-wrap"><table class="tbl">
<thead><tr>${c.cols.map((h) => html`<th scope="col">${h}</th>`)}</tr></thead>
<tbody>${k.tools.map(
    (x) => html`<tr><th scope="row"><a href="${toolHref(o.lang, x.slug)}">${x.name}</a></th><td lang="en">${x.tagline}</td><td>${x.pricing !== "unknown" ? m.pricing[x.pricing] : "–"}</td><td>${os(x)}</td>
<td>${x.open_source ? (x.license ? `${c.yes} (${x.license})` : c.yes) : c.no}</td><td class="nowrap">${linkCell(o.lang, x)}</td><td class="nowrap">${formatDate(o.lang, x.updated_at)}</td></tr>`,
  )}</tbody></table></div>
<p class="tiny mut" style="margin:0">${c.cmpNote}</p>
</section>

${faqSection(o.lang, faqs)}

<section aria-labelledby="h-all" class="stack-s">
<h2 id="h-all" style="margin:0">${c.allH}</h2>
${toolListWithEvidence(o.lang, k.tools, o.verified, { whoFor: c.whoFor, details: c.details })}
</section>

<div class="row">
<section class="card" style="flex:1 1 460px;min-width:0" aria-labelledby="h-how">
<h2 id="h-how">${c.howH}</h2>
<ul class="how-list">${c.how(k.name).map(([b, x]) => html`<li><strong>${b}</strong> ${x}</li>`)}</ul>
</section>
${changesSection(o.lang, o.changes)}
</div>

<section class="card maker-card" aria-labelledby="h-mk">
<h2 id="h-mk">${c.makerH}</h2>
<p>${c.makerP(k.name)}</p>
<div><a class="btn btn-pink" href="${pathFor(o.lang, "/makers")}">${c.makerBtn}</a></div>
</section>

${o.collections.length || o.others.length
    ? html`<section aria-labelledby="h-rel" class="stack-s">
<h2 id="h-rel" style="margin:0;font-size:20px">${c.relH}</h2>
<div class="chips">${o.collections.map((r) => html`<a class="chip" href="${collectionHref(o.lang, r.tag)}">${o.lang === "ko" ? r.title_ko : r.title_en} ${r.count}</a>`)}${o.others.map(
        (x) => html`<a class="chip" href="${alternativesHref(o.lang, x.key)}">${c.altChip(x.name)} ${x.count}</a>`,
      )}</div>
</section>`
    : ""}
</div>`;

  const url = `${o.baseUrl}${alternativesHref(o.lang, k.key)}`;
  const list = {
    "@type": "ItemList",
    name: h1,
    description: c.lead(k.name),
    url,
    dateModified: k.updated_at,
    numberOfItems: k.count,
    itemListElement: k.tools.map((x, i) => ({ "@type": "ListItem", position: i + 1, url: `${o.baseUrl}${toolHref(o.lang, x.slug)}`, name: x.name })),
  };
  return page({
    lang: o.lang,
    path: `/alternatives/${k.key}`,
    baseUrl: o.baseUrl,
    title: `${h1} · MakerIndex`,
    description: c.lead(k.name),
    nav: "find",
    headExtra,
    body,
    jsonLd: faqs.length ? { "@context": "https://schema.org", "@graph": [list, faqJsonLd(faqs)] } : { "@context": "https://schema.org", ...list },
  });
}

/** 같은 이름을 적은 주인 확인 도구가 1~2개뿐일 때: 페이지를 열지 않았다고 알린다(404, 검색 엔진에 내보내지 않음) */
export function alternativesTooFewPage(o: { lang: Lang; baseUrl: string; key: string; name: string; count: number }) {
  const ko = o.lang === "ko";
  const title = ko ? `${o.name} 대신 쓸 도구` : `Alternatives to ${o.name}`;
  const body = html`<section class="card" aria-labelledby="h-few">
<h2 id="h-few">${ko ? `아직 ${o.count}개뿐이라 페이지를 열지 않았어요` : `Only ${o.count} so far, so this page is not open yet`}</h2>
<p style="margin:0">${ko
    ? "3개 이상 모이면 이 주소에 페이지가 생겨요. 그 전에는 검색 엔진에 알리지 않고, 사이트맵에도 넣지 않아요. 얇은 페이지를 많이 만들면 오히려 신뢰가 떨어지기 때문이에요."
    : "The page opens at this address once 3 or more tools name this product. Until then it is not sent to search engines or put in the sitemap, because many thin pages make a site less trustworthy."}</p>
<div><a class="btn" href="${pathFor(o.lang, "/tools")}?q=${encodeURIComponent(o.name)}">${ko ? "비슷한 도구 검색하기" : "Search for similar tools"}</a></div>
</section>`;
  return page({ lang: o.lang, path: `/alternatives/${o.key}`, baseUrl: o.baseUrl, title: `${title} · MakerIndex`, description: title, nav: "find", body, noindex: true });
}
