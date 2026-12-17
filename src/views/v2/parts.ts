// 새 디자인 페이지들이 함께 쓰는 조각(design/mockup-v2/kit.mjs를 옮김). 글자를 돌려주므로 바깥에서 들어온 값은 esc()를 거쳐 넣는다
import { esc, ico, type L, MAIL } from "./layout";

export const sym = (n: string, c = "") => `<span class="sym${c ? ` ${c}` : ""}">${ico(n)}</span>`;

export const tag = (t: string, c = "") => `<span class="tag${c ? ` ${c}` : ""}">${t}</span>`;
export const note = (t: string, c = "", i = "info") => `<p class="notebox${c ? ` ${c}` : ""}">${ico(i)}<span>${t}</span></p>`;
/** 지금 위치. 마지막 칸은 링크가 아닌 글자 */
export const crumbs = (l: L, links: [string, string][], last = "") =>
  `<nav class="crumbs" aria-label="${l("현재 위치", "You are here")}">${[...links.map(([href, t]) => `<a href="${href}">${t}</a>`), ...(last ? [`<span>${last}</span>`] : [])].join(ico("chevron"))}</nav>`;
/** 글자를 그대로 복사하는 버튼. done은 복사한 뒤 잠깐 뜨는 안내 */
export const copyBtn = (label: string, text: string, c = "", done = "") =>
  `<button class="btn${c ? ` ${c}` : ""}" type="button" data-copytext="${esc(text)}"${done ? ` data-toast="${done}"` : ""}>${ico("copy")}<span>${label}</span></button>`;
/** 터미널에 붙여 넣을 글. 오른쪽 위에 복사 버튼 */
export const codeBox = (l: L, title: string, text: string) =>
  `<div class="codebox"><div class="codetop"><span>${title}</span>${copyBtn(l("복사", "Copy"), text, "quiet small")}</div><pre tabindex="0"><code>${esc(text)}</code></pre></div>`;

/** 작은 번호 제목 + 큰 제목 + 설명 */
export const head = (o: { id: string; h: string; num?: string; kicker?: string; p?: string }) =>
  `<div class="section-head">${o.kicker ? `<p class="kicker">${o.num ? `<span class="num">${o.num}</span> ` : ""}${o.kicker}</p>` : ""}<h2 id="${o.id}">${o.h}</h2>${o.p ? `<p>${o.p}</p>` : ""}</div>`;

export const section = (o: { id: string; h: string; num?: string; kicker?: string; p?: string; anchor?: string; cls?: string }, body: string) =>
  `<section class="section${o.cls ? ` ${o.cls}` : ""}"${o.anchor ? ` id="${o.anchor}"` : ""} aria-labelledby="${o.id}">${head(o)}\n${body}</section>`;

/** 페이지 맨 위 큰 제목 묶음. side가 있으면 오른쪽에 그림을 둔다 */
export const overview = (left: string, side = "", cls = "") =>
  `<div class="overview"><div class="wrap"><div class="ph${side ? " split" : ""}${cls ? ` ${cls}` : ""}"><div>${left}</div>${side}</div></div></div>`;

export type Go = { href: string; icon: string; t: string; s: string; end?: string };
/** 「이어서 보기」 큰 버튼들. 첫 버튼이 가장 눈에 띈다 */
export const goGrid = (title: string, items: Go[]) =>
  `<section class="goto" aria-label="${title.replace(/<br>/g, " ")}"><h2>${title}</h2><div class="go-grid">${items
    .map((x, i) => `<a class="go${i ? "" : " main"}" href="${x.href}">${sym(x.icon, i ? "small cool" : "small")}<span><b>${x.t}</b><small>${x.s}</small></span>${ico(x.end ?? "right")}</a>`)
    .join("")}</div></section>`;

export const faq = (l: L, num: string, items: [string, string][]) =>
  `<section class="section" aria-label="${l("자주 묻는 질문", "Frequently asked questions")}"><div class="faq-layout"><div class="section-head"><p class="kicker"><span class="num">${num}</span> ${l("더 궁금한 점", "More questions")}</p><h2>${l("자주 묻는 질문", "Frequently asked questions")}</h2></div><div class="faq">${items
    .map(([q, a], i) => `<details${i ? "" : " open"}><summary>${q}</summary><div class="faq-answer">${a}</div></details>`)
    .join("")}</div></div></section>`;

/** 왼쪽 목차 + 오른쪽 긴 글 */
export const reader = (l: L, toc: [string, string][], body: string) =>
  `<div class="reader"><nav class="toc" aria-label="${l("이 페이지에서", "On this page")}"><b>${l("이 페이지에서", "On this page")}</b>${toc.map(([id, t]) => `<a href="#${id}">${t}</a>`).join("")}</nav><article class="prose">${body}</article></div>`;

/** 가로 막대. self는 강조 */
export const hbars = (label: string, rows: { t: string; n: number; v: string; self?: boolean }[]) =>
  `<ul class="hbars" style="--all:100" aria-label="${label}">${rows.map((r) => `<li class="rivalx${r.self ? " self" : ""}"><span>${r.t}</span><span class="bar" aria-hidden="true"><i style="--n:${r.n}"></i></span><b>${r.v}</b></li>`).join("")}</ul>`;

/** 한 칸이 하나인 격자(연구 1호의 86곳) */
export const cells = (total: number, on: number) => `<div class="grid86" aria-hidden="true">${Array.from({ length: total }, (_, i) => (i < on ? '<i class="on"></i>' : "<i></i>")).join("")}</div>`;

/** 메일 쓰기 주소. 제목과 본문을 채운다 */
export const mailto = (subject: string, body: string) => `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&amp;body=${encodeURIComponent(body)}`;
