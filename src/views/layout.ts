import { html, raw } from "hono/html";
import type { HtmlEscapedString } from "hono/utils/html";
import { type Lang, pathFor, t } from "../i18n";
import type { DesignLevel } from "../lib/design";
import { ICON_LINKS, markDark, shareImage } from "./brand";
import { SITE_CSS, fingerprint } from "./css";
import { V2_JS_URL, esc, sheetUrl, v2footer, v2header } from "./v2/layout";
import { sprite } from "./v2/icons";

export type Html = HtmlEscapedString | Promise<HtmlEscapedString>;
export type NavKey = "find" | "connect" | "makers" | "submit" | null;

/** 새 디자인을 어디까지 켰는지(src/lib/design.ts). 배포마다 한 값이라 요청 처음에 한 번 맞춰 둔다(src/index.ts) */
let newDesign: DesignLevel = 0;
export const setNewDesign = (level: DesignLevel) => {
  newDesign = level;
};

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
  /** 공개 페이지를 로그인한 사람이 볼 때: 새 상단의 「로그인」이 「마이페이지」가 된다 */
  loggedIn?: boolean;
}

// 예전 모양 머리글의 로고(새 디자인을 끈 때만). 심볼은 brand.ts
const LOGO = raw(`<svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true">${markDark}</svg>`);

// 「주소 복사」 단추만 쓰는 작은 스크립트(/static/app.js). 그 밖의 화면은 스크립트 없이 돈다
export const APP_JS = `document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[data-lang]");if(a)document.cookie="lang="+a.lang+";path=/;max-age=31536000;samesite=lax"+(location.protocol==="https:"?";secure":"")});document.addEventListener("click",function(e){var b=e.target.closest("[data-copy],[data-copy-from]");if(!b||!navigator.clipboard)return;var f=b.getAttribute("data-copy-from"),s=f?(document.getElementById(f)||{}).value:b.getAttribute("data-copy");if(!s)return;navigator.clipboard.writeText(s).then(function(){var o=b.textContent;b.textContent=b.getAttribute("data-copied")||o;setTimeout(function(){b.textContent=o},1500)})});document.addEventListener("change",function(e){var c=e.target,id=c&&c.getAttribute&&c.getAttribute("data-swap");if(!id)return;var a=document.getElementById(id);if(a)a.value=a.getAttribute(c.checked?"data-alt":"data-main")});document.addEventListener("mouseover",function(e){var o=document.getElementById("chart-tip");if(!o)return;var b=e.target.closest&&e.target.closest("[data-tip]");o.textContent=b?b.getAttribute("data-tip"):o.getAttribute("data-default")});`;

const CSS_V = fingerprint(SITE_CSS);
const JS_V = fingerprint(APP_JS);

/** JSON-LD를 <script> 안에 안전하게 넣는다(</script> 끊기 방지) */
function jsonLdTag(data: object) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
  return raw(`<script type="application/ld+json">${json}</script>`);
}

/** 새 디자인 2단계: 글과 기능은 그대로 두고 상단·하단·바탕·모양을 모두 새 디자인으로 바꾼 틀(모양: v2/css/site.ts) */
function darkPage(o: PageOptions) {
  const m = t(o.lang);
  const abs = (lang: Lang) => `${o.baseUrl}${pathFor(lang, o.path)}`;
  const bar = o.ownerBar;
  const owner = bar
    ? `<nav class="subnav owner-bar" aria-label="${o.lang === "ko" ? "소유자 메뉴" : "Owner"}"><div class="wrap">${bar.badge ? `<span class="admin-badge">${esc(bar.badge)}</span>` : ""}${bar.links
        .map(([href, label], i) => `<a href="${esc(href)}"${i === (bar.current ?? 0) ? ' aria-current="page"' : ""}>${esc(label)}</a>`)
        .join("")}<span class="who">${esc(bar.name)} · ${esc(bar.via)}</span><form method="post" action="/auth/logout"><button class="logout" type="submit">${esc(bar.logout)}</button></form></div></nav>`
    : "";
  const head = v2header(o.lang, o.path, Boolean(bar) || Boolean(o.loggedIn)) + owner;
  const foot = v2footer(o.lang, o.path);
  return html`<!doctype html>
<html lang="${m.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="format-detection" content="telephone=no">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0b111c">
${raw(ICON_LINKS)}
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
${raw(shareImage(o.baseUrl, o.lang, o.path))}
<link rel="stylesheet" href="${sheetUrl("site")}">
<link rel="stylesheet" href="${sheetUrl("chrome")}">
${o.jsonLd ? jsonLdTag(o.jsonLd) : ""}
</head>
<body>
<a class="skip" href="#main">${o.lang === "ko" ? "본문으로 바로 가기" : "Skip to content"}</a>
${raw(sprite(head + foot))}
${raw(`<div class="v2c">${head}</div>`)}
${o.headExtra ? html`<div class="site-head">${o.headExtra}</div>` : ""}
${o.afterHead ?? ""}
<main id="main">
<div class="wrap">
${o.body}
</div>
</main>
${raw(`<div class="v2c">${foot}</div>`)}
<script src="/static/app.js?v=${JS_V}" defer></script><script src="${V2_JS_URL}" defer></script>
</body>
</html>`;
}

export function page(o: PageOptions) {
  if (newDesign === 2) return darkPage(o);
  const m = t(o.lang);
  const other: Lang = o.lang === "en" ? "ko" : "en";
  const abs = (lang: Lang) => `${o.baseUrl}${pathFor(lang, o.path)}`;
  const cur = (key: NavKey) => (o.nav === key ? raw(' aria-current="page"') : "");
  // 새 디자인 1단계: 공개 페이지는 새 상단·하단을 쓴다. 본문과 주인 화면(ownerBar)의 상단은 예전 모양
  const v2 = newDesign ? { head: o.ownerBar ? "" : v2header(o.lang, o.path), foot: v2footer(o.lang, o.path) } : null;
  return html`<!doctype html>
<html lang="${m.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="format-detection" content="telephone=no">
${raw(ICON_LINKS)}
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
${raw(shareImage(o.baseUrl, o.lang, o.path))}
<link rel="stylesheet" href="/static/site.css?v=${CSS_V}">
${v2 ? html`<link rel="stylesheet" href="${sheetUrl("chrome")}">` : ""}
${o.jsonLd ? jsonLdTag(o.jsonLd) : ""}
</head>
<body>
<a class="skip" href="#main">${o.lang === "ko" ? "본문으로 건너뛰기" : "Skip to content"}</a>
${v2 ? raw(sprite(v2.head + v2.foot)) : ""}
${v2?.head ? raw(`<div class="v2c">${v2.head}</div>`) : ""}
<header class="site-head pad${v2?.head ? " under-v2" : ""}">
${v2?.head ? "" : html`<div class="wrap bar">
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
</div>`}
${o.headExtra ?? ""}
</header>
${o.afterHead ?? ""}
<main id="main" class="pad">
<div class="wrap">
${o.body}
</div>
</main>
${v2 ? raw(`<div class="v2c">${v2.foot}</div>`) : html`<footer class="site-foot pad">
<div class="wrap">
<span>${m.footer.tagline}</span>
<a href="${pathFor(o.lang, "/pricing")}">${m.footer.pricing}</a>
<a href="${pathFor(o.lang, "/refund")}">${m.footer.refund}</a>
<a href="${pathFor(o.lang, "/privacy")}">${m.footer.privacy}</a>
<a href="${pathFor(o.lang, "/terms")}">${m.footer.terms}</a>
<a href="${pathFor(o.lang, "/takedown")}">${m.footer.takedown}</a>
<a href="${pathFor(o.lang, "/free-forever")}">${m.footer.freeForever}</a>
<a href="${pathFor(o.lang, "/ranking")}">${m.footer.ranking}</a>
<a href="${pathFor(o.lang, "/docs/api")}">${m.footer.api}</a>
<a href="${pathFor(o.lang, "/research/claude-tool-directory")}">${m.footer.research}</a>
<a href="${pathFor(other, o.path)}" data-lang hreflang="${other}" lang="${other}">${m.switchTo}</a>
<div class="biz">${m.footer.biz} · <a href="mailto:hello@makerindex.dev">hello@makerindex.dev</a> · <a href="https://www.ftc.go.kr/bizCommPop.do?wrkr_no=1875200849" target="_blank" rel="noopener noreferrer">${m.footer.bizCheck}</a><br>${m.footer.marks}</div>
</div>
</footer>`}
<script src="/static/app.js?v=${JS_V}" defer></script>${v2 ? html`<script src="${V2_JS_URL}" defer></script>` : ""}
</body>
</html>`;
}
