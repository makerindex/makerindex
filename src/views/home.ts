// 첫 화면 (확정 시안 design/mockup-v1/Home.dc.html)
import { html } from "hono/html";
import { KINDS, type PublicTool } from "../db/tools";
import { type Lang, pathFor, t } from "../i18n";
import { page } from "./layout";
import { CLAUDE_LISTING_URL, LISTED_ICON, toolCard } from "./parts";

export function homePage(o: { lang: Lang; baseUrl: string; recent: PublicTool[]; counts: { all: number; verified: number } }) {
  const m = t(o.lang);
  const h = m.home;
  const mcpUrl = `${o.baseUrl}/mcp`;
  const toolsPath = pathFor(o.lang, "/tools");

  const headExtra = html`<div class="wrap hero">
<div style="max-width:820px">
<h1>${h.h1a}<br>${h.h1b}</h1>
<p class="lead">${h.lead}</p>
</div>
<form class="search" role="search" action="${toolsPath}" method="get">
<label class="sr" for="home-q">${h.searchLabel}</label>
<input id="home-q" type="search" name="q" placeholder="${h.searchPlaceholder}" maxlength="200">
<button class="btn btn-pink" type="submit">${h.searchButton}</button>
</form>
<nav class="chips" aria-label="${h.kindsLabel}">
${KINDS.map((k) => html`<a class="chip-dark" href="${toolsPath}?kind=${k}">${m.kind[k]}</a>`)}
</nav>
<p class="counts">${h.counts(o.counts.all, o.counts.verified)}</p>
</div>`;

  const body = html`<div class="stack">
<div class="row">
<section id="connect" class="card-dark" style="flex:999 1 560px;min-width:0;display:flex;flex-direction:column;gap:12px">
<h2 style="font-size:24px;margin:0">${h.connectH}</h2>
<p style="margin:0">${h.connectP}</p>
<div class="conn-way">
<p class="conn-head"><strong>Claude</strong><span class="listed">${LISTED_ICON}${h.listed}</span></p>
<p style="margin:0;font-size:15px">${h.claudeP}</p>
<a class="btn btn-pink" style="align-self:flex-start" href="${CLAUDE_LISTING_URL}" rel="noopener">${h.claudeCta}</a>
</div>
<div class="conn-way">
<p class="conn-head"><strong>${h.otherAi}</strong></p>
<div class="addr">
<code>${mcpUrl}</code>
<button class="btn btn-ghost" type="button" data-copy="${mcpUrl}" data-copied="${h.copied}">${h.copy}</button>
</div>
</div>
<a href="${pathFor(o.lang, "/connect")}" style="font-size:15px">${h.howMore}</a>
</section>
<section class="card" style="flex:1 1 340px;min-width:0;display:flex;flex-direction:column;gap:10px">
<h2 style="font-size:24px;margin:0">${h.makerH}</h2>
<p style="margin:0" class="mut">${h.makerP}</p>
<a class="btn btn-navy" style="align-self:flex-start" href="${pathFor(o.lang, "/makers")}">${h.makerCta}</a>
</section>
</div>

<section style="display:flex;flex-direction:column;gap:14px">
<div class="sec-head"><h2>${h.newH}</h2><a href="${toolsPath}">${h.allTools}</a></div>
${
  o.recent.length
    ? html`<ul class="grid-cards">${o.recent.map((tool) => toolCard(o.lang, tool))}</ul>
<p class="meta" style="margin:0">${h.unverifiedNote}</p>`
    : html`<p class="mut">${h.empty}</p>`
}
</section>

<section class="card" style="display:flex;flex-direction:column;gap:14px">
<h2 style="font-size:24px;margin:0">${h.rulesH}</h2>
<div class="rules">${h.rules.map(([title, text]) => html`<div><strong>${title}</strong><span>${text}</span></div>`)}</div>
<p style="margin:0"><a href="${pathFor(o.lang, "/ranking")}">${m.footer.ranking}</a> · <a href="${pathFor(o.lang, "/free-forever")}">${m.footer.freeForever}</a></p>
</section>
</div>`;

  return page({
    lang: o.lang,
    path: "/",
    baseUrl: o.baseUrl,
    title: h.title,
    description: h.description,
    headExtra,
    body,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "MakerIndex",
      url: `${o.baseUrl}${pathFor(o.lang, "/")}`,
      potentialAction: {
        "@type": "SearchAction",
        target: `${o.baseUrl}${toolsPath}?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  });
}
