// 공개 도구 페이지 (확정 시안 design/mockup-v1/Main.dc.html)
import { html } from "hono/html";
import type { CollectionSummary } from "../db/collections";
import { toolCollectionsBox } from "./collections";
import type { PublicTool } from "../db/tools";
import { type Lang, formatDate, pathFor, t } from "../i18n";
import { page } from "./layout";
import { CHECK_ICON, cautionBadges, isAiSummary } from "./parts";
import type { AltSummary } from "../db/alternatives";
import { toolAnswerBox, toolAnswerQuestion, toolAnswerText } from "./tool-answer";
import { beforeInstallBox } from "./before-install";

const LANG_NAMES: Record<string, string> = { en: "English", ko: "한국어", ja: "日本語", zh: "中文", es: "Español", de: "Deutsch", fr: "Français", pt: "Português" };

/** 빈 줄로 나눈 문단. 글은 남이 쓴 것이라 그대로 글자로만 보여 준다(HTML로 해석하지 않음) */
function paragraphs(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => html`<p lang="en">${p}</p>`);
}

/** 「살아 있음 신호」의 바깥 숫자 줄(PLAN.md 22장 4번): 공개된 숫자를 그대로, 출처 링크와 함께. 최근 90일 안에 커밋이 있으면 초록 */
function outsideRows(lang: Lang, tool: PublicTool) {
  const A = t(lang).tool.alive;
  const o = tool.outside;
  if (!o) return "";
  const num = (n: number) => n.toLocaleString(lang === "ko" ? "ko-KR" : "en-US");
  const ago = (iso: string | null) => {
    if (!iso) return null;
    const d = Math.floor((Date.now() - new Date(iso).getTime()) / 864e5);
    if (!(d >= 0)) return null;
    return d < 1 ? A.ago.today : d < 30 ? A.ago.days(d) : d < 730 ? A.ago.months(Math.max(1, Math.floor(d / 30.4))) : A.ago.years(Math.floor(d / 365));
  };
  const fresh = o.github?.last_push ? Date.now() - new Date(o.github.last_push).getTime() <= 90 * 864e5 : false;
  const reg = o.package?.registry === "pypi" ? "PyPI" : "npm";
  return html`${o.github ? html`<li><span class="dot ${fresh ? "dot-ok" : "dot-mid"}"></span><span>${A.gh(ago(o.github.last_push), num(o.github.stars))}</span><span class="lab">${A.outsideLab} · <a href="${o.github.url}" rel="nofollow noopener">${A.viewOn("GitHub")}</a></span></li>` : ""}${
    o.package ? html`<li><span class="dot ${o.package.weekly_downloads > 0 ? "dot-ok" : "dot-mid"}"></span><span>${A.pkg(reg, num(o.package.weekly_downloads))}</span><span class="lab">${A.outsideLab} · <a href="${o.package.url}" rel="nofollow noopener">${A.viewOn(reg)}</a></span></li>` : ""
  }`;
}

export function toolPage(o: { lang: Lang; baseUrl: string; tool: PublicTool; collections?: CollectionSummary[]; verifiedAt?: string | null; alternatives?: AltSummary[] }) {
  const m = t(o.lang);
  const T = m.tool;
  const A = T.alive;
  const tool = o.tool;
  const verified = tool.ownership === "verified";
  const archived = tool.archived_at ? (tool.archive_reason ?? "quiet") : null;
  const cardOld = Date.now() - new Date(tool.updated_at).getTime() > 365 * 864e5;
  const goHref = `/go/${encodeURIComponent(tool.slug)}`;
  const kindHref = `${pathFor(o.lang, "/tools")}?kind=${tool.kind}`;
  const apiUrl = `${o.baseUrl}/api/v1/tools/${encodeURIComponent(tool.slug)}`;
  const mcpUrl = `${o.baseUrl}/mcp`;
  // 주의·경고 표시(12/11 대표 결정): 경고는 눈에 띄는 상자 + 「사이트 열기」 단추를 흰색·「경고를 읽었어요」로
  const C = m.caution;
  const warned = tool.cautions.some((x) => x.level === "warning");
  const cautionBox = tool.cautions.length
    ? html`<div class="cautions">
${tool.cautions.map((x) =>
  x.level === "warning"
    ? html`<div class="danger-note" role="note"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#c62828" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 20h20L12 3z"></path><path d="M12 10v4"></path><path d="M12 17h.01"></path></svg><div><strong>${C.label[x.topic]}</strong>${C.text[x.topic]}</div></div>`
    : html`<p class="caution-note"><strong>${C.label[x.topic]}</strong> — ${C.text[x.topic]}</p>`,
)}
${tool.cautions.some((x) => x.topic !== "malware_record") ? html`<p class="caution-by">${C.by}</p>` : ""}${tool.cautions.some((x) => x.topic === "malware_record") ? html`<p class="caution-by">${C.byRecord}</p>` : ""}
</div>`
    : "";

  const headExtra = html`<div class="wrap tool-head">
<div class="crumb"><a href="${pathFor(o.lang, "/tools")}">${T.breadcrumbTools}</a> / <a href="${kindHref}">${m.kind[tool.kind]}</a> / ${tool.name}</div>
<div class="head-cols">
<div>
<h1>${tool.name}</h1>
<p class="tagline" lang="en">${tool.tagline}</p>
<div class="line">
${archived ? html`<span class="pill-gray">${m.badge.archived[archived]}</span>` : ""}
${verified ? html`<span class="pill-ok">${CHECK_ICON}${m.badge.verified}</span>` : ""}
${cautionBadges(o.lang, tool, "pill")}
<span class="pill-dark">${m.kind[tool.kind]}</span>
${tool.platforms.map((p) => html`<span class="pill-dark">${m.platform[p] ?? p}</span>`)}
${tool.pricing !== "unknown" ? html`<span class="pill-dark">${m.pricing[tool.pricing]}</span>` : ""}
${!verified && tool.open_source ? html`<span class="pill-dark">${m.openSource}</span>` : ""}
${!verified ? html`<span class="pill-dark">${m.source[tool.source]}</span>` : ""}
</div>
${cautionBox}
</div>
<div>
<a class="btn ${warned ? "btn-white" : "btn-pink"}" href="${goHref}" rel="nofollow noopener">${warned ? C.visitWarned : T.visit}</a>
<a class="btn btn-ghost" href="#ask">${T.askAi}</a>
</div>
</div>
</div>`;

  // 보관 띠(PLAN.md 21장): 이유와 돌아오는 법. 주인 확인 전 도구면 그 안내 띠도 함께
  const archivedBar = archived
    ? html`<div class="graybar pad"><div class="wrap">
<div class="txt">
<p class="why">${archived === "link" ? T.archived.why.link(formatDate(o.lang, tool.link_fail_since ?? tool.archived_at)) : T.archived.why.quiet}</p>
<p>${T.archived.where} ${T.archived.back[archived]} <a href="${pathFor(o.lang, "/ranking")}#archive">${T.archived.criteria}</a></p>
</div>
${verified ? html`<a class="btn btn-navy" href="${pathFor(o.lang, `/dashboard/tools/${encodeURIComponent(tool.slug)}`)}" rel="nofollow">${T.archived.manage}</a>` : ""}
</div></div>`
    : "";
  const unverifiedBar = verified
    ? ""
    : html`<div class="infobar pad"><div class="wrap">
<p>${isAiSummary(tool) ? T.unverifiedBanner : T.postedBanner}</p>
<div class="links"><a class="strong" href="${pathFor(o.lang, `/claim/${tool.slug}`)}" rel="nofollow">${T.mine}</a><a href="${pathFor(o.lang, "/report")}?tool=${encodeURIComponent(tool.slug)}&amp;kind=takedown" rel="nofollow">${T.requestTakedown}</a></div>
</div></div>`;
  const afterHead = archived || !verified ? html`${archivedBar}${unverifiedBar}` : undefined;

  const ownerText = verified ? T.ownerVerified(T.verifyMethod[tool.verify_method ?? ""] ?? "") : T.none;
  const sourceText = m.source[tool.source];

  const body = html`<div class="cols">
<div class="main">
<p class="tiny mut" style="margin:0">${T.langNote}</p>
${toolAnswerBox(o.lang, tool, o.verifiedAt ?? null, o.alternatives ?? [])}
<section class="card prose"><h2>${T.whatH}</h2>${paragraphs(tool.what_it_does)}</section>
<section class="card prose"><h2>${T.whoH}</h2>${paragraphs(tool.who_for)}</section>
${tool.install ? html`<section class="card prose"><h2>${T.installH}</h2>${paragraphs(tool.install)}</section>` : ""}
${toolCollectionsBox(o.lang, o.collections ?? [])}
<section id="ask" class="card-dark">
<h2>${T.askH}</h2>
<p style="margin:0 0 14px">${T.askP}</p>
<div class="addr">
<code>${mcpUrl}</code>
<button class="btn btn-pink" type="button" data-copy="${mcpUrl}" data-copied="${m.home.copied}">${m.home.copy}</button>
<a href="${pathFor(o.lang, "/connect")}">${m.home.howToConnect}</a>
</div>
</section>
</div>

<aside>
<section class="card" aria-labelledby="h-alive"><h2 id="h-alive">${A.h}</h2>
<ul class="sig">
<li><span class="dot ${tool.link_fail_since ? "dot-bad" : tool.link_ok_at ? "dot-ok" : "dot-mid"}"></span><span>${
    tool.link_fail_since ? A.linkFail(formatDate(o.lang, tool.link_fail_since)) : tool.link_ok_at ? A.linkOk(formatDate(o.lang, tool.link_ok_at)) : A.linkNone
  }</span><span class="lab">${A.linkLab}</span></li>
<li><span class="dot ${cardOld ? "dot-bad" : "dot-ok"}"></span><span>${cardOld ? A.cardOld(formatDate(o.lang, tool.updated_at)) : A.card(formatDate(o.lang, tool.updated_at))}</span><span class="lab">${tool.source === "repo" ? A.cardLabRepo : A.cardLab}</span></li>
${verified ? html`<li><span class="dot dot-ok"></span><span>${A.ownerOk}</span><span class="lab">${A.ownerLab} · ${ownerText}</span></li>` : ""}
${outsideRows(o.lang, tool)}
</ul>
<p class="tiny mut" style="margin:14px 0 0">${A.note} <a href="${pathFor(o.lang, "/ranking")}">${A.rules}</a></p>
</section>

${beforeInstallBox(o.lang, tool)}

<section class="card"><h2>${T.infoH}</h2>
<dl class="dl">
<dt>${T.labels.kind}</dt><dd>${m.kind[tool.kind]}</dd>
${tool.pricing !== "unknown" || tool.pricing_note ? html`<dt>${T.labels.pricing}</dt><dd>${m.pricing[tool.pricing]}${tool.pricing_note ? html` <span class="mut" lang="en">(${tool.pricing_note})</span>` : ""}</dd>` : ""}
${tool.platforms.length ? html`<dt>${T.labels.platforms}</dt><dd>${tool.platforms.map((p) => m.platform[p] ?? p).join(" · ")}</dd>` : ""}
${tool.languages.length ? html`<dt>${T.labels.languages}</dt><dd>${tool.languages.map((l) => LANG_NAMES[l] ?? l).join(" · ")}</dd>` : ""}
<dt>${T.labels.openSource}</dt><dd>${tool.open_source ? html`${T.yes}${tool.license ? ` · ${tool.license}` : ""}${tool.repo_url ? html` · <a href="${tool.repo_url}" rel="nofollow noopener">repo</a>` : ""}` : T.no}</dd>
${tool.tags.length ? html`<dt>${T.labels.tags}</dt><dd lang="en">${tool.tags.join(", ")}</dd>` : ""}
<dt>${T.labels.source}</dt><dd>${sourceText}${tool.source_url ? html` · <a href="${tool.source_url}" rel="nofollow noopener">${T.viewOriginal}</a>` : ""}</dd>
${tool.written_by_ai ? html`<dt>${T.labels.postedBy}</dt><dd>${T.aiWritten}</dd>` : ""}
</dl>
<p class="tiny mut" style="margin:14px 0 0">${T.noAds}</p>
</section>

<section class="card"><h2>${T.aiFormatsH}</h2>
<ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px;font-size:15px">
<li><a href="${apiUrl}"><code>/api/v1/tools/${tool.slug}</code></a></li>
<li>MCP <code>get_tool("${tool.slug}")</code></li>
</ul>
</section>

<div class="acts-row"><a class="btn" href="${pathFor(o.lang, "/report")}?tool=${encodeURIComponent(tool.slug)}" rel="nofollow">${T.report}</a><a class="btn" href="${pathFor(o.lang, `/claim/${tool.slug}`)}" rel="nofollow">${T.mine}</a></div>
</aside>
</div>`;

  const offers =
    tool.pricing === "free"
      ? { "@type": "Offer", price: "0", priceCurrency: "USD" }
      : undefined;
  return page({
    lang: o.lang,
    path: `/tools/${tool.slug}`,
    baseUrl: o.baseUrl,
    title: `${tool.name} — ${tool.tagline} · MakerIndex`,
    description: tool.tagline,
    nav: "find",
    headExtra,
    afterHead,
    body,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
      "@type": "SoftwareApplication",
      name: tool.name,
      description: tool.tagline,
      url: tool.url,
      applicationCategory: tool.kind === "web" ? "WebApplication" : "DeveloperApplication",
      operatingSystem: tool.platforms.length ? tool.platforms.map((p) => m.platform[p] ?? p).join(", ") : undefined,
      ...(offers ? { offers } : {}),
      mainEntityOfPage: `${o.baseUrl}${pathFor(o.lang, `/tools/${tool.slug}`)}`,
        },
        {
          "@type": "FAQPage",
          mainEntity: [{ "@type": "Question", name: toolAnswerQuestion(o.lang, tool.name), acceptedAnswer: { "@type": "Answer", text: toolAnswerText(o.lang, tool, o.verifiedAt ?? null) } }],
        },
      ],
    },
  });
}
