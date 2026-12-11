// 모음 페이지(/collections/{tag})·모음 전체(/collections) — 확정 시안 design/mockup-v1/Collection.dc.html·Collections.dc.html
// 「상황별로 고르기」는 카드에 적힌 사실(주인 확인·가격·오픈소스·OS)로만 나눈다. 누가 더 좋다는 평가는 하지 않는다.
// 시안과 다른 곳: 첫 칸 「휴대폰 알림이 필요하면」 같은 뜻 풀이 대신 「주인 확인·가장 최근 갱신」(사실로만 고르기 위해).
// 12/10 2단계(시안 CollectionAnswer.dc.html): 짧은 답·숫자, 표의 「링크 확인」 칸, 자주 묻는 질문, 도구마다 「근거」 줄, 자세한 기준, 최근 바뀐 점.
import { html } from "hono/html";
import type { AltSummary } from "../db/alternatives";
import { type Collection, type CollectionSummary, GROUPS, type Group, type ToolChange } from "../db/collections";
import type { Platform, PublicTool } from "../db/tools";
import { type Lang, formatDate, pathFor, t } from "../i18n";
import { answerText, changesSection, countsSentence, factsBox, factsFor, faqFor, faqJsonLd, faqSection, latestSentence, linkCell, toolListWithEvidence } from "./answer";
import { page } from "./layout";
import { toolHref } from "./parts";

export const alternativesHref = (lang: Lang, key: string) => pathFor(lang, `/alternatives/${encodeURIComponent(key)}`);

const C = {
  en: {
    crumbTools: "Find tools",
    crumbAll: "Collections",
    h1: (title: string, n: number) => `${title}: ${n} tools`,
    asOf: (d: string) => `As of ${d} · refreshed daily · no tool is listed or ordered for money`,
    picksH: "Pick by situation",
    picksNote: "Grouped only by facts on the cards (price, platforms, open source, owner verified, update date). We do not rate tools.",
    pick: {
      verified: "Owner verified, updated most recently",
      free: "If you don't want to pay",
      oss: "If you want to read the code (open source)",
      os: (os: string) => `On ${os}`,
    },
    cmpH: "Compare at a glance",
    cols: ["Tool", "What it does", "Price", "Platforms", "Open source", "Owner verified", "Link check", "Updated"],
    ansH: "Short answer",
    answer: (d: string, title: string, n: number) => `As of ${d}, the collection “${title}” lists ${n === 1 ? "1 tool" : `${n} tools`} made by independent makers and small teams.`,
    yes: "Yes",
    no: "No",
    cmpNote: "Descriptions are copied from the cards written by the makers (or their AI), in English.",
    allH: "One by one",
    whoFor: "Who it's for:",
    imported: "Card imported from a public list",
    details: "Details",
    howH: "How this collection is made",
    how: [
      ["What gets in:", "public tools whose card is tagged with this topic. Archived tools are left out. A collection appears by itself when 3 or more tools share a topic; the one-line intro above is written by AI and checked automatically."],
      ["Order:", "owner-verified tools first, then the most recently updated. We give no scores or ratings."],
      ["What we check:", "each main link is opened every week, owners prove they own the tool with a DNS record, a file on the site or their GitHub repository, and card text is checked automatically when it is sent."],
      ["Money:", "paying cannot get a tool in or move it up."],
    ] as [string, string][],
    rankLink: "How results are ordered",
    makerH: "Made a tool like these?",
    makerP: "Tell your AI “Publish my tool to MakerIndex” and it joins this collection too. It's free.",
    makerBtn: "How to publish",
    relH: "Similar collections and alternatives",
    altChip: (name: string) => `Alternatives to ${name}`,
    allLink: "All collections",
    indexTitle: "Collections by topic",
    indexLead: "Tools grouped by what you want to do. A collection appears by itself when 3 or more public tools share a topic, and it is refreshed every day.",
    cardMeta: (n: number, v: number, d: string) => `${n} tools · ${v} owner verified · ${d}`,
    none: "No collections yet. They appear as tools are published.",
    notFound: "Looking for something else? Describe what you want to do in Find tools.",
    groups: { computer: "Computer and tasks", dev: "Development", ai: "AI", web: "Web and sites", media: "Media and design", productivity: "Productivity", other: "Other" } as Record<Group, string>,
  },
  ko: {
    crumbTools: "도구 찾기",
    crumbAll: "모음",
    h1: (title: string, n: number) => `${title} ${n}개`,
    asOf: (d: string) => `${d} 기준 · 매일 새로 고침 · 돈 받고 넣거나 순서를 바꾼 도구는 없어요`,
    picksH: "상황별로 고르기",
    picksNote: "카드에 적힌 사실(가격·OS·오픈소스·주인 확인·갱신일)로만 나눠요. 누가 더 좋다는 평가는 하지 않아요.",
    pick: {
      verified: "주인 확인·가장 최근 갱신",
      free: "돈을 안 쓰려면",
      oss: "코드를 직접 보고 싶으면 (오픈소스)",
      os: (os: string) => `${os}에서`,
    },
    cmpH: "한눈에 비교",
    cols: ["도구", "하는 일", "가격", "OS", "오픈소스", "주인 확인", "링크 확인", "갱신"],
    ansH: "짧은 답",
    answer: (d: string, title: string, n: number) => `${d} 기준, 개인과 작은 팀이 만든 도구를 모은 「${title}」 모음에는 도구가 ${n}개 있어요.`,
    yes: "예",
    no: "아니요",
    cmpNote: "표의 설명은 만든 사람(또는 그 사람의 AI)이 쓴 카드를 그대로 옮겼어요. 영어 원문이에요.",
    allH: "하나씩 보기",
    whoFor: "이런 분께:",
    imported: "공개 목록에서 가져온 카드",
    details: "자세히",
    howH: "이 모음은 이렇게 만들어져요",
    how: [
      ["넣는 기준:", "카드 태그가 이 주제인 공개 도구. 보관된 도구는 빼요. 같은 주제가 3개 이상이면 모음이 저절로 생기고, 위 소개 한 줄은 AI가 쓰고 자동 검수를 거쳐요."],
      ["순서:", "주인 확인된 도구 먼저, 그다음 최근에 갱신된 순서. 우리가 매기는 점수나 평가는 없어요."],
      ["확인하는 것:", "대표 링크는 주마다 열어 보고, 주인 확인은 DNS 기록·사이트의 확인 파일·GitHub 저장소로, 카드 글은 올라올 때 자동 검수해요."],
      ["돈:", "돈을 내도 들어가거나 위로 갈 수 없어요."],
    ] as [string, string][],
    rankLink: "순서 정하는 법",
    makerH: "이런 도구를 만들었나요?",
    makerP: "내 AI에게 「MakerIndex에 올려 줘」라고 하면 이 모음에도 들어가요. 무료예요.",
    makerBtn: "올리는 법 보기",
    relH: "비슷한 모음 · 대신 쓸 도구",
    altChip: (name: string) => `${name} 대신`,
    allLink: "모음 전체 보기",
    indexTitle: "주제별 모음",
    indexLead: "하려는 일로 묶은 도구 모음이에요. 같은 주제의 공개 도구가 3개 이상이면 자동으로 생기고, 매일 새로 고쳐요.",
    cardMeta: (n: number, v: number, d: string) => `${n}개 · 주인 확인 ${v} · ${d}`,
    none: "아직 모음이 없어요. 도구가 쌓이면 저절로 생겨요.",
    notFound: "찾는 주제가 없나요? 도구 찾기에서 하려는 일을 적어 보세요.",
    groups: { computer: "컴퓨터·작업 관리", dev: "개발", ai: "AI", web: "웹·사이트 운영", media: "미디어·디자인", productivity: "일 정리", other: "그 밖의 것" } as Record<Group, string>,
  },
};

const titleOf = (lang: Lang, c: CollectionSummary) => (lang === "ko" ? c.title_ko : c.title_en);
const introOf = (lang: Lang, c: CollectionSummary) => (lang === "ko" ? c.intro_ko : c.intro_en);
export const collectionHref = (lang: Lang, tag: string) => pathFor(lang, `/collections/${encodeURIComponent(tag)}`);

const PICK_OS: Platform[] = ["macos", "linux", "windows", "web", "android", "ios"];

/** 사실로만 고르는 「상황별로 고르기」(최대 4칸, 같은 도구는 한 번만) */
export function picksFor(tools: PublicTool[]): { key: "verified" | "free" | "oss" | "os"; os?: Platform; tool: PublicTool }[] {
  const used = new Set<string>();
  const out: { key: "verified" | "free" | "oss" | "os"; os?: Platform; tool: PublicTool }[] = [];
  const take = (key: "verified" | "free" | "oss" | "os", test: (x: PublicTool) => boolean, os?: Platform) => {
    if (out.length >= 4) return;
    const tool = tools.find((x) => test(x) && !used.has(x.slug));
    if (!tool) return;
    used.add(tool.slug);
    out.push({ key, os, tool });
  };
  take("verified", (x) => x.ownership === "verified");
  take("free", (x) => x.pricing === "free");
  take("oss", (x) => x.open_source);
  for (const os of PICK_OS) {
    const some = tools.filter((x) => x.platforms.includes(os));
    if (some.length && some.length < tools.length) take("os", (x) => x.platforms.includes(os), os);
  }
  return out;
}

export function collectionPage(o: {
  lang: Lang;
  baseUrl: string;
  coll: Collection;
  related: CollectionSummary[];
  verified?: Record<string, string>;
  changes?: ToolChange[];
  alternatives?: AltSummary[];
}) {
  const m = t(o.lang);
  const c = C[o.lang];
  const k = o.coll;
  const title = titleOf(o.lang, k);
  const h1 = c.h1(title, k.count);
  const date = formatDate(o.lang, new Date().toISOString());
  const os = (x: PublicTool) => x.platforms.map((p) => m.platform[p] ?? p).join(" · ") || "–";
  const brief = (x: PublicTool) => [m.kind[x.kind], os(x), x.pricing !== "unknown" ? m.pricing[x.pricing] : "", x.ownership === "verified" ? m.badge.verified : ""].filter(Boolean).join(" · ");
  const picks = picksFor(k.tools);
  const facts = factsFor(k.tools);
  const faqs = faqFor(o.lang, k.tools);
  const a = answerText(o.lang);

  const headExtra = html`<div class="wrap coll-head">
<div class="crumb"><a href="${pathFor(o.lang, "/tools")}">${c.crumbTools}</a> / <a href="${pathFor(o.lang, "/collections")}">${c.crumbAll}</a> / ${title}</div>
<h1>${h1}</h1>
<p class="lead">${introOf(o.lang, k)}</p>
<p class="asof">${c.asOf(date)}</p>
</div>`;

  const body = html`<div class="stack">
<section class="ans" aria-labelledby="h-ans">
<h2 id="h-ans">${c.ansH}</h2>
<p class="ans-p">${c.answer(date, title, k.count)}${countsSentence(o.lang, facts)}${latestSentence(o.lang, facts)}</p>
${factsBox(o.lang, facts)}
<p class="tiny mut" style="margin:0">${a.factsNote}</p>
</section>

${picks.length
    ? html`<section class="card" aria-labelledby="h-pick">
<div class="sec-row"><h2 id="h-pick">${c.picksH}</h2><span class="small mut">${c.picksNote}</span></div>
<div class="picks">${picks.map(
        (p) => html`<div class="pick"><span class="lab">${p.key === "os" ? c.pick.os(m.platform[p.os!] ?? p.os!) : c.pick[p.key]}</span><a href="${toolHref(o.lang, p.tool.slug)}"><strong>${p.tool.name}</strong></a><span class="tiny mut">${brief(p.tool)}</span></div>`,
      )}</div>
</section>`
    : ""}

<section class="card" aria-labelledby="h-cmp">
<h2 id="h-cmp">${c.cmpH}</h2>
<div class="tbl-wrap"><table class="tbl">
<thead><tr>${c.cols.map((h) => html`<th scope="col">${h}</th>`)}</tr></thead>
<tbody>${k.tools.map(
    (x) => html`<tr><th scope="row"><a href="${toolHref(o.lang, x.slug)}">${x.name}</a></th><td lang="en">${x.tagline}</td><td>${x.pricing !== "unknown" ? m.pricing[x.pricing] : "–"}</td><td>${os(x)}</td>
<td>${x.open_source ? (x.license ? `${c.yes} (${x.license})` : c.yes) : c.no}</td><td>${x.ownership === "verified" ? c.yes : c.no}</td><td class="nowrap">${linkCell(o.lang, x)}</td><td class="nowrap">${formatDate(o.lang, x.updated_at)}</td></tr>`,
  )}</tbody></table></div>
<p class="tiny mut" style="margin:0">${c.cmpNote}</p>
</section>

${faqSection(o.lang, faqs)}

<section aria-labelledby="h-all" class="stack-s">
<h2 id="h-all" style="margin:0">${c.allH}</h2>
${toolListWithEvidence(o.lang, k.tools, o.verified ?? {}, { whoFor: c.whoFor, details: c.details })}
</section>

<div class="row">
<section class="card" style="flex:1 1 460px;min-width:0" aria-labelledby="h-how">
<h2 id="h-how">${c.howH}</h2>
<ul class="how-list">${c.how.map(([b, x], i) => html`<li><strong>${b}</strong> ${x}${i === 1 ? html` <a href="${pathFor(o.lang, "/ranking")}">${c.rankLink}</a>` : ""}</li>`)}</ul>
</section>
${changesSection(o.lang, o.changes ?? [])}
</div>

<section class="card maker-card" aria-labelledby="h-mk">
<h2 id="h-mk">${c.makerH}</h2>
<p>${c.makerP}</p>
<div><a class="btn btn-pink" href="${pathFor(o.lang, "/makers")}">${c.makerBtn}</a></div>
</section>

<section aria-labelledby="h-rel" class="stack-s">
<h2 id="h-rel" style="margin:0;font-size:20px">${c.relH}</h2>
<div class="chips">${o.related.map((r) => html`<a class="chip" href="${collectionHref(o.lang, r.tag)}">${titleOf(o.lang, r)} ${r.count}</a>`)}${(o.alternatives ?? []).map(
    (x) => html`<a class="chip" href="${alternativesHref(o.lang, x.key)}">${c.altChip(x.name)} ${x.count}</a>`,
  )}<a class="chip chip-strong" href="${pathFor(o.lang, "/collections")}">${c.allLink}</a></div>
</section>
</div>`;

  const url = `${o.baseUrl}${collectionHref(o.lang, k.tag)}`;
  const list = {
    "@type": "ItemList",
    name: h1,
    description: introOf(o.lang, k),
    url,
    dateModified: k.updated_at,
    numberOfItems: k.count,
    itemListElement: k.tools.map((x, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${o.baseUrl}${toolHref(o.lang, x.slug)}`,
      name: x.name,
    })),
  };
  return page({
    lang: o.lang,
    path: `/collections/${k.tag}`,
    baseUrl: o.baseUrl,
    title: `${h1} · MakerIndex`,
    description: introOf(o.lang, k),
    nav: "find",
    headExtra,
    body,
    jsonLd: faqs.length ? { "@context": "https://schema.org", "@graph": [list, faqJsonLd(faqs)] } : { "@context": "https://schema.org", ...list },
  });
}

export function collectionsIndexPage(o: { lang: Lang; baseUrl: string; list: CollectionSummary[] }) {
  const c = C[o.lang];
  const headExtra = html`<div class="wrap coll-head">
<div class="crumb"><a href="${pathFor(o.lang, "/tools")}">${c.crumbTools}</a> / ${c.crumbAll}</div>
<h1>${c.indexTitle}</h1>
<p class="lead">${c.indexLead}</p>
</div>`;
  const groups = GROUPS.map((g) => ({ g, items: o.list.filter((x) => x.grp === g) })).filter((x) => x.items.length);
  const body = html`<div class="stack">
${groups.length
    ? groups.map(
        ({ g, items }) => html`<section class="stack-s" aria-labelledby="g-${g}">
<h2 id="g-${g}" style="margin:0">${c.groups[g]}</h2>
<div class="coll-grid">${items.map(
          (x) => html`<a class="coll-card" href="${collectionHref(o.lang, x.tag)}"><h3>${titleOf(o.lang, x)}</h3><p>${introOf(o.lang, x)}</p><span class="tiny mut">${c.cardMeta(x.count, x.verified, formatDate(o.lang, x.updated_at))}</span></a>`,
        )}</div>
</section>`,
      )
    : html`<p class="mut">${c.none}</p>`}
<p class="small mut" style="margin:0">${c.notFound} <a href="${pathFor(o.lang, "/tools")}">${c.crumbTools}</a></p>
</div>`;
  return page({ lang: o.lang, path: "/collections", baseUrl: o.baseUrl, title: `${c.indexTitle} · MakerIndex`, description: c.indexLead, nav: "find", headExtra, body });
}

/** 도구 페이지 아래: 「이 도구가 들어간 모음」 */
export function toolCollectionsBox(lang: Lang, list: CollectionSummary[]) {
  if (!list.length) return "";
  return html`<section class="card" aria-labelledby="h-incoll"><h2 id="h-incoll">${lang === "ko" ? "이 도구가 들어간 모음" : "Collections with this tool"}</h2>
<div class="chips">${list.map((r) => html`<a class="chip" href="${collectionHref(lang, r.tag)}">${titleOf(lang, r)} ${r.count}</a>`)}</div></section>`;
}
