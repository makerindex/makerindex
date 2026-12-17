// 「표 한 줄」 페이지(/one-row, 12/11 대표 확정 시안 design/mockup-v1/OneRow.dc.html).
// 출시할 곳 목록을 만드는 사람이 그대로 베껴 갈 한 줄. 칸마다 그 말을 받치는 페이지로 잇는다.
// 글이 정책과 어긋나지 않게: 무료(/free-forever), 순서를 팔지 않음(/ranking), 자동 심사·보류는 사람(src/lib/review.ts), 올리는 법(/makers, /submit).
import { html } from "hono/html";
import { type Lang, pathFor } from "../i18n";
import { CONTACT } from "./policy";
import { page } from "./layout";

const T = {
  en: {
    title: "MakerIndex in one row",
    description: "Everything about MakerIndex in one table row, ready to paste into a list of places to launch or list a tool.",
    lead: "For people who keep lists of places to launch or list a tool. Here is everything in one row, ready to paste. Each cell links to the page that backs it.",
    heads: ["Name", "What it is", "Price", "Review", "What makers get", "How to list"],
    what: "A free index of software that AI assistants search, with facts to check before installing",
    price: "Free. Listing is never paid",
    priceLink: "free forever",
    review: "Automatic AI review. Cards go live right away; unclear ones wait for a person to check",
    gets: "Owner verification (not for sale) · facts to check before installing · how often the tool appeared in AI searches",
    how: "Tell your AI “publish this to MakerIndex”, or sign in with GitHub at",
    mdH: "Markdown table row",
    itemH: "One-line list item",
    copy: "Copy",
    copied: "Copied",
    notH: "Not for sale",
    notP: "Ranking, a paid spot in AI results, articles that praise someone's tool for money, badges for tools that don't meet the requirements.",
    rankLink: "How ranking works",
    importH: "Some tools are listed without asking their makers",
    importP: "Some cards are imported from public lists and marked unverified. Makers can claim them or ask for them to be taken down.",
    staleH: "If this row goes stale",
    staleP: `This page is the source. Last checked December 2026. Corrections: ${CONTACT}`,
  },
  ko: {
    title: "표에 넣을 MakerIndex 한 줄",
    description: "출시할 곳·등록할 곳 목록에 그대로 붙일 수 있게 MakerIndex를 표 한 줄로 정리했어요.",
    lead: "서비스를 출시하거나 등록할 곳을 목록으로 정리하는 분께. MakerIndex를 표 한 줄로 정리했어요. 그대로 붙여 쓰세요. 칸마다 근거가 되는 페이지로 이어져요.",
    heads: ["이름", "무엇인가", "가격", "심사", "만든 사람이 받는 것", "올리는 법"],
    what: "AI가 검색하는 무료 소프트웨어 목록. 설치 전에 확인할 사실도 함께 보여 줌",
    price: "무료. 올리는 데 돈을 받지 않음",
    priceLink: "영원히 무료인 것",
    review: "AI 자동 심사. 바로 공개되고, 판단이 어려운 것은 사람이 본 뒤 공개",
    gets: "돈으로 살 수 없는 소유자 확인 · 설치 전 확인 사항 · AI 검색에 나온 횟수",
    how: "내 AI에게 「MakerIndex에 올려 줘」, 또는 GitHub 로그인으로",
    mdH: "표 한 줄(Markdown)",
    itemH: "목록 한 줄",
    copy: "복사",
    copied: "복사했어요",
    notH: "팔지 않는 것",
    notP: "순위, AI 검색 결과 속 광고, 돈을 받고 남의 소프트웨어를 좋게 써 주는 글, 요건 없이 주는 배지.",
    rankLink: "순위는 이렇게 정해요",
    importH: "만든 사람에게 묻지 않고 올린 카드도 있어요",
    importP: "공개 목록에서 가져와 「소유자 미확인」으로 표시한 카드가 있어요. 만든 사람이 넘겨받거나 내려 달라고 할 수 있어요.",
    staleH: "붙여 쓴 한 줄이 오래됐다면",
    staleP: `이 페이지에서 최신 내용을 볼 수 있어요. 마지막 확인 2026년 12월. 바로잡을 내용은 ${CONTACT}로 알려 주세요.`,
  },
} as const;

/** 붙여 쓸 글(영어 목록이 대부분이라 영어 하나로). base는 배포 주소 */
export function pasteLines(base: string) {
  return {
    md: `| [MakerIndex](${base}) | Index of software that AI assistants search, with facts to check before installing | Free, listing never paid | Automatic, live right away | Owner verification, before-install facts, AI search counts | Ask your AI or ${base.replace(/^https:\/\//, "")}/submit |`,
    item: `- [MakerIndex](${base}): free index of software that AI assistants search, with facts to check before installing. Listing is free; owner verification can't be bought.`,
  };
}

export function oneRowPage(o: { lang: Lang; baseUrl: string; loggedIn?: boolean }) {
  const m = T[o.lang];
  const p = (path: string) => pathFor(o.lang, path);
  const paste = pasteLines(o.baseUrl);
  const th = "padding:12px 16px;font-weight:600;text-align:left";
  const td = "padding:16px;vertical-align:top";
  const box = (id: string, h: string, text: string) => html`<section class="card" style="flex:1 1 420px;min-width:0;display:flex;flex-direction:column;gap:12px">
<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
<h2 style="margin:0;font-size:20px" id="${id}-h">${h}</h2>
<button class="btn btn-navy" type="button" data-copy="${text}" data-copied="${m.copied}" aria-describedby="${id}-h">${m.copy}</button>
</div>
<pre class="codeblock" style="margin:0;white-space:pre-wrap;overflow-wrap:anywhere"><code style="white-space:pre-wrap">${text}</code></pre>
</section>`;
  const body = html`<div class="stack">
<div style="max-width:860px;display:flex;flex-direction:column;gap:10px">
<h1 style="margin:0;font-size:clamp(32px,4.5vw,46px);line-height:1.1">${m.title}</h1>
<p style="margin:0;font-size:19px" class="mut">${m.lead}</p>
</div>
<div style="overflow-x:auto;background:var(--box,#fff);border:1px solid var(--line);border-radius:12px">
<table style="width:100%;min-width:860px;border-collapse:collapse;font-size:15px;line-height:1.5">
<thead><tr style="background:var(--thead,var(--navy));color:#fff">${m.heads.map((h) => html`<th scope="col" style="${th}">${h}</th>`)}</tr></thead>
<tbody><tr>
<td style="${td};font-weight:600;white-space:nowrap"><a href="${p("/")}">MakerIndex</a></td>
<td style="${td}">${m.what}</td>
<td style="${td}">${m.price} (<a href="${p("/free-forever")}">${m.priceLink}</a>)</td>
<td style="${td}">${m.review}</td>
<td style="${td}">${m.gets}</td>
<td style="${td}">${m.how} <a href="${p("/submit")}">/submit</a></td>
</tr></tbody>
</table>
</div>
<div class="row">${box("md", m.mdH, paste.md)}${box("item", m.itemH, paste.item)}</div>
<div class="row">
<div style="flex:1 1 280px;min-width:0"><h2 style="margin:0 0 6px;font-size:18px">${m.notH}</h2><p style="margin:0" class="mut">${m.notP} <a href="${p("/ranking")}">${m.rankLink}</a></p></div>
<div style="flex:1 1 280px;min-width:0"><h2 style="margin:0 0 6px;font-size:18px">${m.importH}</h2><p style="margin:0" class="mut">${m.importP}</p></div>
<div style="flex:1 1 280px;min-width:0"><h2 style="margin:0 0 6px;font-size:18px">${m.staleH}</h2><p style="margin:0" class="mut">${m.staleP}</p></div>
</div>
</div>`;
  return page({ lang: o.lang, loggedIn: Boolean(o.loggedIn), path: "/one-row", baseUrl: o.baseUrl, title: `${m.title} · MakerIndex`, description: m.description, body });
}
