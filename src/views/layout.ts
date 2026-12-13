import { html, raw } from "hono/html";
import type { HtmlEscapedString } from "hono/utils/html";
import { type Lang, pathFor, t } from "../i18n";
import { SITE_CSS, fingerprint } from "./css";

export type Html = HtmlEscapedString | Promise<HtmlEscapedString>;
export type NavKey = "find" | "connect" | "makers" | "submit" | null;

export interface PageOptions {
  lang: Lang;
  /** 언어 표시를 뺀 주소(예: /tools/neverdownpc). 다른 언어 주소·hreflang을 만드는 데 쓴다 */
  path: string;
  baseUrl: string;
  title: string;
  description: string;
  nav?: NavKey;
  /** 머리(남색 띠) 안, 메뉴 줄 아래에 넣을 내용 */
  headExtra?: Html;
  /** 머리와 본문 사이 띠(예: 주인 미확인 안내) */
  afterHead?: Html;
  body: Html;
  jsonLd?: object;
  noindex?: boolean;
  /** 주인 화면(대시보드)일 때: 위 메뉴를 주인용으로 바꾼다 */
  ownerBar?: { name: string; via: string; logout: string; links: [string, string][]; current?: number; badge?: string };
}

// 로고: 아이콘 시안 B(12/10 확정, design/mockup-v1/Icon.dc.html) — 네모 넷, 하나만 분홍. 아이콘 파일은 public/favicon.svg 등
const LOGO = raw(
  `<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="2.5" fill="#e0115f"/><rect x="16" y="2" width="12" height="12" rx="2.5" fill="#fff"/><rect x="2" y="16" width="12" height="12" rx="2.5" fill="#fff"/><rect x="16" y="16" width="12" height="12" rx="2.5" fill="#fff"/></svg>`,
);

// 「주소 복사」 단추만 쓰는 작은 스크립트(/static/app.js). 그 밖의 화면은 스크립트 없이 돈다
export const APP_JS = `document.addEventListener("click",function(e){var b=e.target.closest("[data-copy],[data-copy-from]");if(!b||!navigator.clipboard)return;var f=b.getAttribute("data-copy-from"),s=f?(document.getElementById(f)||{}).value:b.getAttribute("data-copy");if(!s)return;navigator.clipboard.writeText(s).then(function(){var o=b.textContent;b.textContent=b.getAttribute("data-copied")||o;setTimeout(function(){b.textContent=o},1500)})});document.addEventListener("change",function(e){var c=e.target,id=c&&c.getAttribute&&c.getAttribute("data-swap");if(!id)return;var a=document.getElementById(id);if(a)a.value=a.getAttribute(c.checked?"data-alt":"data-main")});document.addEventListener("mouseover",function(e){var o=document.getElementById("chart-tip");if(!o)return;var b=e.target.closest&&e.target.closest("[data-tip]");o.textContent=b?b.getAttribute("data-tip"):o.getAttribute("data-default")});`;

const CSS_V = fingerprint(SITE_CSS);
const JS_V = fingerprint(APP_JS);

/** JSON-LD를 <script> 안에 안전하게 넣는다(</script> 끊기 방지) */
function jsonLdTag(data: object) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
  return raw(`<script type="application/ld+json">${json}</script>`);
}

export function page(o: PageOptions) {
  const m = t(o.lang);
  const other: Lang = o.lang === "en" ? "ko" : "en";
  const abs = (lang: Lang) => `${o.baseUrl}${pathFor(lang, o.path)}`;
  const cur = (key: NavKey) => (o.nav === key ? raw(' aria-current="page"') : "");
  return html`<!doctype html>
<html lang="${m.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<title>${o.title}</title>
<meta name="description" content="${o.description}">
${o.noindex ? raw('<meta name="robots" content="noindex">') : ""}
<link rel="canonical" href="${abs(o.lang)}">
<link rel="alternate" hreflang="en" href="${abs("en")}">
<link rel="alternate" hreflang="ko" href="${abs("ko")}">
<link rel="alternate" hreflang="x-default" href="${abs("en")}">
<meta property="og:title" content="${o.title}">
<meta property="og:description" content="${o.description}">
<meta property="og:url" content="${abs(o.lang)}">
<meta property="og:site_name" content="MakerIndex">
<link rel="stylesheet" href="/static/site.css?v=${CSS_V}">
${o.jsonLd ? jsonLdTag(o.jsonLd) : ""}
</head>
<body>
<a class="skip" href="#main">${o.lang === "ko" ? "본문으로 건너뛰기" : "Skip to content"}</a>
<header class="site-head pad">
<div class="wrap bar">
<a class="logo" href="${pathFor(o.lang, "/")}">${LOGO}<span>MakerIndex</span>${o.ownerBar?.badge ? html`<span class="admin-badge">${o.ownerBar.badge}</span>` : ""}</a>
${o.ownerBar
    ? html`<nav class="nav" aria-label="${o.lang === "ko" ? "소유자 메뉴" : "Owner"}">${o.ownerBar.links.map(([href, label], i) => html`<a href="${href}"${i === (o.ownerBar!.current ?? 0) ? raw(' aria-current="page"') : ""}>${label}</a>`)}</nav>
<span class="who">${o.ownerBar.name} · ${o.ownerBar.via}</span>
<form method="post" action="/auth/logout" class="inline"><button class="btn btn-ghost btn-sm" type="submit">${o.ownerBar.logout}</button></form>`
    : html`<nav class="nav" aria-label="${o.lang === "ko" ? "주요 메뉴" : "Main"}">
<a href="${pathFor(o.lang, "/tools")}"${cur("find")}>${m.nav.find}</a>
<a href="${pathFor(o.lang, "/connect")}"${cur("connect")}>${m.nav.connect}</a>
<a href="${pathFor(o.lang, "/makers")}"${cur("makers")}>${m.nav.makers}</a>
</nav>
<span class="head-acts"><a class="btn-publish" href="${pathFor(o.lang, "/submit")}"${cur("submit")}>${m.nav.publish}</a><a class="btn-login" href="${pathFor(o.lang, "/dashboard")}">${m.nav.login}</a></span>`}
</div>
${o.headExtra ?? ""}
</header>
${o.afterHead ?? ""}
<main id="main" class="pad">
<div class="wrap">
${o.body}
</div>
</main>
<footer class="site-foot pad">
<div class="wrap">
<span>${m.footer.tagline}</span>
<a href="${pathFor(o.lang, "/privacy")}">${m.footer.privacy}</a>
<a href="${pathFor(o.lang, "/terms")}">${m.footer.terms}</a>
<a href="${pathFor(o.lang, "/takedown")}">${m.footer.takedown}</a>
<a href="${pathFor(o.lang, "/free-forever")}">${m.footer.freeForever}</a>
<a href="${pathFor(o.lang, "/ranking")}">${m.footer.ranking}</a>
<a href="${pathFor(o.lang, "/docs/api")}">${m.footer.api}</a>
<a href="${pathFor(o.lang, "/research/claude-tool-directory")}">${m.footer.research}</a>
<a href="${pathFor(other, o.path)}?hl=${other}" hreflang="${other}" lang="${other}">${m.switchTo}</a>
</div>
</footer>
<script src="/static/app.js?v=${JS_V}" defer></script>
</body>
</html>`;
}
