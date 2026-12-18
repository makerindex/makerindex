// 새 디자인(12/15 확정, 시안 design/mockup-v2)의 공통 틀: 상단 메뉴, 하단, 아이콘, 작은 스크립트.
// 새 페이지는 모두 v2page로 만든다. 아직 예전 모양인 페이지는 ../layout.ts가 여기 상단·하단만 빌려 쓴다.
import { html, raw } from "hono/html";
import { type Lang, pathFor, t } from "../../i18n";
import { BRAND_MARK, ICON_LINKS, shareImage } from "../brand";
import { fingerprint } from "../css";
import { CSS_BRAND } from "./css/brand";
import { CSS_CHROME } from "./css/chrome";
import { CSS_EXTRA } from "./css/extra";
import { CSS_FREE } from "./css/free";
import { CSS_HOME } from "./css/home";
import { CSS_CASE } from "./css/case";
import { CSS_LAUNCH, CSS_LEARNED, CSS_LEARNED_CHECK } from "./css/learned";
import { CSS_MAIN } from "./css/main";
import { CSS_NOTES } from "./css/notes";
import { CSS_ORDER } from "./css/order";
import { CSS_REPORT } from "./css/report";
import { CSS_SITE } from "./css/site";
import { CSS_TOOLS } from "./css/tools";
import { sprite } from "./icons";

export const MAIL = "hello@makerindex.dev";
export const PUBLIC_CODE_URL = "https://github.com/makerindex/makerindex";

/** 같은 화면의 한국어·영어를 나란히 적는다: l("무료 점검", "Free check") */
export type L = (ko: string, en: string) => string;
export const pick = (lang: Lang): L => (ko, en) => (lang === "ko" ? ko : en);
export type Url = (path: string) => string;
export const urlFor = (lang: Lang): Url => (path) => {
  const [p = "/", hash] = path.split("#");
  return pathFor(lang, p) + (hash ? `#${hash}` : "");
};
export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const ico = (n: string, c = "") => `<svg class="ico${c ? ` ${c}` : ""}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

/** 페이지 모양 묶음. 페이지 하나는 하나만 받는다(뒤에 모두 같은 extra가 붙음) */
export const SHEETS = {
  main: CSS_MAIN + CSS_EXTRA + CSS_BRAND,
  home: CSS_HOME + CSS_EXTRA + CSS_BRAND,
  free: CSS_MAIN + CSS_EXTRA + CSS_BRAND + CSS_FREE + CSS_NOTES + CSS_LAUNCH + CSS_LEARNED_CHECK,
  report: CSS_BRAND + CSS_REPORT + CSS_EXTRA + CSS_NOTES, // 인쇄 모양이 심볼의 기본값을 덮도록 CSS_BRAND를 앞에 둔다
  chrome: CSS_CHROME + CSS_BRAND,
  site: CSS_SITE,
  tools: CSS_MAIN + CSS_EXTRA + CSS_BRAND + CSS_TOOLS,
  order: CSS_MAIN + CSS_EXTRA + CSS_BRAND + CSS_ORDER,
  learned: CSS_MAIN + CSS_EXTRA + CSS_BRAND + CSS_LAUNCH + CSS_LEARNED,
  case: CSS_MAIN + CSS_EXTRA + CSS_BRAND + CSS_FREE + CSS_CASE,
};
export type Sheet = keyof typeof SHEETS;
export const sheetUrl = (s: Sheet) => `/static/v2-${s}.css?v=${fingerprint(SHEETS[s])}`;

/** 복사, 안내 글, 질문 거르기, 할 일 표시, 인쇄, 폰 메뉴. 스크립트가 꺼져 있어도 글과 링크는 모두 쓸 수 있다 */
/** 아직 예전 모양인 페이지에서는 폰 메뉴만 맡는다. 복사 버튼은 그쪽 APP_JS가 맡으므로 <body data-copied>가 없으면 건드리지 않는다 */
export const V2_JS = `(function(){
var d=document,B=d.body.dataset,t,box=d.getElementById("toast");d.documentElement.classList.add("js");
function say(x){if(!box||!x)return;clearTimeout(t);box.textContent=x;box.classList.add("show");t=setTimeout(function(){box.classList.remove("show")},3400)}
function old(x){var a=d.activeElement,f=d.createElement("textarea"),k=false;f.value=x;f.setAttribute("readonly","");f.style.cssText="position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px";d.body.appendChild(f);try{f.focus({preventScroll:true});f.select();f.setSelectionRange(0,x.length);k=d.execCommand("copy")}catch(_){}f.remove();if(a&&a.focus)a.focus({preventScroll:true});return k}
function mark(b){var s=b.querySelector("span"),u=b.querySelector("use");if(!s||!u||b.dataset.was)return;b.dataset.was=s.textContent;b.classList.add("copied");s.textContent=B.copied;u.setAttribute("href","#i-check");setTimeout(function(){b.classList.remove("copied");s.textContent=b.dataset.was;u.setAttribute("href","#i-copy");delete b.dataset.was},2500)}
function copy(b){var x=b.dataset.copytext;if(!x)x=b.dataset.copy.split(" ").map(function(i){var e=d.getElementById(i);return e?e.textContent.trim():""}).filter(Boolean).join("\\n\\n");if(!x)return;
function ok(){mark(b);say(b.dataset.toast||B.copied)}function no(){if(old(x))ok();else{var e=d.getElementById((b.dataset.copy||"").split(" ")[0]);if(e){var r=d.createRange();r.selectNodeContents(e);var s=getSelection();s.removeAllRanges();s.addRange(r)}say(B.copyfail)}}
if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(x).then(ok,no);else no()}
var F=[].slice.call(d.querySelectorAll("[data-filter]")),Q=[].slice.call(d.querySelectorAll("#question-rows li"));
function filter(v){F.forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.filter===v))});Q.forEach(function(r){r.hidden=v!=="all"&&r.dataset.result!==v})}
var C=[].slice.call(d.querySelectorAll(".task input[type=checkbox]")),P=d.querySelectorAll("#progress-line i"),N=d.getElementById("done-count");
function done(){var n=C.filter(function(i){return i.checked}).length;if(N)N.textContent=n+" / "+C.length;[].forEach.call(P,function(c,i){c.classList.toggle("done",i<n)})}
var T=d.querySelector("[data-keep]"),J=T&&"mi-done-"+T.dataset.keep;if(T)try{var O=JSON.parse(localStorage.getItem(J)||"[]");C.forEach(function(i){i.checked=O.indexOf(i.dataset.key)>=0})}catch(_){}
C.forEach(function(i){i.addEventListener("change",function(){done();if(T)try{localStorage.setItem(J,JSON.stringify(C.filter(function(x){return x.checked}).map(function(x){return x.dataset.key})))}catch(_){}})});if(C.length)done();
d.addEventListener("click",function(e){var m=d.querySelector(".phone-menu[open]"),b=e.target.closest&&e.target.closest("a,button");if(m&&(!m.contains(e.target)||(b&&b.tagName==="A")))m.open=false;if(b&&b.tagName==="A"&&/^#./.test(b.getAttribute("href")||"")){var g=d.getElementById(b.getAttribute("href").slice(1));if(g&&g.tagName==="DETAILS")g.open=true}if(!b||!B.copied)return;
if(b.dataset.copy||b.dataset.copytext)copy(b);else if(b.dataset.filter){filter(b.dataset.filter);say(b.dataset.toast)}else if(b.hasAttribute("data-print")){say(b.dataset.toast);print()}});
d.addEventListener("keydown",function(e){var m=d.querySelector(".phone-menu[open]");if(e.key==="Escape"&&m){m.open=false;m.querySelector("summary").focus()}});
var W=null;addEventListener("beforeprint",function(){if(W)return;var f=[].slice.call(d.querySelectorAll("main details")),a=F.filter(function(b){return b.getAttribute("aria-pressed")==="true"})[0];W={f:f.map(function(x){return[x,x.open]}),v:a?a.dataset.filter:"all"};f.forEach(function(x){x.open=true});if(F.length)filter("all")});
var H=d.getElementById("say-home");if(H){var A=JSON.parse(H.dataset.answers),E=[].slice.call(d.querySelectorAll(".say")),V=E.map(function(b){return d.getElementById(b.getAttribute("aria-controls"))}),I=V.map(function(v){return v.innerHTML}),M=matchMedia("(max-width:900px)"),c=0,n=0,on=true;
var put=function(){V.forEach(function(v,i){var o=on&&i===c;E[i].setAttribute("aria-expanded",String(o));v.hidden=!o;(o&&!M.matches?H:E[i].parentNode).appendChild(v)})};
var draw=function(){var v=V[c],p=JSON.parse(v.dataset.at),x=p[n],a=A[x[0]],t=v.querySelector(".say-text"),m=d.createElement("mark"),g=v.querySelector(".say-top .tag"),z=v.querySelector(".say-page");v.querySelector(".say-top strong").textContent=a.ai;g.textContent=a.tag;g.classList.toggle("good",a.web);v.querySelector(".say-top small").textContent=a.by;if(a.ask)v.querySelector(".say-ask").textContent=a.ask;m.textContent=a.text.slice(x[1],x[2]);t.textContent="";t.append(a.text.slice(0,x[1]),m,a.text.slice(x[2]));if(z){z.querySelector("span").textContent=(n+1)+" / "+p.length;z.firstChild.disabled=!n;z.lastChild.disabled=n===p.length-1}t.scrollTop=Math.max(0,m.offsetTop-70)};
d.addEventListener("click",function(e){var q=e.target.closest&&e.target.closest(".say,[data-step]");if(!q)return;if(q.dataset.step){n+=Number(q.dataset.step);draw();if(q.disabled)(q===q.parentNode.firstChild?q.parentNode.lastChild:q.parentNode.firstChild).focus();return}var i=E.indexOf(q),y=q.getBoundingClientRect().top;if(M.matches&&on&&i===c)on=false;else{on=true;if(i!==c)n=0;c=i}put();if(on)draw();scrollBy(0,q.getBoundingClientRect().top-y)});
M.addEventListener("change",function(){on=true;put();draw()});addEventListener("beforeprint",function(){V.forEach(function(v,i){v.innerHTML=I[i];v.hidden=false;E[i].parentNode.appendChild(v)})});addEventListener("afterprint",function(){put();if(on)draw()});put();draw()}
addEventListener("afterprint",function(){if(!W)return;W.f.forEach(function(x){x[0].open=x[1]});if(F.length)filter(W.v);W=null});
var s=d.querySelector(".subnav [aria-current]");if(s)s.parentNode.scrollLeft=s.offsetLeft-s.parentNode.offsetLeft-60;
d.addEventListener("submit",function(e){var b=e.target.querySelector("button[data-busy]");if(!b||e.defaultPrevented)return;if(b.dataset.idle){e.preventDefault();return}b.dataset.idle=b.innerHTML;b.setAttribute("aria-busy","true");b.textContent=b.dataset.busy});
addEventListener("pageshow",function(){[].forEach.call(d.querySelectorAll("button[data-idle]"),function(b){b.innerHTML=b.dataset.idle;b.removeAttribute("aria-busy");delete b.dataset.idle})});
var K=d.querySelector("[data-ask-next]");if(K){var X=0,Z=false,G=d.querySelector("[data-got]");
function got(g){var n=0;g.forEach(function(v,i){n+=v;var r=K.querySelector('[data-ai="'+i+'"]');if(!r)return;var c=r.querySelector(".count"),of=c.dataset.of,all=Number(/\\d+/.exec(of)[0]);c.textContent=of.replace("#",v);r.querySelector(".load i").style.width=Math.round(v/all*100)+"%";r.classList.toggle("ok",v>=all)});if(G)G.textContent=n}
function ask(){if(Z)return;fetch(K.dataset.askNext,{method:"POST"}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(s){X=0;if(Z)return;got(s.got);if(s.done){Z=true;location.reload()}else setTimeout(ask,s.idle?2500:0)}).catch(function(){if(Z)return;if(++X>11){Z=true;var p=K.querySelector("p span");if(p)p.textContent=K.dataset.lost}else setTimeout(ask,4000)})}
for(var i=0;i<6;i++)ask()}
var L=d.querySelector("[data-read-next]");if(L){var bad=0;(function read(){fetch(L.dataset.readNext,{method:"POST"}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(s){bad=0;L.querySelector(".count").textContent=s.checked+" / "+s.picked;L.querySelector(".load i").style.width=Math.round(s.checked/(s.picked||1)*100)+"%";if(s.done)location.reload();else setTimeout(read,4000)}).catch(function(){if(++bad>5){var p=L.querySelector("p span");if(p)p.textContent=L.dataset.lost}else setTimeout(read,4000)})})()}
var R=d.querySelector("form[data-launch]");if(R)R.addEventListener("submit",function(e){e.preventDefault();var b=R.querySelector("button"),o=d.getElementById("launch-out"),x=d.getElementById("launch-err"),k=d.querySelector("[data-launch-mark]"),to=R.action+"?y="+R.y.value+"&m="+R.m.value;if(b.getAttribute("aria-busy"))return;b.setAttribute("aria-busy","true");
fetch(to).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(h){var p=new DOMParser().parseFromString(h,"text/html"),f=p.getElementById("result"),late=!!p.querySelector(".form-error"),good=f.classList.contains("good");b.removeAttribute("aria-busy");x.hidden=!late;o.textContent="";k.className="mark"+(late?" off":good?"":" warn");k.querySelector("use").setAttribute("href",good&&!late?"#i-check":"#i-clock");if(late)return;
if(R.dataset.site)try{sessionStorage.setItem("mi-launch",JSON.stringify({site:R.dataset.site,y:R.y.value,m:R.m.value,check:1}))}catch(_){}
f=d.importNode(f,true);f.setAttribute("data-fresh","");o.appendChild(f);f.querySelector("figcaption").focus({preventScroll:true});f.scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})}).catch(function(){b.removeAttribute("aria-busy");location.href=to})});
})();`;
export const V2_JS_URL = `/static/v2.js?v=${fingerprint(V2_JS)}`;

export type V2Nav = "audit" | "sample" | "pricing" | "research" | "tools" | "check" | null;

/** 주소로 켜질 메뉴를 고른다(예전 모양 페이지에서도 같은 자리가 켜지게) */
export function navFor(path: string): V2Nav {
  if (path === "/audit/sample") return "sample";
  if (path === "/makers/check" || path.startsWith("/makers/check/") || path === "/makers/learned") return "check";
  const first = path.split("/")[1] ?? "";
  if (first === "audit") return "audit";
  if (first === "pricing" || first === "refund") return "pricing";
  if (first === "research" || first === "about") return "research";
  if (/^(tools|collections|alternatives|connect|submit|ranking|makers|free-forever|docs|one-row)$/.test(first)) return "tools";
  return null;
}

export function v2header(lang: Lang, path: string, loggedIn = false): string {
  const l = pick(lang), u = urlFor(lang), on = navFor(path);
  const cur = (x: boolean) => (x ? ' aria-current="page"' : "");
  const top: [V2Nav, string, string][] = [
    ["audit", "/audit", l("AI 검색 노출 진단", "AI visibility report")],
    ["sample", "/audit/sample", l("샘플 리포트", "Sample report")],
    ["pricing", "/pricing", l("요금", "Pricing")],
    ["research", "/research", l("연구", "Research")],
    ["tools", "/tools", l("소프트웨어 찾기", "Tools")],
  ];
  const sub: [string, string][] = [
    ["/tools", l("소프트웨어 찾기", "Find tools")],
    ["/collections", l("주제별 모음", "Collections")],
    ["/connect", l("내 AI에 연결", "Connect your AI")],
    ["/submit", l("내 서비스 올리기", "List your tool")],
    ["/ranking", l("순위 정하는 법", "How ranking works")],
  ];
  const home = `<a class="brand" href="${u("/")}" aria-label="${l("MakerIndex 첫 화면", "MakerIndex home")}">${BRAND_MARK}Maker<span>Index<sup class="tm">™</sup></span></a>`;
  const check = l("무료 점검", "Free check");
  const me = loggedIn ? l("마이페이지", "My page") : l("로그인", "Log in");
  const menu = top.map(([k, p, n]) => `<a href="${u(p)}"${cur(on === k)}>${n}</a>`).join("");
  return `<header class="top"><div class="wrap top-inner"><div class="brand-area">${home}</div>
<nav class="main-menu" aria-label="${l("주요 메뉴", "Main menu")}">${menu}</nav>
<div class="top-end"><a class="top-login" href="${u("/dashboard")}">${me}</a><a class="btn small primary pill" href="${u("/makers/check")}">${check}</a></div>
<a class="btn small primary pill phone-check" href="${u("/makers/check")}">${check}</a>
<details class="phone-menu"><summary class="menu-trigger" aria-label="${l("사이트 메뉴 열고 닫기", "Open or close the menu")}">${ico("menu")}</summary>
<nav class="phone-links" aria-label="${l("모바일 주요 메뉴", "Main menu, phone")}">${menu}<a href="${u("/dashboard")}">${me}</a>
<div class="two-links"><a href="${u("/connect")}">${l("내 AI에 연결", "Connect your AI")}</a><a href="${u("/submit")}">${l("내 서비스 올리기", "List your tool")}</a><a href="${u("/makers")}">${l("서비스 올리기 안내", "For makers")}</a><a href="${u("/about")}">${l("운영자 소개", "About")}</a></div>
<a class="btn primary" href="${u("/makers/check")}">${check}</a></nav></details></div></header>${
    on === "tools"
      ? `
<nav class="subnav" aria-label="${l("소프트웨어 찾기", "Tools")}"><div class="wrap">${sub.map(([p, n]) => `<a href="${u(p)}"${cur(path === p || (p !== "/submit" && path.startsWith(`${p}/`)))}>${n}</a>`).join("")}</div></nav>`
      : ""
  }`;
}

/** oneLang: 한 언어로만 있는 화면(주문 페이지)에서는 언어 바꾸기를 빼 둔다 */
export function v2footer(lang: Lang, path: string, oneLang = false): string {
  const l = pick(lang), u = urlFor(lang), m = t(lang).footer;
  const other: Lang = lang === "ko" ? "en" : "ko";
  const cols: [string, [string, string][]][] = [
    [l("점검과 진단", "Checks and reports"), [["/makers/check", l("무료 점검", "Free check")], ["/makers/learned", l("AI가 내 서비스를 학습했을까요?", "Has AI learned about your product?")], ["/audit", l("AI 검색 노출 진단", "AI visibility report")], ["/audit/sample", l("샘플 리포트", "Sample report")], ["/audit/example", l("진단 결과 예시", "Example findings")], ["/pricing", l("요금", "Pricing")]]],
    [l("소프트웨어", "Tools"), [["/tools", l("소프트웨어 찾기", "Find tools")], ["/collections", l("주제별 모음", "Collections")], ["/connect", l("내 AI에 연결", "Connect your AI")], ["/ranking", l("순위 정하는 법", "How ranking works")], ["/free-forever", l("영원히 무료인 것", "What stays free forever")]]],
    [l("내 서비스 알리기", "For makers"), [["/makers", l("서비스 올리기 안내", "Maker guide")], ["/submit", l("내 서비스 올리기", "List your tool")], ["/makers/launch", l("출시·홍보 안내", "Where to launch")], ["/docs/api", l("API 문서", "API docs")]]],
    ["MakerIndex", [["/about", l("운영자 소개", "About")], ["/research", l("연구", "Research")], [`mailto:${MAIL}`, l("문의", "Contact")], [PUBLIC_CODE_URL, l("공개 코드", "Source code")]]],
    [l("약관", "Legal"), [["/terms", l("이용 약관", "Terms")], ["/privacy", l("개인정보 처리방침", "Privacy")], ["/refund", l("환불 안내", "Refunds")], ["/security", l("정보를 다루는 방법", "Security and data")], ["/takedown", l("게시 중단 요청", "Takedown")]]],
  ];
  const a = ([p, n]: [string, string]) => (p.startsWith("http") ? `<a href="${p}" target="_blank" rel="noopener">${n}</a>` : `<a href="${p.startsWith("mailto:") ? p : u(p)}">${n}</a>`);
  return `<footer class="footer"><div class="wrap"><div class="footer-grid wide"><div class="footer-brand"><a class="brand" href="${u("/")}" aria-label="${l("MakerIndex 첫 화면", "MakerIndex home")}">${BRAND_MARK}Maker<span>Index<sup class="tm">™</sup></span></a><p>${l("AI 답에 내 서비스가 나오는지 조사하고, 고칠 것을 알려 드려요.", "We check whether your product shows up in AI answers and tell you what to fix.")}</p><p><a href="mailto:${MAIL}">${MAIL}</a></p></div>
${cols.map(([h, xs]) => `<nav aria-label="${h}"><h3>${h}</h3>${xs.map(a).join("")}${xs[0]![0] === "/terms" && !oneLang ? `<a href="${esc(pathFor(other, path))}" data-lang hreflang="${other}" lang="${other}">${t(lang).switchTo}</a>` : ""}</nav>`).join("\n")}</div>
<div class="footer-bottom biz"><span>${m.biz} · <a href="https://www.ftc.go.kr/bizCommPop.do?wrkr_no=1875200849" target="_blank" rel="noopener noreferrer">${m.bizCheck}</a></span><span class="trademark-note">${m.marks}</span></div></div></footer>`;
}

export interface V2PageOptions {
  lang: Lang;
  path: string;
  baseUrl: string;
  title: string;
  description: string;
  sheet: Sheet;
  /** <main> 안의 글. 바깥에서 들어온 값은 반드시 esc()나 html``을 거친 것만 */
  main: string;
  /** 상단 바로 아래 띠(샘플 리포트의 「가상 예시」) */
  band?: string;
  jsonLd?: object[];
  noindex?: boolean;
  oneLang?: boolean;
  loggedIn?: boolean;
  /** 글 페이지면 article */
  ogType?: string;
}

export const org = (baseUrl: string) => ({
  "@type": "Organization",
  "@id": `${baseUrl}/#org`,
  name: "MakerIndex",
  url: baseUrl,
  logo: `${baseUrl}/icon-512.png`,
  email: MAIL,
  founder: { "@type": "Person", name: "Jinho Lee", alternateName: "이진호" },
  sameAs: [PUBLIC_CODE_URL],
});

/** JSON-LD를 <script> 안에 안전하게 넣는다(</script> 끊기 방지) */
export const jsonLdTag = (data: object) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026")}</script>`;

export function v2page(o: V2PageOptions) {
  const l = pick(o.lang);
  const abs = (lang: Lang) => `${o.baseUrl}${pathFor(lang, o.path)}`;
  const inner = `<a class="skip" href="#main">${l("본문으로 바로 가기", "Skip to content")}</a>
${v2header(o.lang, o.path, o.loggedIn)}${o.band ?? ""}
<main id="main">
${o.main.replace(/(\S)<br>/g, "$1 <br>") /* 줄바꿈만 있으면 화면을 읽어 주는 프로그램과 검색 로봇이 앞뒤 낱말을 붙여 읽는다 */}
</main>
${v2footer(o.lang, o.path, o.oneLang)}`;
  return html`<!doctype html>
<html lang="${o.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="format-detection" content="telephone=no">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0b111c">
${raw(ICON_LINKS)}
<title>${o.title}</title>
<meta name="description" content="${o.description}">
${o.noindex ? raw('<meta name="robots" content="noindex">\n') : ""}<link rel="canonical" href="${abs(o.lang)}">
<link rel="alternate" hreflang="en" href="${abs("en")}">
<link rel="alternate" hreflang="ko" href="${abs("ko")}">
<link rel="alternate" hreflang="x-default" href="${abs("en")}">
<meta property="og:type" content="${o.ogType ?? "website"}">
<meta property="og:title" content="${o.title}">
<meta property="og:description" content="${o.description}">
<meta property="og:url" content="${abs(o.lang)}">
<meta property="og:site_name" content="MakerIndex">
${raw(shareImage(o.baseUrl, o.lang, o.path))}
<link rel="alternate" type="application/rss+xml" title="${l("MakerIndex 연구", "MakerIndex research")}" href="${pathFor(o.lang, "/research/rss.xml")}">
<link rel="stylesheet" href="${sheetUrl(o.sheet)}">
${raw(jsonLdTag({ "@context": "https://schema.org", "@graph": [org(o.baseUrl), ...(o.jsonLd ?? [])] }))}
</head>
<body id="top" data-copied="${l("복사했어요", "Copied")}" data-copyfail="${l("문장을 선택했어요. 기기의 복사 기능을 이용해 주세요.", "The text is selected. Use your device's copy command.")}">
${raw(sprite(`${inner}#`) /* 쓰인 아이콘만 */)}
${raw(inner)}
<div id="toast" class="toast" role="status" aria-live="polite" aria-atomic="true"></div>
<script src="${V2_JS_URL}" defer></script>
</body>
</html>`;
}
