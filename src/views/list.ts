// 도구 목록·검색 (확정 시안 design/mockup-v1/Tools.dc.html). 스크립트 없이 GET 양식으로 거른다.
import { html } from "hono/html";
import { KINDS, PLATFORMS, PRICINGS, type Kind, type Platform, type Pricing, type PublicTool } from "../db/tools";
import { type Lang, pathFor, t } from "../i18n";
import { page } from "./layout";
import { resultItem } from "./parts";

export interface ListFilters {
  q: string;
  kinds: Kind[];
  pricings: Pricing[];
  platform: Platform | null;
  verifiedOnly: boolean;
  openSourceOnly: boolean;
  /** 「보관된 도구도 보기」(PLAN.md 21장) */
  includeArchived: boolean;
  page: number;
}

export const PAGE_SIZE = 20;

export function filtersToQuery(f: ListFilters, overrides: Partial<ListFilters> = {}): string {
  const v = { ...f, ...overrides };
  const p = new URLSearchParams();
  if (v.q) p.set("q", v.q);
  for (const k of v.kinds) p.append("kind", k);
  for (const k of v.pricings) p.append("pricing", k);
  if (v.platform) p.set("os", v.platform);
  if (v.verifiedOnly) p.set("verified", "1");
  if (v.openSourceOnly) p.set("oss", "1");
  if (v.includeArchived) p.set("archived", "1");
  if (v.page > 1) p.set("page", String(v.page));
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function listPage(o: { lang: Lang; baseUrl: string; filters: ListFilters; tools: PublicTool[]; total: number }) {
  const m = t(o.lang);
  const L = m.list;
  const f = o.filters;
  const base = pathFor(o.lang, "/tools");
  const checked = (on: boolean) => (on ? "checked" : "");
  const heading = f.q ? L.resultsFor(f.q, o.total) : L.allResults(o.total);

  // 켜 둔 거르기마다 「풀기」 링크
  const active: { label: string; href: string }[] = [
    ...f.kinds.map((k) => ({ label: m.kind[k], href: base + filtersToQuery(f, { kinds: f.kinds.filter((x) => x !== k), page: 1 }) })),
    ...f.pricings.map((k) => ({ label: m.pricing[k], href: base + filtersToQuery(f, { pricings: f.pricings.filter((x) => x !== k), page: 1 }) })),
    ...(f.platform ? [{ label: m.platform[f.platform], href: base + filtersToQuery(f, { platform: null, page: 1 }) }] : []),
    ...(f.verifiedOnly ? [{ label: L.verifiedOnly, href: base + filtersToQuery(f, { verifiedOnly: false, page: 1 }) }] : []),
    ...(f.openSourceOnly ? [{ label: L.ossOnly, href: base + filtersToQuery(f, { openSourceOnly: false, page: 1 }) }] : []),
    ...(f.includeArchived ? [{ label: L.archivedToo, href: base + filtersToQuery(f, { includeArchived: false, page: 1 }) }] : []),
  ];
  const hasMore = f.page * PAGE_SIZE < o.total;

  const headExtra = html`<div class="wrap" style="padding:8px 0 28px">
<form class="search" role="search" action="${base}" method="get" style="max-width:none">
<label class="sr" for="tools-q">${m.home.searchLabel}</label>
<input id="tools-q" type="search" name="q" value="${f.q}" placeholder="${m.home.searchPlaceholder}" maxlength="200">
<button class="btn btn-pink" type="submit">${m.home.searchButton}</button>
</form>
</div>`;

  const body = html`<div class="results-layout">
<form class="card filters" action="${base}" method="get" aria-label="${L.filters}">
<input type="hidden" name="q" value="${f.q}">
<div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px">
<h2>${L.filters}</h2><a class="small" href="${base}${f.q ? `?q=${encodeURIComponent(f.q)}` : ""}">${L.clearAll}</a>
</div>
<fieldset><legend>${L.kind}</legend>
${KINDS.map((k) => html`<label class="check"><input type="checkbox" name="kind" value="${k}" ${checked(f.kinds.includes(k))}>${m.kind[k]}</label>`)}
</fieldset>
<fieldset><legend>${L.pricing}</legend>
${PRICINGS.filter((p) => p !== "unknown").map(
  (p) => html`<label class="check"><input type="checkbox" name="pricing" value="${p}" ${checked(f.pricings.includes(p))}>${m.pricing[p]}</label>`,
)}
</fieldset>
<div style="display:flex;flex-direction:column;gap:6px">
<label class="lbl" for="tools-os">${L.os}</label>
<select id="tools-os" name="os">
<option value="">${L.any}</option>
${PLATFORMS.map((p) => html`<option value="${p}" ${f.platform === p ? "selected" : ""}>${m.platform[p]}</option>`)}
</select>
</div>
<div class="split" style="display:flex;flex-direction:column;gap:6px">
<label class="check"><input type="checkbox" name="verified" value="1" ${checked(f.verifiedOnly)}>${L.verifiedOnly}</label>
<label class="check"><input type="checkbox" name="oss" value="1" ${checked(f.openSourceOnly)}>${L.ossOnly}</label>
</div>
<div class="split" style="display:flex;flex-direction:column;gap:4px">
<label class="check"><input type="checkbox" name="archived" value="1" ${checked(f.includeArchived)}>${L.archivedToo}</label>
<p class="tiny mut" style="margin:0 0 0 26px">${L.archivedHint} <a href="${pathFor(o.lang, "/ranking")}#archive">${L.criteria}</a></p>
</div>
<button class="btn btn-navy" type="submit">${L.apply}</button>
</form>

<section class="results" aria-label="${heading}">
<div class="sec-head">
<h1>${heading}</h1>
<p class="small mut" style="margin:0">${L.order}${f.includeArchived ? "" : ` ${L.archivedLeftOut}`} <a href="${pathFor(o.lang, "/ranking")}">${L.orderLink}</a> · <a href="${pathFor(o.lang, "/collections")}">${o.lang === "ko" ? "주제별 모음" : "Collections by topic"}</a></p>
</div>
${
  active.length
    ? html`<div class="chips">${active.map((a) => html`<a class="fchip" href="${a.href}" aria-label="${L.remove(a.label)}">${a.label} ×</a>`)}</div>`
    : ""
}
${
  o.tools.length
    ? html`<ol class="rlist" start="${(f.page - 1) * PAGE_SIZE + 1}">${o.tools.map((tool) => resultItem(o.lang, tool))}</ol>
${hasMore ? html`<div><a class="btn" href="${base}${filtersToQuery(f, { page: f.page + 1 })}" rel="next">${L.more}</a></div>` : ""}`
    : html`<div class="card" style="display:flex;flex-direction:column;gap:12px">
<h2 style="margin:0">${L.noneH}</h2>
<ul style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:4px" class="mut">${L.noneTips.map((tip) => html`<li>${tip}</li>`)}</ul>
<p style="margin:0" class="mut">${L.noneMaker} <a href="${pathFor(o.lang, "/makers")}">${L.noneMakerLink}</a></p>
</div>`
}
<section class="card-dark band">
<p>${L.aiH}</p>
<a class="btn" style="font-weight:600" href="${pathFor(o.lang, "/connect")}">${L.aiLink}</a>
</section>
</section>
</div>`;

  const filtered = Boolean(f.q || active.length || f.page > 1);
  return page({
    lang: o.lang,
    path: "/tools",
    baseUrl: o.baseUrl,
    title: `${f.q ? `${f.q} · ` : ""}${L.title} · MakerIndex`,
    description: L.description,
    nav: "find",
    headExtra,
    body,
    // 검색 결과·거른 목록은 검색엔진에 올리지 않는다(같은 내용이 끝없이 생기므로)
    noindex: filtered,
  });
}
