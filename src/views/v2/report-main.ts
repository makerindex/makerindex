// 고객용 리포트의 본문(할 일 59). 모양과 순서는 샘플 리포트(sample-main.ts)와 같고, 글과 숫자는 조사 결과(ReportData)에서만 나온다.
// 숫자를 다시 세거나 짐작해서 말하지 않는다: 확인하지 않은 것은 「확인하지 않았어요」 「판단할 수 없어요」라고 적는다.
// 이름, 질문, AI 답, 출처는 모두 바깥에서 온 글이라 반드시 esc()를 거친다.
import type { Lang } from "../../i18n";
import { nameFinder } from "../../lib/mention";
import { MODELS, prices } from "../../lib/plans";
import { type AiName, type Mode, type ReportAnswer, type ReportAnswers, type ReportData, type ReportItem, type ReportTask, type Tier, add, meOf, openOf, webOf } from "../../lib/report";
import { dayText, foldAt, withJosa } from "./ask-parts";
import { PAGE_CHECKS } from "./free-say";
import { esc, ico, type L, pick, urlFor } from "./layout";
import { noteJump, reportNotes } from "./notes";
import { copyBtn, crumbs, note, tag } from "./parts";
import { learnedPanel } from "./report-learned";

export type ReportLinks = {
  /** 질문 하나의 답 전부를 보는 주소. 없으면 링크를 만들지 않는다 */
  answers?: (questionId: string) => string;
  /** 리포트 첫 화면(답 페이지에서 돌아갈 곳) */
  home?: string;
  /** 주문 화면으로 돌아갈 곳. 공유 받은 사람에게는 없다 */
  order?: string;
  /** 공유 켜기·끄기 같은 상자(주문한 사람에게만) */
  box?: string;
  /** 「했어요」 표시를 이 브라우저에 적어 둘 이름. 공유 화면에는 주문 번호가 보이지 않게 따로 준다 */
  keep?: string;
  /** 답 전체를 글 파일로 받는 주소 */
  file?: string;
  /** 1년 안에 같은 사이트로 받은 지난 리포트(주문한 사람에게만 전후 비교로 보인다) */
  prev?: ReportData;
};

/** 지난 조사와 비교(12/17 대표 확정: 1년 안에 다시 맡긴 고객 모두). 숫자만 나란히 놓고, 오차 안의 차이는 그렇다고 적는다 */
export function compareMain(d: ReportData, p: ReportData): string {
  const lang = d.lang, l = pick(lang), now = meOf(d), was = meOf(p);
  const day = reportDay(lang, p.from);
  const rate = (r: { pct: number | null; hit: number; n: number }) => (r.pct === null ? "–" : `${r.pct}%`);
  const move = (a: number | null, b: number | null, margin: number) => {
    if (a === null || b === null) return "";
    const gap = b - a;
    if (!gap) return tag(l("같음", "Same"));
    if (Math.abs(gap) <= margin) return tag(l(`${gap > 0 ? "+" : ""}${gap}%p · 오차 안`, `${gap > 0 ? "+" : ""}${gap} pts · within margin`));
    return tag(l(`${gap > 0 ? "+" : ""}${gap}%p`, `${gap > 0 ? "+" : ""}${gap} pts`), gap > 0 ? "good" : "warn");
  };
  const rows: [string, string, string, string][] = [[l("웹을 검색한 답에 나온 비율", "Mentioned in answers with web search"), `${rate(was)} <small>${was.hit}/${was.n}</small>`, `${rate(now)} <small>${now.hit}/${now.n}</small>`, move(was.pct, now.pct, Math.max(was.margin ?? 0, now.margin ?? 0))]];
  for (const w of d.ways.filter((x) => x.mode === "web")) {
    const o = p.ways.find((x) => x.mode === "web" && x.ai === w.ai);
    if (o) rows.push([l(`${w.ai}의 답`, `${w.ai} answers`), `${rate(o)}`, `${rate(w)}`, move(o.pct, w.pct, Math.max(o.margin ?? 0, w.margin ?? 0))]);
  }
  const ok = (x: ReportData, area: ReportItem["area"]) => { const xs = (x.site?.items ?? []).filter((i) => i.area === area); return xs.length ? { ok: xs.filter((i) => i.state === "ok").length, of: xs.length } : null; };
  for (const [area, name] of [["page", l("페이지 점검 통과", "Page checks passed")], ["security", l("보안 점검 통과", "Security checks passed")]] as const) {
    const a = ok(p, area), b = ok(d, area);
    if (a && b) rows.push([name, `${a.ok}/${a.of}`, `${b.ok}/${b.of}`, b.ok / b.of > a.ok / a.of ? tag(l("나아짐", "Better"), "good") : b.ok / b.of < a.ok / a.of ? tag(l("줄어듦", "Worse"), "warn") : tag(l("같음", "Same"))]);
  }
  rows.push([l("고칠 것", "Things to fix"), l(`${p.tasks.length}건`, String(p.tasks.length)), l(`${d.tasks.length}건`, String(d.tasks.length)), ""]);
  const same = (x: ReportData) => openOf(x).map((q) => q.text).sort().join("\n");
  const differ = same(d) !== same(p) || p.plan !== d.plan;
  return `<section class="panel pad before-after" id="before-after" aria-labelledby="ba-title"><h2 id="ba-title" class="panel-title">${l(`${day} 조사와 비교했어요`, `Compared with your analysis from ${day}`)}</h2>
<table class="ba-table"><thead><tr><th scope="col">${l("항목", "Item")}</th><th scope="col">${l("지난번", "Before")}</th><th scope="col">${l("이번", "Now")}</th><th scope="col"><span class="sr">${l("변화", "Change")}</span></th></tr></thead><tbody>${rows.map(([a, b, c, m]) => `<tr><th scope="row">${a}</th><td class="num" data-l="${l("지난번", "Before")}">${b}</td><td class="num" data-l="${l("이번", "Now")}">${c}</td><td>${m}</td></tr>`).join("")}</tbody></table>
<p class="mini">${differ ? l("이번에는 질문이나 상품이 지난번과 달라서, 비율의 차이에는 질문이 바뀐 영향도 섞여 있어요. ", "The questions or plan differ from last time, so part of any change comes from that. ") : ""}${l("AI의 답은 물을 때마다 조금씩 달라서, 오차 안의 차이는 우연일 수 있어요.", "AI answers vary a little each time, so a change within the margin may be chance.")}</p></section>`;
}

const KST = 9 * 36e5;
/** 한국어 리포트의 날짜는 한국 시간으로 */
export const reportDay = (lang: Lang, iso: string) => dayText(lang, lang === "ko" ? new Date(Date.parse(iso) + KST).toISOString() : iso);
const yearLater = (iso: string) => { const d = new Date(iso); d.setUTCFullYear(d.getUTCFullYear() + 1); return d.toISOString(); };
export const tierName = (l: L, t: Tier) => ({ light: l("가벼운 모델", "Light models"), mid: l("중간 모델", "Mid-tier models"), top: l("상위 모델", "Top models") })[t];
export const planLabel = (l: L, p: ReportData["plan"]) => ({ basic: l("기본", "Basic"), standard: l("표준", "Standard"), deep: l("정밀", "In-depth") })[p];
const modelName = (id: string) => MODELS.find((m) => m.id === id)?.full ?? id;
const and = (lang: Lang, xs: string[]) => (lang === "ko" ? xs.join(", ") : xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
/** 받침에 맞는 와/과로 잇기: ChatGPT와 Claude */
const pair = (lang: Lang, xs: string[]) => (lang === "ko" && xs.length === 2 ? `${withJosa(xs[0]!, "과", "와")} ${xs[1]}` : and(lang, xs));
const pct = (n: number, of: number) => (of ? Math.round((100 * n) / of) : 0);

/** 비율을 말로: 다섯 번에 한 번쯤. 0과 전부는 따로 말한다 */
export function often(l: L, hit: number, n: number): string {
  const p = hit / n;
  if (p >= 1) return l("물을 때마다", "every time");
  if (p >= 0.95) return l("거의 매번", "almost every time");
  if (p < 0.035) return l("아주 드물게", "very rarely");
  const said: [number, string, string][] = [
    [1 / 20, "스무 번에 한 번쯤", "about once in 20 answers"],
    [1 / 10, "열 번에 한 번쯤", "about once in 10 answers"],
    [1 / 5, "다섯 번에 한 번쯤", "about one time in five"],
    [1 / 4, "네 번에 한 번쯤", "about one time in four"],
    [1 / 3, "세 번에 한 번쯤", "about one time in three"],
    [2 / 5, "다섯 번에 두 번쯤", "about two times in five"],
    [1 / 2, "두 번에 한 번쯤", "about half the time"],
    [3 / 5, "다섯 번에 세 번쯤", "about three times in five"],
    [2 / 3, "세 번에 두 번쯤", "about two times in three"],
    [3 / 4, "네 번에 세 번쯤", "about three times in four"],
    [9 / 10, "열 번에 아홉 번쯤", "about nine times in ten"],
  ];
  const [, ko, en] = said.reduce((a, b) => (Math.abs(b[0] - p) < Math.abs(a[0] - p) ? b : a));
  return l(ko, en);
}

const jump = (href: string, t: string, up = false) => `<a class="text-link" href="${href}">${t}${ico(up ? "up" : "right")}</a>`;
const out = (url: string, t: string) => (/^https?:\/\//.test(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener nofollow">${t}${ico("external")}</a>` : t);
const bar = (hit: number, all: number, c = "brand-bar") => `<span class="bar ${c}" aria-hidden="true" style="--all:${all || 1}"><i style="--n:${hit}"></i></span>`;
const head = (o: { num: string; kicker: string; id: string; h: string; p?: string }) =>
  `<div class="section-head"><p class="kicker"><span class="num">${o.num}</span> ${o.kicker}</p><h2 id="${o.id}">${o.h}</h2>${o.p ? `<p>${o.p}</p>` : ""}</div>`;
const status = (l: L, s: "ok" | "no" | "na" | "info") =>
  s === "ok" ? `<span class="status" role="img" aria-label="${l("통과", "Passed")}">✓</span>` : s === "no" ? `<span class="status issue" role="img" aria-label="${l("고칠 것", "To fix")}">!</span>` : s === "info" ? `<span class="status info" role="img" aria-label="${l("참고", "Note")}">i</span>` : `<span class="status info" role="img" aria-label="${l("확인 못 함", "Not checked")}">?</span>`;

/** 글 속의 서비스 이름에 표시하기. 이름이 여러 개면 모두 */
export function marker(s: ReportData["service"]): RegExp {
  return new RegExp([nameFinder(s.name, s.host), ...s.aliases.map((a) => nameFinder(a))].map((r) => r.source).join("|"), "giu");
}
const light = (re: RegExp, t: string) => {
  let o = "", at = 0;
  for (const m of t.matchAll(re)) {
    o += `${esc(t.slice(at, m.index))}<mark>${esc(m[0])}</mark>`;
    at = m.index + m[0].length;
  }
  return o + esc(t.slice(at));
};
const sourceName = (s: string) => { try { return new URL(s).hostname.replace(/^www\./, ""); } catch { return s; } };
/** 주소와 경로까지(질문별 근거에서 같은 사이트의 다른 페이지를 나눠 보이려고) */
const pageName = (s: string) => { try { const u = new URL(s), p = `${u.hostname.replace(/^www\./, "")}${u.pathname.replace(/\/$/, "")}`; return [...p].length > 46 ? `${[...p].slice(0, 45).join("")}…` : p; } catch { return s; } };

/** AI 답 하나. judge: 이름이 나왔는지 표시할지(이름을 넣어 물은 답에는 늘 나오므로 표시하지 않는다) */
export function answerCard(lang: Lang, d: ReportData, a: ReportAnswer, o: { q?: string; say?: string; judge: boolean }): string {
  const l = pick(lang), re = marker(d.service);
  const at = foldAt(lang, a.text, a.text.search(re));
  const body = at ? `${light(re, a.text.slice(0, at).trimEnd())}<details class="rest"><summary>${l("답 전체 보기", "Show the full answer")}</summary><div>${light(re, a.text.slice(at).replace(/^[ \n]/, ""))}</div></details>` : light(re, a.text);
  const N = d.service.name;
  return `<article class="answer-example"><div class="answer-meta"><strong>${a.ai}</strong>${tag(a.mode === "memory" ? l("검색 안 함", "No search") : a.searched ? l("웹 검색함", "Searched the web") : l("검색하지 않고 답함", "Didn't search"), a.mode === "web" && a.searched ? "good" : "")}${o.judge ? tag(a.hit ? `${ico("check")}${l(`${esc(withJosa(N, "이", "가"))} 나왔어요`, `Mentions ${esc(N)}`)}` : l("안 나왔어요", "No mention"), a.hit ? "good" : "") : ""}<small>${esc(modelName(a.model))}${a.of > 1 ? l(` · ${a.of}번 중 ${a.run}번째`, ` · ${a.run} of ${a.of}`) : ""}</small></div>
${o.q ? `<h4>${esc(o.q)}</h4>` : ""}<blockquote>${body || l("(빈 답)", "(empty answer)")}</blockquote>${a.cut ? `<p class="mini">${l("길이 제한 때문에 끝이 잘린 답이에요.", "This answer was cut off by a length limit.")}</p>` : ""}${a.names?.length ? `<p class="from with"><span>${l("함께 나온 비교 서비스", "Also named")}</span>${a.names.map((n) => `<b>${esc(n)}</b>`).join("")}</p>` : ""}${a.sources.length ? `<p class="from"><span>${l("AI가 알려 준 출처", "Sources AI gave")}</span>${a.sources.map((s) => out(s, esc(sourceName(s)))).join("")}</p>` : ""}${o.say ? `<p class="finding-answer">${ico("flag")}<span>${esc(o.say)}</span></p>` : ""}</article>`;
}

export function reportMain(d: ReportData, links: ReportLinks = {}): string {
  const lang = d.lang, l = pick(lang), u = urlFor(lang), P = prices(lang);
  const N = esc(d.service.name), j = (b: string, w: string) => esc(withJosa(d.service.name, b, w));
  const open = openOf(d), named = d.questions.filter((q) => q.named);
  const me = meOf(d), web = { n: me.n, hit: me.hit }, memory = add(d.ways.filter((w) => w.mode === "memory"));
  const webAis = [...new Set(d.ways.filter((w) => w.mode === "web").map((w) => w.ai))], memAis = [...new Set(d.ways.filter((w) => w.mode === "memory").map((w) => w.ai))];
  const day = reportDay(lang, d.from), lastDay = reportDay(lang, d.to), days = day === lastDay ? day : l(`${day}부터 ${lastDay}까지`, `${day} to ${lastDay}`);
  const times = (n: number) => l(`${n}번`, `${n} ${n === 1 ? "time" : "times"}`);
  const zero = open.filter((q) => webOf(q).n && !webOf(q).hit), asked = open.filter((q) => webOf(q).n);
  const numOf = new Map(d.questions.map((q, i) => [q.id, i + 1]));
  const taskId = (key: string) => `task${d.tasks.findIndex((t) => t.key === key) + 1}`;
  const taskFor = (from: string) => d.tasks.filter((t) => t.from === from);
  const perAi = Math.max(0, ...open.flatMap((q) => q.ways.filter((w) => w.mode === "web").map((w) => w.n)));

  // ── 맨 위: 결론 ──
  const h1 = !web.n
    ? l(`${N} 조사 결과예요`, `Your report for ${N}`)
    : !web.hit
      ? l(`웹을 검색한 답에 ${j("이", "가")} <em>한 번도 안 나왔어요</em>`, `With web search,<br><em>${N} never came up</em>`)
      : l(`웹을 검색한 답에<br>${j("이", "가")} <em>${often(l, web.hit, web.n)}</em> 나와요`, `With web search, ${N} comes up<br><em>${often(l, web.hit, web.n)}</em>`);
  const ring = 2 * Math.PI * 72, part = web.n ? (web.hit / web.n) * ring : 0;
  const dial = `<div class="score-dial"><svg viewBox="0 0 184 184" aria-hidden="true"><defs><linearGradient id="dial-mint" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#90f5d6"/><stop offset="1" stop-color="#30d6ad"/></linearGradient></defs><circle cx="92" cy="92" r="86" fill="none" stroke="#254440" stroke-width="1"/><circle cx="92" cy="92" r="72" fill="none" stroke="#253b44" stroke-width="15"/>${part ? `<circle cx="92" cy="92" r="72" fill="none" stroke="url(#dial-mint)" stroke-width="15" stroke-linecap="${part > ring * 0.97 ? "butt" : "round"}" stroke-dasharray="${part.toFixed(1)} ${(ring - part).toFixed(1)}" transform="rotate(-90 92 92)"/>` : ""}</svg><div class="score-value"><strong>${me.pct ?? "–"}<span>%</span></strong><small>${l("나온 비율", "Mention rate")}</small></div></div>`;
  const memSay = !memory.n ? "" : !memory.hit ? l("학습한 지식만으로는 한 번도 나오지 않았어요.", "From memory alone, it never came up.") : pct(memory.hit, memory.n) < 5 ? l("학습한 지식만으로는 거의 나오지 않아요.", "From memory alone, it hardly comes up.") : l("학습한 지식만으로 답한 거예요.", "Answered from memory alone.");
  const score = `<figure class="score" aria-label="${l(`웹을 검색한 답 ${web.n}개 중 ${web.hit}개에 나왔어요. 검색하지 않은 답에서는 ${memory.n}개 중 ${memory.hit}개에 나왔어요.`, `Mentioned in ${web.hit} of ${web.n} answers with web search, and in ${memory.hit} of ${memory.n} without.`)}">${dial}<figcaption class="score-notes"><div class="score-note web"><div class="score-note-top"><span>${l("웹 검색함", "Web search")}</span><strong class="num">${web.hit} / ${web.n}</strong></div><p>${l(`지금 웹을 읽고 답했어요. 오차는 ±${me.margin}%p예요.`, `AI read the web before answering. Margin: ±${me.margin} points.`)}</p></div>${memory.n ? `<div class="score-note"><div class="score-note-top"><span>${l("검색 안 함", "No search")}</span><strong class="num">${memory.hit} / ${memory.n}</strong></div><p>${memSay}</p></div>` : ""}</figcaption></figure>`;

  const rivals = d.compare.filter((c) => !c.me), top = d.compare[0]!;
  const near = rivals.filter((c) => c.pct !== null && me.pct !== null && (c.hit || me.hit) && Math.abs(c.pct - me.pct) <= Math.max(c.margin ?? 0, me.margin ?? 0)).sort((a, b) => Math.abs(a.hit - me.hit) - Math.abs(b.hit - me.hit))[0];
  const tie = d.compare.filter((c) => c.hit === top.hit).length > 1;
  const versus = rivals.length
    ? `<section class="panel comparison" aria-labelledby="comparison-title"><h2 id="comparison-title">${!top.hit ? l("비교한 서비스도 나오지 않았어요", "The products you compare with didn't come up either") : tie && me.hit === top.hit ? l(`${j("이", "가")} 가장 자주 나온 곳 중 하나예요`, `${N} is among the most mentioned`) : top.me ? l(`${j("이", "가")} 가장 자주 나왔어요`, `${N} comes up the most`) : l(`가장 자주 나온 건 ${esc(withJosa(top.name, "이에요", "예요"))}`, `${esc(top.name)} comes up the most`)}</h2>
<p class="comparison-caption">${l(`${pair(lang, webAis)}가 웹을 검색한 답 ${web.n}개에서 나온 비율이에요.`, `Share of the ${web.n} answers where ${pair(lang, webAis)} searched the web.`)}</p>
<ul class="rivals free" style="--all:${web.n || 1}" aria-label="${l("서비스별로 나온 비율", "Mention rate by product")}">${d.compare.map((c) => `<li class="rival${c.me ? " self" : ""}"><span>${esc(c.name)}</span><span class="bar" aria-hidden="true"><i style="--n:${c.hit}"></i></span><b>${c.pct ?? "–"}%</b></li>`).join("")}</ul>
<p class="comparison-foot">${near ? l(`${j("과", "와")} ${esc(near.name)}의 차이는 오차 안이라 우연일 수 있어요.`, `The gap between ${N} and ${esc(near.name)} is within the margin, so it may be chance.`) : l("한 답에 여러 서비스가 함께 나올 수 있어요.", "One answer can mention several products.")}</p>
<details class="detail-line"><summary>${l("AI별 횟수 보기", "See counts by AI")}</summary><div class="detail-body"><table class="comparison-table"><caption class="sr">${l("웹을 검색한 답에서 각 서비스가 나온 횟수", "Mentions in answers with web search")}</caption><thead><tr><th scope="col">${l("서비스", "Product")}</th>${webAis.map((a) => `<th scope="col">${a}</th>`).join("")}<th scope="col">${l("합계", "Total")}</th></tr></thead><tbody>${d.compare.map((c) => `<tr${c.me ? ' class="mine"' : ""}><td>${esc(c.name)}${c.me ? `<small>${l("내 서비스", "Your product")}</small>` : ""}</td>${webAis.map((a) => { const b = c.by.find((x) => x.ai === a); return `<td>${b ? `${b.hit}/${b.n}` : "–"}</td>`; }).join("")}<td>${c.hit}/${c.n}</td></tr>`).join("")}</tbody></table><p class="mini">${l(`오차는 ${d.compare.map((c) => `${esc(c.name)} ±${c.margin}%p`).join(", ")}예요. %p는 두 비율 사이의 차이를 나타내는 단위예요.`, `Margins: ${d.compare.map((c) => `${esc(c.name)} ±${c.margin}`).join(", ")} percentage points.`)}</p></div></details></section>`
    : `<section class="panel comparison" aria-labelledby="comparison-title"><h2 id="comparison-title">${l("AI별로 나온 비율이에요", "Mention rate by AI")}</h2><p class="comparison-caption">${l("웹을 검색한 답에서 셌어요. 비교할 서비스는 정하지 않았어요.", "From answers with web search. No products were chosen for comparison.")}</p><ul class="rivals">${d.ways.filter((w) => w.mode === "web").map((w) => `<li class="rival self"><span>${w.ai}</span>${bar(w.hit, w.n, "")}<b>${w.pct ?? "–"}%</b></li>`).join("")}</ul></section>`;

  const first = d.tasks[0];
  const priority = `<aside class="priority" aria-labelledby="first-priority"><div class="zero-block"><div class="zero-top"><span>${l("한 번도 안 나온 질문", "Never mentioned")}</span><strong>${zero.length} <small>/ ${asked.length}</small></strong></div><div class="segments" aria-hidden="true">${asked.map((q) => `<i class="${webOf(q).hit ? "" : "issue"}"></i>`).join("")}</div></div><div>${first ? `<h2 id="first-priority">${l("먼저 할 일:", "Start here:")} <em>${esc(first.todo)}</em></h2><p>${esc(first.why)}</p></div><a href="#task1" class="btn primary">${l("첫 번째 할 일 보기", "See the first task")}${ico("down")}</a>` : `<h2 id="first-priority">${l("이번 조사에서 고칠 것을 찾지 못했어요", "We found nothing to fix this time")}</h2><p>${l("질문별 결과와 AI가 답한 원문을 살펴보세요.", "Look through the results by question and the full answers.")}</p></div>`}</aside>`;

  const nav = `<nav class="contents" aria-label="${l("리포트 목차", "Report contents")}"><a href="#questions">${l("질문별 결과", "By question")}</a><a href="#diagnosis">${l("사이트 점검", "Site checks")}</a><a href="#models">${l("AI별 결과", "By AI")}</a><a href="#sources">${l("이름과 출처", "Sources")}</a><a href="#tasks">${l("고칠 것", "To fix")} <span>${l(`${d.tasks.length}건`, String(d.tasks.length))}</span></a><a href="#evidence">${l("원문과 조사 정보", "Answers")}</a></nav>`;
  const hero = `<div class="overview"><div class="wrap"><div class="meta">${crumbs(l, links.order ? [[links.order, l("내 주문", "Your order")]] : [], "").replace("</nav>", `${links.order ? ico("chevron") : ""}<strong aria-current="page">${N}</strong><span class="domain">${esc(d.service.about ? `${d.service.about} · ${d.service.host}` : d.service.host)}</span></nav>`)}<div class="meta-end">${tag(planLabel(l, d.plan))}<time class="date-desktop" datetime="${d.from.slice(0, 10)}">${l(`${day} 조사`, `Measured ${day}`)}</time><button class="btn quiet small with-js" type="button" data-print data-toast="${l("인쇄 화면에서 PDF로 저장할 수 있어요.", "You can save it as a PDF from the print window.")}">${ico("download")}${l("PDF로 저장", "Save as PDF")}</button></div></div>
<p class="phone-date">${planLabel(l, d.plan)} · ${l(`${day} 조사`, `Measured ${day}`)} · ${esc(d.service.host)}</p>${links.box ?? ""}<div class="hero-grid"><section class="hero-lead" aria-labelledby="headline"><h1 id="headline">${h1}</h1><p class="hero-scope">${l(`질문에 ${j("이라는", "라는")} 이름은 넣지 않았어요.`, `None of these questions mentioned ${N} by name.`)}</p>${score}</section>${versus}${priority}</div>${nav}</div></div>`;

  // ── 01 질문별 ──
  const max = Math.max(1, ...asked.map((q) => webOf(q).n)), best = asked.reduce((a, b) => (webOf(b).hit > webOf(a).hit ? b : a), asked[0]!);
  const qHead = !asked.length
    ? l("질문별 결과예요", "Results by question")
    : zero.length === asked.length
      ? l(`질문 ${asked.length}개 모두에서<br>나오지 않았어요`, `It didn't come up<br>in any of the ${asked.length} questions`)
      : !zero.length
        ? l("모든 질문에서<br>한 번 이상 나왔어요", "It came up at least once<br>in every question")
        : l(`질문 ${asked.length - zero.length}개에서는 나오고,<br>${zero.length}개에서는 빠졌어요`, `It came up in ${asked.length - zero.length} questions<br>and was missing from ${zero.length}`);
  const chart = web.hit
    ? `<figure class="question-figure" aria-labelledby="question-chart-title"><div class="plot-frame"><div class="axis-label a10" aria-hidden="true">${max}</div><div class="axis-label a0" aria-hidden="true">0</div><ol class="qplot free" style="--qs:${asked.length};--qmax:${max}">${asked.map((q) => { const h = webOf(q).hit; return `<li class="qcol${h ? "" : " zero problem"}" style="--q:${h}"><span class="qname">${q.label ? esc(q.label) : l(`<span>${numOf.get(q.id)}번</span>`, `<span>Q${numOf.get(q.id)}</span>`)}</span><span class="qfill"><b>${h}</b></span></li>`; }).join("")}</ol></div></figure>`
    : "";
  const groups = d.groups.length
    ? `<div class="topic-links">${d.groups.map((g) => { const r = add(g.questions.map((id) => webOf(d.questions.find((q) => q.id === id)!))); return `<article class="topic"><div class="topic-heading"><h4>${esc(g.title)}</h4><strong>${r.hit} <small>/ ${r.n}</small></strong></div><p>${esc(g.why)} ${l(`${g.questions.map((id) => `${numOf.get(id)}번`).join(", ")} 질문이에요.`, `Questions ${g.questions.map((id) => numOf.get(id)).join(", ")}.`)}</p>${g.task && d.tasks.some((t) => t.key === g.task) ? jump(`#${taskId(g.task)}`, l("할 일 보기", "See the task")) : ""}</article>`; }).join("")}</div>`
    : "";
  const hits = (ai: AiName, w?: { n: number; hit: number }) => (w?.n ? `<span class="hits free" style="--n:${w.hit};--of:${w.n}" aria-label="${l(`${ai} ${w.n}번 중 ${w.hit}번`, `${ai}: ${w.hit} of ${w.n}`)}"><span class="model">${ai}</span><i aria-hidden="true"></i>${w.hit}/${w.n}</span>` : `<span class="hits"><span class="model">${ai}</span>${l("답 없음", "No answer")}</span>`);
  const more = (q: { id: string; answers: number }) => (links.answers && q.answers ? `<a class="all-answers" href="${esc(links.answers(q.id))}">${l(`답 ${q.answers}개 읽기`, `Read all ${q.answers} answers`)}${ico("right")}</a>` : "");
  const rows = `<div class="qtable-head" aria-hidden="true"><span>${l("번호", "No.")}</span><span>${l("실제로 물은 질문", "The question we asked")}</span>${webAis.map((a) => `<span>${a}</span>`).join("")}</div>
<ol class="question-list" id="question-rows">${open.map((q) => `<li data-result="${webOf(q).hit ? "yes" : "no"}"><span class="qtype"><span class="num">${String(numOf.get(q.id)).padStart(2, "0")}</span></span><span class="qtext">${esc(q.text)}${more(q)}</span>${webAis.map((a) => hits(a, q.ways.find((w) => w.mode === "web" && w.ai === a))).join("")}</li>`).join("")}</ol>`;
  const filter = zero.length && zero.length < asked.length
    ? `<div class="filter with-js flex" role="group" aria-label="${l("나온 질문만 보거나 안 나온 질문만 보기", "Filter by result")}"><button type="button" data-filter="all" aria-pressed="true">${l(`전체 ${open.length}개`, `All ${open.length}`)}</button><button type="button" data-filter="yes" aria-pressed="false">${l(`나옴 ${asked.length - zero.length}개`, `Mentioned ${asked.length - zero.length}`)}</button><button type="button" data-filter="no" aria-pressed="false">${l(`안 나옴 ${zero.length}개`, `Not mentioned ${zero.length}`)}</button></div>`
    : "";
  const list = `${filter}${rows}<p class="mini qfoot">${l(`작은 칸 하나가 답 한 개예요. 색을 채운 칸만큼 ${j("이", "가")} 나왔어요.`, `Each small box is one answer. Filled boxes mention ${N}.`)}</p>`;
  const questions = `<section class="report-section" id="questions" aria-labelledby="questions-title">${head({ num: "01", kicker: l("질문별 결과", "By question"), id: "questions-title", h: qHead, p: perAi ? l(`${pair(lang, webAis)}에 같은 질문을 ${perAi}번씩 물었어요. 모두 웹을 검색하게 했어요.`, `We asked ${pair(lang, webAis)} each question ${perAi} times, with web search on.`) : "" })}
${chart || groups ? `<div class="panel question-panel">${chart ? `<div class="question-top"><h3 class="panel-title" id="question-chart-title">${l(`${numOf.get(best.id)}번 질문에서 가장 자주 나왔어요`, `Question ${numOf.get(best.id)} did best`)}</h3><p class="chart-unit">${l(`질문마다 답 ${max}개 중 ${j("이", "가")} 나온 횟수예요.`, `Answers mentioning ${N}, out of ${max} per question.`)}</p></div>${chart}` : ""}${groups}</div>` : ""}
${chart ? `<details class="panel fold-panel" id="question-detail" open><summary><span class="summary-title">${l(`질문 ${open.length}개 전체 보기`, `All ${open.length} questions`)} <small>${l("웹 검색 · 이름 없이 물은 답", "Web search, no name given")}</small></span></summary><div class="detail-body">${list}</div></details>` : `<div class="panel pad" id="question-detail">${list}</div>`}</section>`;

  // ── 02 사이트 점검 ──
  const items = d.site?.items ?? [], page = items.filter((i) => i.area === "page"), security = items.filter((i) => i.area === "security"), scrape = items.filter((i) => i.area === "scrape");
  const n = (xs: ReportItem[], s: ReportItem["state"]) => xs.filter((i) => i.state === s).length;
  const searched = d.searches.filter((s) => s.result !== "none");
  const missed = searched.filter((s) => s.result === "out").map((s) => s.ai), absent = pair(lang, missed), absentEn = and(lang, missed.map((a) => `${a}'s`));
  const SAY: Record<"in" | "out" | "unsure", [string, string, string]> = { in: [l("나와요", "Found"), "", "ok"], out: [l("안 나와요", "Not found"), "warn", "no"], unsure: [l("판단할 수 없음", "Can't tell"), "idea", "na"] };
  const engine = (name: string, e: { n: number; of?: number } | null) => (e ? `<div class="search-line wide"><span>${name}</span><strong class="num">${e.of ? `${e.n} / ${e.of}` : l(`${e.n}개`, String(e.n))}</strong></div>` : "");
  const anyEngine = d.engines.google || d.engines.bing;
  const pageHead = !page.length ? l("페이지는 점검하지 않았어요", "Pages weren't checked") : "";
  const stages = `<div class="panel diagnosis" aria-label="${l("읽기, 검색, 추천의 세 단계 진단", "Three stages: reading, search, recommendation")}">
<article class="stage"><h3>${l("글을 읽을 수 있나요?", "Can AI read your page?")}</h3>${page.length ? `<div class="stage-number">${n(page, "ok")} <small>${l(`/ ${page.length}개 통과`, `/ ${page.length} passed`)}</small></div><div class="segments" aria-hidden="true">${page.map((i) => `<i class="${i.state === "ok" ? "" : i.state === "no" ? "issue" : i.state === "info" ? "info" : "off"}"></i>`).join("")}</div><p>${n(page, "no") ? l(`고칠 것이 ${n(page, "no")}개 있어요.`, `${n(page, "no")} to fix.`) : n(page, "na") ? l(`${n(page, "na")}개는 확인하지 못했어요.`, `We couldn't check ${n(page, "na")}.`) : n(page, "info") ? l(`고칠 것은 없고, 참고할 것이 ${n(page, "info")}개 있어요.`, `Nothing to fix, and ${n(page, "info")} to note.`) : l("AI가 페이지를 읽는 데 막히는 곳을 찾지 못했어요.", "We found nothing that stops AI from reading your page.")}</p>` : `<p>${pageHead}</p>`}</article>
<article class="stage"><h3>${l("AI의 검색에 나오나요?", "Is it in AI's search?")}</h3>${searched.length ? `<div class="search-block">${searched.map((s) => `<div class="search-line wide"><span>${s.ai}</span>${tag(SAY[s.result as "in" | "out" | "unsure"][0], s.result === "in" ? "good" : SAY[s.result as "in" | "out" | "unsure"][1])}</div>`).join("")}${engine("Google", d.engines.google)}${engine("Bing", d.engines.bing)}</div><p>${searched.some((s) => s.result === "out") ? l("내 사이트가 검색에 안 나오면 AI가 답에 쓰기 어려워요.", "If your site isn't in the search AI uses, it's hard for AI to bring it up.") : searched.every((s) => s.result === "in") ? l("확인한 AI의 검색에서 모두 내 사이트가 나왔어요.", "Your site showed up in every AI search we checked.") : l("확인한 것만으로는 판단할 수 없는 곳이 있어요.", "Some checks weren't enough to tell.")}</p>` : `<p>${l("이번 조사에서는 확인하지 않았어요.", "We didn't check this.")}</p>`}</article>
<article class="stage"><h3>${l("AI가 추천하나요?", "Does AI bring it up?")}</h3><div class="stage-number">${me.pct ?? "–"}% <small>${l(`${web.hit} / ${web.n}번`, `${web.hit} / ${web.n}`)}</small></div>${bar(web.hit, web.n)}<p>${!web.hit ? l("이름 없이 물은 답에는 한 번도 나오지 않았어요.", "It never came up when we didn't say the name.") : zero.length ? l(`질문 ${zero.length}개에서는 한 번도 나오지 않았어요.`, `It was missing from ${zero.length} questions.`) : l("모든 질문에서 한 번 이상 나왔어요.", "It came up at least once in every question.")}</p></article></div>
<p class="diagnostic-note">${l("앞 단계를 고치면 AI가 읽을 기회는 늘지만, 답이 달라지는지는 다시 물어봐야 알아요.", "Fixing an earlier stage gives AI more to read, but only asking again shows whether the answers change.")}</p>`;

  const finding = (i: ReportItem) => { const t = d.tasks.findIndex((x) => x.key === (i.mirror ? `security:${i.mirror}` : `${i.area}:${i.key}`)); return `<div class="finding">${status(l, i.state)}<div><h4>${esc(i.name)}</h4><p>${esc(i.saw)}</p>${t >= 0 ? jump(`#task${t + 1}`, l("고치는 방법 보기", "See how to fix it")) : ""}${i.note ? noteJump(l, i.key) : ""}</div></div>`; };
  const passes = (xs: ReportItem[]) => `<ul class="pass-list">${xs.map((i) => `<li>${status(l, "ok")}<span><b>${esc(i.name)}</b><small>${esc(i.saw)}</small>${i.note ? noteJump(l, i.key) : ""}</span></li>`).join("")}</ul>`;
  const checkPanel = (id: string, xs: ReportItem[], title: string, desc: string, foot: string) => {
    const bad = xs.filter((i) => i.state === "no"), info = xs.filter((i) => i.state === "info"), na = xs.filter((i) => i.state === "na"), ok = xs.filter((i) => i.state === "ok"), show = [...bad, ...na.filter((i) => i.fix), ...info, ...na.filter((i) => !i.fix)];
    return `<article class="panel pad" id="${id}"><div class="card-head"><h3 class="panel-title">${title}</h3>${info.length ? '<span class="head-tags">' : ""}${bad.length ? tag(l(`고칠 것 ${bad.length}개`, `${bad.length} to fix`), "warn") : xs.length ? tag(l("고칠 것 없음", "Nothing to fix"), "good") : ""}${info.length ? `${tag(l(`참고 ${info.length}개`, `${info.length} to note`), "idea")}</span>` : ""}</div><p class="panel-desc">${desc}</p>${show.length ? `<div class="finding-list">${show.map(finding).join("")}</div>` : ""}${!ok.length ? "" : show.length ? `<details class="detail-line"><summary>${l(`통과한 ${ok.length}가지 보기`, `See the ${ok.length} that passed`)}</summary><div class="detail-body">${passes(ok)}</div></details>` : passes(ok)}${foot ? `<p class="mini check-foot">${foot}</p>` : ""}</article>`;
  };
  const passed = (xs: ReportItem[]) => l(`${xs.length}개 중 ${n(xs, "ok")}개를 통과했어요`, `${n(xs, "ok")} of ${xs.length} passed`);
  const checks = items.length
    ? `<div class="two-col checks">${checkPanel("page-check", page, `${l("페이지 점검은", "Page check:")} ${passed(page)}`, l("AI가 처음 받아 보는 첫 화면에서 확인했어요.", "What AI sees first on your home page."), "")}${checkPanel("security-check", security, `${l("보안 점검은", "Security check:")} ${passed(security)}`, l("밖에서 보이는 설정만 확인했어요.", "We looked only at settings visible from outside."), l("모두 통과해도 보안 문제가 전혀 없다는 뜻은 아니에요.", "Passing everything doesn't mean there are no security problems."))}</div>`
    : "";
  // 수집 로봇 점검(12/17부터): 아무 방문자나 보는 것과, 소유자 확인·동의 뒤에만 본 것을 나눠 보인다
  const scrapeCol = (t: string, xs: ReportItem[]) => {
    const show = xs.filter((i) => i.state !== "ok"), ok = xs.filter((i) => i.state === "ok");
    return `<div><h4 class="sub">${t}</h4>${show.length ? `<div class="finding-list">${show.map(finding).join("")}</div>` : ""}${!ok.length ? "" : show.length ? `<details class="detail-line"><summary>${l(`통과한 ${ok.length}가지 보기`, `See the ${ok.length} that passed`)}</summary><div class="detail-body">${passes(ok)}</div></details>` : passes(ok)}</div>`;
  };
  const scrapeBad = n(scrape, "no"), scrapeInfo = n(scrape, "info");
  const scrapePanel = scrape.length
    ? `<article class="panel pad scrape-check" id="scrape-check"><div class="card-head"><h3 class="panel-title">${l("수집 로봇 점검은", "Scraper check:")} ${passed(scrape)}</h3><span class="head-tags">${scrapeBad ? tag(l(`고칠 것 ${scrapeBad}개`, `${scrapeBad} to fix`), "warn") : tag(l("고칠 것 없음", "Nothing to fix"), "good")}${scrapeInfo ? tag(l(`참고 ${scrapeInfo}개`, `${scrapeInfo} to note`), "idea") : ""}</span></div><p class="panel-desc">${l("경쟁사가 보낸 수집 로봇이 무엇을 가져갈 수 있는지 봤어요. 「주인 확인과 동의 뒤에만 본 것」은 사이트 주인임을 확인하고 점검 동의를 받은 뒤에만 봐요.", "What a competitor's scraper could take. The checks under “Only with your consent” happen only after we confirm you own the site and you agree.")}</p><div class="scrape-split">${scrapeCol(l("아무 방문자나 볼 수 있는 것", "What any visitor can see"), scrape.filter((i) => !i.owner))}${scrapeCol(l("주인 확인과 동의 뒤에만 본 것", "Only with your consent"), scrape.filter((i) => i.owner))}</div><p class="mini check-foot">${l("공개된 페이지는 완전히 막을 수 없어요. 꼭 공개할 필요가 없는데 보이는 것을 줄이는 데 집중해요. 숨은 파일과 키는 보안 점검과 같은 결과예요.", "Public pages can't be fully protected, so we focus on what's visible without needing to be. Private files and keys are the same results as in the security check.")}</p></article>`
    : "";

  // 검색에 나오는지: AI의 검색 + 검색 엔진 등록
  const rivalSay = (s: ReportData["searches"][number]) => { const found = s.rivals.filter((r) => r.pages); return s.rivals.length ? found.length === s.rivals.length ? l(`같은 방법으로 찾은 비교 서비스 ${found.length}곳은 ${found.length > 1 ? "모두 " : ""}나왔어요.`, found.length > 1 ? `All ${found.length} products you compare with showed up the same way.` : "The product you compare with showed up the same way.") : l(`같은 방법으로 찾은 비교 서비스 ${s.rivals.length}곳 중 ${found.length}곳은 나왔어요.`, `${found.length} of the ${s.rivals.length} products you compare with showed up the same way.`) : ""; };
  const searchRow = (s: ReportData["searches"][number]) => {
    const r = s.result as "in" | "out" | "unsure";
    const say = r === "in" ? l(`내 사이트 페이지 ${s.pages}개가 나왔어요.`, `${s.pages} ${s.pages === 1 ? "page" : "pages"} from your site showed up.`) : r === "out" ? l("내 사이트를 따로 찾아도 나오지 않았어요.", "Your site didn't show up, even when we looked for it.") : l("확인한 것만으로는 있는지 없는지 판단할 수 없어요.", "What we saw isn't enough to say either way.");
    const b = d.told.brave, brave = s.ai === "Claude" && r === "out" && b ? ` ${b === "yes" ? l("Brave 검색에는 주소를 보냈다고 알려 주셨어요. 반영까지 며칠 걸릴 수 있어요.", "You told us you've submitted it to Brave Search. It can take a few days to show up.") : b === "no" ? l("Brave 검색에는 아직 주소를 보내지 않았다고 알려 주셨어요.", "You told us you haven't submitted it to Brave Search yet.") : l("Brave 검색에 주소를 보냈는지는 확인하지 못했어요.", "We couldn't confirm whether you've submitted it to Brave Search.")}` : "";
    return `<div class="finding">${status(l, r === "in" ? "ok" : r === "out" ? "no" : "na")}<div><h4>${l(`${s.ai}의 검색`, `${s.ai}'s search`)}</h4><p>${say} ${r === "unsure" ? "" : rivalSay(s)}${brave}</p></div></div>`;
  };
  const engineRow = (name: "Google" | "Bing", e: { n: number; of?: number; at: string } | null, told: "yes" | "no" | "unknown") => {
    if (e) return `<div class="finding">${status(l, e.of && e.n < e.of ? "no" : "ok")}<div><h4>${name}</h4><p>${e.of ? l(`사이트의 ${e.of}페이지 중 ${e.n}페이지가 등록돼 있어요.`, `${e.n} of ${e.of} pages are indexed.`) : l(`${e.n}페이지가 등록돼 있어요.`, `${e.n} ${e.n === 1 ? "page is" : "pages are"} indexed.`)} ${l(`${reportDay(lang, e.at)}에 확인했어요.`, `Checked ${reportDay(lang, e.at)}.`)}</p></div></div>`;
    const say = told === "yes" ? l("사이트에서 등록 확인 표시를 찾았어요. 몇 페이지가 들어갔는지는 확인하지 못했어요.", "We found a registration mark on your site. We couldn't check how many pages are in.") : told === "no" ? l("아직 사이트를 등록하지 않았다고 알려 주셨어요.", "You told us it isn't registered yet.") : l("등록했는지 확인하지 못해서 판단할 수 없어요.", "We couldn't confirm whether it's registered, so we can't tell.");
    return `<div class="finding">${status(l, told === "no" ? "no" : "na")}<div><h4>${name}</h4><p>${say}</p></div></div>`;
  };
  const bots = d.bots
    ? `<article class="panel pad" id="bot-visits"><h3 class="panel-title">${l("AI 봇이 사이트에 다녀간 기록이에요", "AI bots that visited your site")}</h3><p class="panel-desc">${l(`보내 주신 ${reportDay(lang, d.bots.from)}부터 ${reportDay(lang, d.bots.to)}까지의 방문 기록에서 셌어요.`, `Counted in the visit records you sent, ${reportDay(lang, d.bots.from)} to ${reportDay(lang, d.bots.to)}.`)}</p><ul class="source-list">${d.bots.rows.map((r) => `<li><div>${esc(r.name)}</div><b>${times(r.n)}</b></li>`).join("")}</ul><p class="mini">${l("봇이 다녀갔다고 해서 답에 쓰였다는 뜻은 아니에요.", "A visit doesn't mean the page was used in an answer.")}</p></article>`
    : "";
  const searchTasks = taskFor("search-check");
  const searchPanel = `<div class="${bots ? "two-col" : ""} checks"><article class="panel pad" id="search-check"><h3 class="panel-title">${searched.some((s) => s.result === "out") ? l(`${absent}의 검색에 내 사이트가 안 나와요`, `Your site isn't in ${absentEn} search`) : l("검색에서 내 사이트를 찾아봤어요", "We looked for your site in search")}</h3><p class="panel-desc">${anyEngine ? l("AI가 쓰는 검색과 Google·Bing에 사이트가 있는지 봤어요.", "We checked the search AI uses, plus Google and Bing.") : l("AI가 쓰는 검색에 사이트가 있는지 봤어요.", "We checked whether the search AI uses has your site.")}</p><div class="finding-list">${searched.map(searchRow).join("")}${engineRow("Google", d.engines.google, d.told.google)}${engineRow("Bing", d.engines.bing, d.told.bing)}</div>${searchTasks.length ? `<div class="source-actions">${searchTasks.map((t) => jump(`#${taskId(t.key)}`, esc(t.todo))).join("")}</div>` : ""}</article>${bots}</div>`;
  const dHead = !items.length
    ? l("어디에서 막히는지<br>차례로 살펴봤어요", "We looked for<br>where it breaks")
    : searched.some((s) => s.result === "out")
      ? n(page, "no")
        ? l(`페이지도 고치고,<br>${absent}의 검색에도 나와야 해요`, `The page needs fixes,<br>and it isn't in ${absentEn} search yet`)
        : l(`페이지는 잘 읽히는데<br>${absent}의 검색에는 없어요`, `The page reads fine,<br>but it isn't in ${absentEn} search`)
      : n(page, "no")
        ? l(`AI가 읽는 페이지에서<br>${n(page, "no")}가지를 고쳐요`, `${n(page, "no")} ${n(page, "no") === 1 ? "thing" : "things"} to fix<br>on the page AI reads`)
        : l("AI가 페이지를 읽는 데는<br>막힌 곳이 없어요", "Nothing stops AI<br>from reading your page");
  const diagnosis = `<section class="report-section" id="diagnosis" aria-labelledby="diagnosis-title">${head({ num: "02", kicker: l("사이트 점검", "Site checks"), id: "diagnosis-title", h: dHead, p: l("AI가 글을 읽을 수 있는지, 검색에 나오는지, 답에 나오는지를 차례로 봤어요.", "First whether AI can read the page, then whether search has it, then whether answers mention it.") })}${stages}${checks}${scrapePanel}${searchPanel}</section>`;

  // ── 03 AI별 ──
  const modelsOf = (ai: AiName, mode: Mode) => d.models.filter((m) => m.ai === ai && m[mode]);
  const under = (ai: AiName, mode: Mode) => { const ms = modelsOf(ai, mode); return ms.length === 1 ? esc(modelName(ms[0]!.id)) : l(`모델 ${ms.length}개`, `${ms.length} models`); };
  const wayRows = (mode: Mode) => d.ways.filter((w) => w.mode === mode).map((w) => `<div class="model-row${w.hit ? "" : " none"}"><span class="ai-name">${w.ai}<em>${under(w.ai, mode)}</em></span>${bar(w.hit, w.n)}<b>${w.pct ?? "–"}%</b><small>${w.hit} / ${w.n}</small></div>`).join("");
  const webWays = d.ways.filter((w) => w.mode === "web"), memWays = d.ways.filter((w) => w.mode === "memory");
  const memOnly = memAis.filter((a) => !webAis.includes(a));
  const wayPanel = `<article class="panel pad model-panel free"><h3 class="panel-title">${web.hit ? l(`웹 검색 때 ${webWays.map((w) => `${withJosa(w.ai, "은", "는")} ${w.pct ?? 0}%`).join(", ")}\u2060예요`, `With web search: ${webWays.map((w) => `${w.ai} ${w.pct ?? 0}%`).join(", ")}`) : memory.hit ? l("웹을 검색하면 어느 AI도 말하지 않았어요", "With web search, no AI mentioned it") : l("검색해도, 검색하지 않아도 안 나왔어요", "Not mentioned, with or without web search")}</h3><p class="panel-desc">${l("이름을 말하지 않고 물었을 때 각 AI의 답에 나온 비율이에요.", "How often each AI mentioned it when we didn't say the name.")}</p><figure><div class="model-group"><div class="model-label"><span>${l("웹 검색함", "Web search")}</span><small>${l("지금 웹을 읽고 답해요", "Reads the web, then answers")}</small></div>${wayRows("web")}</div>${memWays.length ? `<div class="model-group"><div class="model-label"><span>${l("검색 안 함", "No search")}</span><small>${l("학습한 지식만으로 답해요", "Answers from what it learned")}</small></div>${wayRows("memory")}${memOnly.length ? `<p class="mini">${l(`${memOnly.join(", ")}에는 웹 검색 없이만 물었어요.`, `We asked ${and(lang, memOnly)} only without web search.`)}</p>` : ""}</div>` : ""}</figure>
<div class="chart-note">${ico("info")}<p>${l(`웹을 검색한 결과의 오차는 ${webWays.map((w) => `${w.ai} ±${w.margin}%p`).join(", ")}예요. 이보다 작은 차이는 우연일 수 있어요.`, `Margins with web search: ${webWays.map((w) => `${w.ai} ±${w.margin}`).join(", ")} points. Smaller gaps may be chance.`)}</p></div></article>`;

  const g = d.naming;
  const way = (x: { ai: AiName; mode: Mode }) => `${x.ai} · ${x.mode === "web" ? l("웹 검색함", "web search") : l("검색 안 함", "no search")}`;
  const total = g ? g.right + g.wrong + g.unknown : 0;
  const factTask = d.tasks.find((t) => t.area === "facts");
  const nameTitle = g && (g.wrong ? l(`이름을 알려 줘도 ${total}번 중 ${g.wrong}번은 틀렸어요`, `Even with the name, ${g.wrong} of ${total} answers were wrong`) : g.unknown === total ? l("이름을 알려 줘도 모두 몰랐어요", "Even with the name, no AI knew it") : g.right === total ? l("이름을 알려 주면 모두 맞게 설명했어요", "Given the name, every answer was right") : l(`이름을 알려 주면 ${total}번 중 ${g.right}번 맞았어요`, `Given the name, ${g.right} of ${total} answers were right`));
  const namePanel = !named.length
    ? ""
    : g
      ? `<article class="panel pad model-panel" id="name-check"><h3 class="panel-title">${nameTitle}</h3><p class="panel-desc">${l(`${g.questions.map((id) => `“${esc(d.questions.find((q) => q.id === id)!.text)}”`).join(", ")}라고 이름을 넣어 물은 답 ${total}개를 읽고 나눴어요. 위의 비율에는 넣지 않았어요.`, `We read and sorted ${total} answers to ${g.questions.map((id) => `“${esc(d.questions.find((q) => q.id === id)!.text)}”`).join(" and ")}. They aren't part of the rates above.`)}</p><figure aria-label="${l(`맞음 ${g.right}개, 틀림 ${g.wrong}개, 모른다고 한 답 ${g.unknown}개`, `${g.right} right, ${g.wrong} wrong, ${g.unknown} didn't know`)}"><div class="stacked" aria-hidden="true"><i class="correct" style="--count:${g.right}"></i><i class="wrong" style="--count:${g.wrong}"></i><i class="unknown" style="--count:${g.unknown}"></i></div><figcaption class="name-legend"><div><span><i class="swatch correct"></i>${l("맞았어요", "Right")}</span><strong class="correct-count">${g.right}</strong></div><div><span><i class="swatch wrong"></i>${l("틀렸어요", "Wrong")}</span><strong class="wrong-count">${g.wrong}</strong></div><div><span><i class="swatch unknown"></i>${l("몰랐어요", "Didn't know")}</span><strong>${g.unknown}</strong></div></figcaption></figure>${g.fixes.length ? `<div class="name-evidence"><h4>${l("틀리게 말한 내용이에요", "What AI got wrong")}</h4>${g.fixes.map((f) => `<p>${esc(f.said)} ${l(`(답 ${f.n}개)`, `(${f.n} ${f.n === 1 ? "answer" : "answers"})`)}</p>`).join("")}${factTask ? jump(`#${taskId(factTask.key)}`, l("정확한 내용 알리기", "Set the record straight")) : ""}</div>` : ""}
<details class="detail-line"><summary>${l("AI별로 보기", "See by AI")}</summary><div class="detail-body"><table class="name-table"><thead><tr><th scope="col">AI</th><th scope="col">${l("맞음", "Right")}</th><th scope="col">${l("틀림", "Wrong")}</th><th scope="col">${l("모름", "Didn't know")}</th></tr></thead><tbody>${g.by.map((b) => `<tr><td>${way(b)}</td><td>${b.right}</td><td${b.wrong ? ' class="bad"' : ""}>${b.wrong}</td><td>${b.unknown}</td></tr>`).join("")}</tbody></table><p class="mini">${l("확인할 수 없다고 답한 것은 모름에 넣었어요.", "Answers that said they couldn't confirm are counted as “didn't know”.")}</p></div></details>${links.answers ? `<ul class="named-links">${named.map((q) => `<li><span>${esc(q.text)}</span>${more(q)}</li>`).join("")}</ul>` : ""}</article>`
      : `<article class="panel pad model-panel" id="name-check"><h3 class="panel-title">${l("이름을 넣어 물은 답은 직접 읽어 보세요", "Read the answers to questions with your name")}</h3><p class="panel-desc">${l("AI가 내 서비스를 맞게 설명하는지 볼 수 있어요. 질문에 이름이 있어서 위의 비율에는 넣지 않았어요.", "They show whether AI describes your product correctly. Since the questions included the name, they aren't part of the rates above.")}</p><ul class="named-links">${named.map((q) => `<li><span>${esc(q.text)}</span>${more(q)}</li>`).join("")}</ul></article>`;

  const tierModels = (t: Tier, mode: Mode) => d.models.filter((m) => m.tier === t && m[mode]).map((m) => esc(modelName(m.id))).join(" · ");
  const tierRow = (t: ReportData["tiers"][number], mode: Mode) => `<div class="model-row${t[mode].hit ? "" : " none"}"><span class="ai-name">${tierName(l, t.tier)}<em>${tierModels(t.tier, mode)}</em></span>${bar(t[mode].hit, t[mode].n)}<b>${t[mode].pct ?? "–"}%</b><small>${t[mode].hit} / ${t[mode].n}</small></div>`;
  const tierTop = d.tiers.length > 1 ? [...d.tiers].sort((a, b) => (b.web.pct ?? -1) - (a.web.pct ?? -1))[0]! : null;
  const tierPanel = tierTop
    ? `<article class="panel pad model-panel tier-panel" id="by-tier"><h3 class="panel-title">${web.hit ? d.tiers.map((t) => l(`${tierName(l, t.tier)} ${t.web.pct ?? 0}%`, `${tierName(l, t.tier)} ${t.web.pct ?? 0}%`)).join(", ") : l("모델의 종류를 바꿔도 나오지 않았어요", "No kind of model mentioned it")}</h3><p class="panel-desc">${l("같은 답을 모델의 종류로 나눠 봤어요.", "The same answers, split by kind of model.")}</p><figure><div class="model-group"><div class="model-label"><span>${l("웹 검색함", "Web search")}</span><small>${l("지금 웹을 읽고 답해요", "Reads the web, then answers")}</small></div>${d.tiers.filter((t) => t.web.n).map((t) => tierRow(t, "web")).join("")}</div><div class="model-group"><div class="model-label"><span>${l("검색 안 함", "No search")}</span><small>${l("학습한 지식만으로 답해요", "Answers from what it learned")}</small></div>${d.tiers.filter((t) => t.memory.n).map((t) => tierRow(t, "memory")).join("")}</div></figure><div class="chart-note">${ico("info")}<p>${l(`웹을 검색한 결과의 오차는 ${d.tiers.map((t) => `${tierName(l, t.tier)} ±${t.web.margin}%p`).join(", ")}예요.`, `Margins with web search: ${d.tiers.map((t) => `${tierName(l, t.tier)} ±${t.web.margin}`).join(", ")} points.`)}</p></div></article>`
    : "";
  const learnedPart = learnedPanel(d);
  const mHead = !memory.n ? l("AI마다<br>결과가 달라요", "Each AI<br>answers differently") : !memory.hit && !web.hit ? l(`어느 AI도 ${j("을", "를")}<br>먼저 말하지 않았어요`, `No AI brought up ${N}<br>on its own`) : !memory.hit ? l("검색 없이 물으면<br>한 번도 나오지 않았어요", "Without web search,<br>it never came up") : l(`검색 없이 물으면<br>${memory.n}번 중 ${memory.hit}번 나왔어요`, `Without web search,<br>it came up ${memory.hit} of ${memory.n} times`);
  const models = `<section class="report-section" id="models" aria-labelledby="models-title">${head({ num: "03", kicker: l("AI별 결과", "By AI"), id: "models-title", h: mHead, p: l("지금 웹을 읽고 답할 때와 이미 학습한 지식으로 답할 때를 나눠 봤어요.", "We separated answers that read the web from answers based on what AI already learned.") })}<div class="${namePanel ? "two-col" : ""}">${wayPanel}${namePanel}</div>${tierPanel}${learnedPart || (memory.hit ? "" : `<p class="model-foot">${l("새로 나온 서비스는 AI가 아직 학습하지 못했을 수 있어요. 사이트를 고쳐도 검색하지 않은 답은 바로 바뀌지 않을 수 있어요.", "AI may not have learned about newer products yet. Answers without search may not change soon after you fix your site.")}</p>`)}</section>`;

  // ── 04 대신 나온 이름과 출처 ──
  const S = d.sources;
  const othersPanel = d.others.length
    ? `<article class="panel pad" id="others"><h3 class="panel-title">${l("AI가 대신 말한 이름이에요", "What AI named instead")}</h3><p class="panel-desc">${l(`웹을 검색한 답 ${web.n}개 중 나온 답의 수예요. 한 답에 여러 이름이 나와요.`, `Out of ${web.n} answers with web search. One answer can name several.`)}</p><ul class="named-bars" style="--all:${web.n || 1}">${d.others.map((o) => `<li><span><b>${esc(o.name)}</b>${o.what ? `<small>${esc(o.what)}</small>` : ""}</span><span class="bar" aria-hidden="true"><i style="--n:${o.n}"></i></span><em>${o.n}</em></li>`).join("")}<li class="self"><span><b>${N}</b><small>${l("내 서비스", "Your product")}</small></span><span class="bar" aria-hidden="true"><i style="--n:${web.hit}"></i></span><em>${web.hit}</em></li></ul></article>`
    : "";
  const elsewhere = S.cites - S.mine - S.rivals;
  const arc = (from: number, len: number, color: string) => (len ? `<circle cx="105" cy="105" r="82" pathLength="${S.cites}" stroke="${color}" stroke-dasharray="${len} ${S.cites - len}" stroke-dashoffset="${-from}"/>` : "");
  const fromSay = S.from.length < webAis.length && S.from.length ? ` ${l(`${and(lang, webAis.filter((a) => !S.from.includes(a)))}의 답에는 출처가 표시되지 않아서 ${and(lang, S.from)}의 답만 셌어요.`, `${and(lang, webAis.filter((a) => !S.from.includes(a)))} didn't show sources, so this covers ${and(lang, S.from)} only.`)}` : "";
  const dialPanel = S.cites
    ? `<article class="panel pad"><h3 class="panel-title">${l(`출처 표시 ${S.cites}번 중 내 사이트는 ${S.mine}번이에요`, `Your site is ${S.mine} of ${S.cites} citations`)}</h3><p class="panel-desc">${l(`AI가 답의 근거로 밝힌 페이지는 모두 ${S.pages}곳이에요.${named.length ? " 이름을 넣어 물은 답까지 세었어요." : ""}`, `AI cited ${S.pages} different pages.${named.length ? " This includes answers to questions with names." : ""}`)}${fromSay}</p><figure class="source-figure"><div class="source-dial"><svg viewBox="0 0 210 210" aria-hidden="true"><g fill="none" stroke-width="26" transform="rotate(-90 105 105)">${arc(0, elsewhere, "#b7acff")}${arc(elsewhere, S.rivals, "#6985b6")}${arc(elsewhere + S.rivals, S.mine, "#56e6c0")}</g></svg><div class="score-value"><strong>${S.cites}</strong><small>${l("출처 표시", "Citations")}</small></div></div><figcaption><ul class="source-legend"><li><i class="swatch" style="background:#b7acff"></i><span>${l("다른 사이트", "Other sites")}</span><b>${elsewhere}</b></li>${rivals.length ? `<li><i class="swatch" style="background:#6985b6"></i><span>${l("비교한 서비스의 사이트", "Sites of products you compare with")}</span><b>${S.rivals}</b></li>` : ""}<li class="own"><i class="swatch" style="background:#56e6c0"></i><span>${l("내 사이트", "Your site")}</span><b>${S.mine}</b></li></ul></figcaption></figure><p class="source-stat">${S.seen.n ? l(`AI의 검색 결과에 내 사이트가 나온 답은 ${S.seen.of}개 중 <strong>${S.seen.n}개</strong>예요. 출처로 쓰였다는 뜻은 아니에요.`, `Your site was in AI's search results in <strong>${S.seen.n}</strong> of ${S.seen.of} answers. That doesn't mean it was used as a source.`) : l(`웹을 검색한 답 ${S.seen.of}개의 검색 결과에 내 사이트는 <strong>한 번도</strong> 나오지 않았어요.`, `Your site <strong>never</strong> appeared in AI's search results across ${S.seen.of} answers.`)}</p></article>`
    : `<article class="panel pad"><h3 class="panel-title">${l("출처가 표시된 답이 없었어요", "No answers showed sources")}</h3><p class="panel-desc">${S.seen.n ? l(`AI의 검색 결과에 내 사이트가 나온 답은 ${S.seen.of}개 중 ${S.seen.n}개예요.`, `Your site was in AI's search results in ${S.seen.n} of ${S.seen.of} answers.`) : l(`웹을 검색한 답 ${S.seen.of}개의 검색 결과에 내 사이트는 한 번도 나오지 않았어요.`, `Your site never appeared in AI's search results across ${S.seen.of} answers.`)}</p></article>`;
  const has = (s: ReportData["sources"]["top"][number]) => s.mine ? l("내 사이트예요.", "Your site.") : s.rival ? l(`${esc(s.rival)}의 사이트예요.`, `${esc(s.rival)}'s site.`) : s.has === "yes" ? l(`${j("이", "가")} 나와요.`, `Mentions ${N}.`) : s.has === "no" ? l(`${j("이", "가")} 없어요.`, `Doesn't mention ${N}.`) : l("내 서비스가 나오는지 확인하지 못했어요.", "We couldn't check whether it mentions you.");
  const outside = S.top.filter((s) => !s.rival && !s.mine), opened = outside.some((s) => s.has !== "unknown");
  // 하나라도 열어 보지 못했거나 내 사이트가 들어 있으면 「없어요」라고 묶어 말하지 않는다
  const allMiss = !!outside.length && outside.every((s) => s.has === "no") && !S.top.some((s) => s.mine);
  const topPanel = S.top.length
    ? `<article class="panel pad" id="top-sources"><h3 class="panel-title">${allMiss ? l(`자주 인용한 글에 ${j("이", "가")} 없어요`, `The pages AI cites most don't mention ${N}`) : l("AI가 자주 인용한 페이지예요", "Pages AI cited most")}</h3><p class="panel-desc">${opened ? l(`아래 페이지를 직접 열어서 ${j("이", "가")} 나오는지 확인했어요.`, `We opened these pages to see whether they mention ${N}.`) : l("AI가 답의 근거로 밝힌 페이지예요.", "Pages AI named as the basis for its answers.")}</p><ul class="source-list">${S.top.map((s) => `<li${s.mine ? ' class="mine"' : ""}><div>${out(s.url, esc(s.title || s.host))}<small>${s.kind ? `${esc(s.kind)} · ` : ""}${esc(s.host)} · ${has(s)}</small></div><b>${times(s.answers)}</b></li>`).join("")}</ul>${taskFor("top-sources").length ? `<div class="source-actions">${taskFor("top-sources").map((t) => jump(`#${taskId(t.key)}`, esc(t.todo))).join("")}</div>` : ""}</article>`
    : "";
  const sHead = d.others.length && d.others[0]!.n > web.hit ? l(`AI는 ${esc(withJosa(d.others[0]!.name, "을", "를"))}<br>더 자주 말했어요`, `AI named ${esc(d.others[0]!.name)}<br>more often`) : S.cites && !S.mine ? l("AI가 근거로 쓴 곳에<br>내 사이트는 없어요", "Your site isn't among<br>AI's sources") : l("AI가 무엇을 보고<br>답했는지 살펴봤어요", "What AI based<br>its answers on");
  const blocks = [othersPanel, dialPanel, topPanel].filter(Boolean);
  const sources = `<section class="report-section" id="sources" aria-labelledby="sources-title">${head({ num: "04", kicker: l("대신 나온 이름과 출처", "Names and sources"), id: "sources-title", h: sHead, p: l("누가 대신 나왔는지, AI가 어떤 페이지를 근거로 삼았는지 모았어요.", "Who came up instead, and which pages AI relied on.") })}<div class="source-panels${blocks.length % 2 ? " odd" : ""}">${blocks.join("")}</div></section>`;

  // ── 05 고칠 것 ──
  const AREA: Record<ReportTask["area"], string> = { read: l("페이지 읽기", "Reading your page"), search: l("검색에 나오기", "Getting into search"), mention: l("다른 글에서 소개되기", "Mentions elsewhere"), facts: l("정확하게 알리기", "Getting the facts right"), security: l("보안", "Security"), scrape: l("수집 로봇", "Scrapers") };
  const WHO: Record<ReportTask["who"], [string, string]> = { ai: [l("내 AI에게 맡길 일", "Hand to your coding AI"), "good"], self: [l("직접 설정할 일", "Do it yourself"), ""], time: [l("시간이 걸리는 일", "Takes time"), "idea"] };
  const WHERE: Record<string, string> = { "page-check": l("페이지 점검 보기", "See the page check"), "security-check": l("보안 점검 보기", "See the security check"), "scrape-check": l("수집 로봇 점검 보기", "See the scraper check"), "search-check": l("검색 확인 보기", "See the search check"), "top-sources": l("인용한 페이지 보기", "See the cited pages"), "name-check": l("AI가 틀린 내용 보기", "See what AI got wrong"), questions: l("질문별 결과 보기", "See results by question") };
  const taskCard = (t: ReportTask, i: number) => `<li><article class="task${i ? "" : " first"}" id="task${i + 1}"><div class="task-no" aria-hidden="true">${String(i + 1).padStart(2, "0")}</div><div class="task-content"><div class="task-tags">${i ? "" : tag(l("가장 먼저", "First"), "good")}${tag(...WHO[t.who])}<span class="stage-label">${AREA[t.area]}</span></div><h3>${esc(t.todo)}</h3><p class="reason">${esc(t.why)}</p>${t.how ? `<p class="explain">${esc(t.how)}</p>` : ""}${t.ask ? `<details class="prompt"${i ? "" : " open"}><summary>${t.who === "ai" ? l("내 AI에게 줄 문장", "Message for your AI") : l("AI에게 방법 물어보기", "Ask AI how")}</summary><div class="prompt-box"><p>${esc(t.ask)}</p>${copyBtn(l("문장 복사", "Copy message"), t.ask, "primary with-js", l("내 AI에게 붙여 넣으세요.", "Paste it into your AI."))}</div></details>` : ""}${WHERE[t.from] ? `<div class="task-tools">${jump(`#${t.from}`, WHERE[t.from]!, true)}</div>` : ""}</div><label class="done-label with-js"><input type="checkbox" autocomplete="off" data-key="${esc(t.key)}" aria-label="${l(`${i + 1}번 할 일 완료`, `Task ${i + 1} done`)}">${l("했어요", "Done")}</label></article></li>`;
  const tasks = `<section class="report-section" id="tasks" aria-labelledby="tasks-title"><div class="task-head">${head({ num: "05", kicker: l(`고칠 것 ${d.tasks.length}건`, `${d.tasks.length} to fix`), id: "tasks-title", h: first ? l("결과에서 나온 것만<br>차례로 정리했어요", "Only what the results show,<br>in order") : l("고칠 것을<br>찾지 못했어요", "We found<br>nothing to fix"), p: first ? l("코드를 고치는 일은 문장을 복사해서 내 AI에게 건네세요.", "For code changes, copy the message and hand it to your AI.") : l("점검한 항목에서는 고칠 것이 없었어요. 그래도 답에 나오지 않는다면 원문을 먼저 읽어 보세요.", "Every item we checked was fine. If answers still leave you out, start by reading them.") })}${first ? `<div class="progress-card with-js" aria-label="${l("할 일 진행 상황", "Task progress")}"><div class="progress-label"><span>${l("마친 일", "Done")}</span><output id="done-count" aria-live="polite">0 / ${d.tasks.length}</output></div><div class="progress-line" id="progress-line" aria-hidden="true">${"<i></i>".repeat(d.tasks.length)}</div></div>` : ""}</div>${first ? `<ol class="task-list" data-keep="${esc(links.keep ?? d.id)}">${d.tasks.map(taskCard).join("")}</ol><p class="task-foot with-js">${l("‘했어요’ 표시는 지금 쓰는 브라우저에만 남아요.", "Your “Done” marks are kept only in this browser.")}</p>` : ""}
${reportNotes(l, items, d.tasks.length)}<aside class="panel recheck"><div><h3>${l("고친 다음, AI가 글을 읽을 수 있는지 다시 확인해요", "After fixing, check again that AI can read your page")}</h3><p>${l("페이지와 보안은 무료로 다시 점검할 수 있어요. AI에게 같은 질문을 다시 묻는 조사는 따로 신청해요.", "You can check the page and its security again for free. Asking AI the same questions again is a separate order.")}</p></div><a href="${u("/makers/check")}?url=${encodeURIComponent(`https://${d.service.host}`)}" class="btn primary">${l("페이지·보안 다시 점검", "Check again")}${ico("right")}</a></aside></section>`;

  // ── 06 원문과 조사 정보 ──
  const each = d.questions.length ? Math.max(...d.questions.map((q) => q.answers)) : 0;
  const samples = d.samples.length
    ? `<details class="panel fold-panel" id="answers"><summary><span class="summary-title">${l("AI가 답한 원문 보기", "Read AI answers")} <small>${l(`${d.samples.length}개만 골라 실었어요`, `${d.samples.length} picked out`)}</small></span></summary><div class="detail-body">${links.answers ? `<p class="mini">${l(`받은 답 ${d.answers}개는 질문마다 모두 읽을 수 있어요. 꾸밈 기호와 글 사이의 링크만 빼고 그대로 실었어요.`, `You can read all ${d.answers} answers, question by question. Only formatting marks and inline links were removed.`)}</p>` : ""}${d.samples.map((s) => answerCard(lang, d, s, { q: d.questions.find((q) => q.id === s.q)?.text, say: s.say, judge: !d.questions.find((q) => q.id === s.q)?.named })).join("")}</div></details>`
    : "";
  const allLinks = links.answers
    ? `<details class="panel fold-panel" id="all-answers"${d.samples.length ? "" : " open"}><summary><span class="summary-title">${l(`질문마다 답 전부 읽기`, "Every answer, by question")} <small>${l(`답 ${d.answers}개`, `${d.answers} answers`)}</small></span></summary><div class="detail-body"><ul class="try-list">${d.questions.map((q) => `<li><span>${numOf.get(q.id)}. ${esc(q.text)}</span><a class="btn small quiet" href="${esc(links.answers!(q.id))}">${l(`답 ${q.answers}개`, `${q.answers} answers`)}${ico("right")}</a></li>`).join("")}</ul>${links.file ? `<div class="acts top-gap"><a class="btn small" href="${esc(links.file)}">${ico("download")}${l("답 전체를 글 파일로 받기", "Download all answers as text")}</a></div>` : ""}</div></details>`
    : "";
  const tries = d.tries.length
    ? `<details class="panel fold-panel"><summary><span class="summary-title">${l("Gemini 앱에서 직접 물어보기", "Ask the Gemini app yourself")} <small>${l(`질문 ${d.tries.length}개`, `${d.tries.length} questions`)}</small></span></summary><div class="detail-body"><p>${l("조사에서는 Gemini에 웹 검색 없이만 물었어요. 아래 질문을 Gemini 앱에 직접 물어보면 검색했을 때의 답을 볼 수 있어요.", "In this report we asked Gemini only without web search. Paste these into the Gemini app to see how it answers with search.")}</p><ul class="try-list">${d.tries.map((t) => `<li><span>${esc(t)}</span>${copyBtn(l("질문 복사", "Copy question"), t, "small quiet with-js", l("질문을 복사했어요.", "Question copied."))}</li>`).join("")}</ul></div></details>`
    : "";
  const tierLines = (["light", "mid", "top"] as Tier[]).map((t) => d.models.filter((m) => m.tier === t)).filter((x) => x.length);
  const runs = (ms: ReportData["models"]) => Math.max(...ms.flatMap((m) => [m.web, m.memory]));
  const modelText = tierLines.length
    ? tierLines.map((ms) => l(`${tierName(l, ms[0]!.tier!)}은 ${ms.map((m) => esc(modelName(m.id))).join(", ")}예요. 질문마다 ${runs(ms)}번씩 물었어요.`, `${tierName(l, ms[0]!.tier!)}: ${and(lang, ms.map((m) => esc(modelName(m.id))))}, ${runs(ms) === 1 ? "once" : runs(ms) === 2 ? "twice" : `${runs(ms)} times`} per question.`)).join(" ")
    : l(`${and(lang, d.models.map((m) => esc(modelName(m.id))))}에 질문마다 ${runs(d.models)}번씩 물었어요.`, `We asked ${and(lang, d.models.map((m) => esc(modelName(m.id))))} ${runs(d.models)} times per question.`);
  const namedCount = named.reduce((a, q) => a + q.answers, 0), skipped = d.answers - namedCount - web.n - memory.n;
  const method = `<details class="panel fold-panel" id="method"><summary><span class="summary-title">${l("조사 방법과 보관 기간 보기", "How we measured, and how long we keep it")}</span></summary><div class="detail-body"><dl class="method-grid">
<div><dt>${l("서비스", "Product")}</dt><dd>${N}</dd></div><div><dt>${l("사이트", "Site")}</dt><dd>${esc(d.service.host)}</dd></div><div><dt>${l("조사 상품", "Report")}</dt><dd>${planLabel(l, d.plan)}</dd></div><div><dt>${l("답을 받은 날", "Answers collected")}</dt><dd>${days}</dd></div>${d.site ? `<div><dt>${l("사이트 점검한 날", "Site checked")}</dt><dd>${reportDay(lang, d.site.at)}</dd></div>` : ""}<div><dt>${l("질문", "Questions")}</dt><dd>${l(`${d.questions.length}개`, String(d.questions.length))}</dd></div><div><dt>${l("비교 서비스", "Compared with")}</dt><dd>${rivals.length ? esc(and(lang, rivals.map((r) => r.name))) : l("정하지 않음", "None")}</dd></div><div><dt>${l("보관 기간", "Kept until")}</dt><dd>${l(`${reportDay(lang, yearLater(d.to))}까지`, reportDay(lang, yearLater(d.to)))}</dd></div></dl>
<div class="method-text"><h4>${l("어떤 AI에게 물었나요?", "Which AIs did we ask?")}</h4><p>${l(`${pair(lang, webAis)}에는 웹을 검색할 때와 검색하지 않을 때를 나눠 물었어요.${memOnly.length ? ` ${memOnly.join(", ")}에는 검색 없이 물었어요.` : ""}`, `We asked ${pair(lang, webAis)} with and without web search.${memOnly.length ? ` We asked ${and(lang, memOnly)} without search.` : ""}`)} ${modelText}</p>
<h4>${l(`답 ${d.answers}개를 이렇게 나눠 봤어요`, `How the ${d.answers} answers break down`)}</h4><ul><li>${l(`<strong>${web.n}개</strong>는 이름을 말하지 않고 웹을 검색하게 한 답이에요. 맨 위의 ${me.pct ?? "–"}%는 이 답에서 계산했어요.`, `<strong>${web.n}</strong> are answers with web search where we didn't say the name. The ${me.pct ?? "–"}% at the top comes from these.`)}</li>${memory.n ? `<li>${l(`<strong>${memory.n}개</strong>는 이름을 말하지 않고 검색 없이 받은 답이에요.`, `<strong>${memory.n}</strong> are answers without search where we didn't say the name.`)}</li>` : ""}${namedCount ? `<li>${l(`<strong>${namedCount}개</strong>는 질문에 내 서비스나 비교 서비스의 이름이 있는 답이에요. 비율에서 뺐어요.`, `<strong>${namedCount}</strong> are answers to questions that named your product or one you compare with. They're left out of the rates.`)}</li>` : ""}${skipped > 0 ? `<li>${l(`<strong>${skipped}개</strong>는 웹을 검색하라고 했지만 AI가 검색하지 않고 답한 것이라 비율에서 뺐어요.`, `<strong>${skipped}</strong> were asked with web search on, but AI answered without searching. They're left out of the rates.`)}</li>` : ""}</ul>${d.answers < d.planned ? `<p>${l(`물은 ${d.planned}번 중 ${d.planned - d.answers}번은 답을 받지 못했어요.`, `We didn't get an answer for ${d.planned - d.answers} of ${d.planned} tries.`)}</p>` : ""}
<h4>${l("횟수는 어떻게 세나요?", "How do we count mentions?")}</h4><p>${l("답에 서비스 이름이 나오면 그 답을 한 번으로 세요. 출처 표시에만 나온 이름은 세지 않아요. 비교 서비스도 같은 방법으로 세요.", "An answer that names the product counts once. A name that appears only in a source link doesn't count. The products you compare with are counted the same way.")}</p>
<h4>${l("사이트 점검은 어디까지 하나요?", "What do the site checks cover?")}</h4><p>${l(`첫 화면에서 AI가 글을 읽는 데 필요한 항목 ${PAGE_CHECKS}개와, 밖에서 볼 수 있는 보안 항목${security.length ? ` ${security.length}개` : ""}를 봐요.${scrape.length ? ` 경쟁사의 수집 로봇이 가져갈 수 있는 것 ${scrape.length}가지도 봐요. 그중 사이트맵의 페이지를 한꺼번에 가져가 보는 시험은 다섯 개씩 30페이지까지만 해요.` : ""}`, `${PAGE_CHECKS} items AI needs to read your home page, and ${security.length || "the"} security items visible from outside.${scrape.length ? ` We also look at ${scrape.length} things a competitor's crawler could take. The bulk-copy test fetches at most 30 sitemap pages, five at a time.` : ""}`)}</p>
<h4>${l("다시 조사하려면?", "Want to measure again?")}</h4><p>${l("한 번 결제하고 한 번 조사한 결과예요. AI에게 다시 물어 추천 횟수가 바뀌었는지 보려면 조사를 새로 신청해요.", "You paid once for one measurement. To ask AI again and see whether recommendations changed, order a new report.")}</p></div></div></details>`;
  const evidence = `<section class="report-section" id="evidence" aria-labelledby="evidence-title">${head({ num: "06", kicker: l("원문과 조사 정보", "Answers and details"), id: "evidence-title", h: l(`질문 하나에<br>답을 ${each}개씩 받았어요`, `We collected ${each} answers<br>per question`), p: l(`AI는 같은 질문에도 다르게 답해요. ${days}에 받은 답을 모은 결과예요.`, `AI answers the same question differently each time. These answers are from ${days}.`) })}
<div class="panel trust-cards" aria-label="${l("이번 조사 범위", "Scope")}"><div><strong>${d.questions.length}<small>${l("개", "")}</small></strong><p>${l("물어본 질문", "questions")}</p></div><div><strong>${each}<small>${l("개씩", "")}</small></strong><p>${l("질문 하나에 받은 답", "answers per question")}</p></div><div><strong>${d.answers}<small>${l("개", "")}</small></strong><p>${l("받은 답 전체", "answers in total")}</p></div></div>
<div class="cautions"><p>${ico("info")}<span>${l("AI 답은 틀릴 수 있어 확인이 필요해요.", "AI answers can be wrong, so check them.")}</span></p><p>${ico("info")}<span>${l("AI 회사의 공식 API로 물은 답이라 앱에서 보는 답과 다를 수 있어요. API는 프로그램끼리 질문과 답을 주고받는 연결 방법이에요.", "We asked through each AI company's official API, so answers in the apps may differ. An API is how programs talk to each other.")}</span></p><p>${ico("info")}<span>${l("작은 차이는 우연일 수 있어요. 비율과 함께 적은 오차도 봐 주세요.", "Small gaps may be chance. Look at the margin shown next to each rate.")}</span></p></div>
${samples}${allLinks}${tries}${method}<div class="return-row"><a href="#top" class="text-link">${ico("up")}${l("처음으로 돌아가기", "Back to top")}</a></div><p class="mini report-tm">${l("이 리포트에 나오는 다른 서비스와 AI의 이름은 각 회사의 상표예요. 이 회사들은 MakerIndex와 관계가 없어요.", "Other product and AI names in this report are trademarks of their owners, who have no connection with MakerIndex.")}</p></section>`;
  return `${hero}\n<div class="wrap">${links.prev ? compareMain(d, links.prev) : ""}${questions}${diagnosis}${models}${sources}${tasks}${evidence}</div>`;
}

/** 질문 하나에 받은 답 전부 */
export function answersMain(d: ReportData, a: ReportAnswers, links: ReportLinks = {}): string {
  const lang = d.lang, l = pick(lang), i = d.questions.findIndex((q) => q.id === a.q), q = d.questions[i]!;
  const N = esc(d.service.name);
  const way = (ai: AiName, mode: Mode) => a.answers.filter((x) => x.ai === ai && x.mode === mode);
  const blocks = d.ways.map((w) => ({ ...w, xs: way(w.ai, w.mode) })).filter((w) => w.xs.length);
  const prev = d.questions[i - 1], next = d.questions[i + 1];
  const web = webOf(q);
  // 이 질문의 근거를 한눈에(할 일 66): 웹을 검색한 답에 나온 이름과, 자주 인용한 페이지
  const searched = a.answers.filter((x) => x.mode === "web" && x.searched);
  const named = a.answers.some((x) => x.names);
  const people = [{ name: d.service.name, me: true, n: searched.filter((x) => x.hit).length }, ...(named ? d.compare.filter((c) => !c.me).map((c) => ({ name: c.name, me: false, n: searched.filter((x) => x.names?.includes(c.name)).length })).sort((x, y) => y.n - x.n) : [])];
  const cites = new Map<string, number>();
  for (const x of a.answers) for (const s of x.sources) cites.set(s, (cites.get(s) ?? 0) + 1);
  const top = [...cites].sort((x, y) => y[1] - x[1]).slice(0, 5);
  const mine = (s: string) => { const h = sourceName(s); return h === d.service.host || h.endsWith(`.${d.service.host}`); };
  const evidence = q.named || !searched.length ? "" : `<section class="panel pad evidence" aria-labelledby="ev-h"><h2 class="panel-title" id="ev-h">${l("이 질문의 근거를 한눈에 봐요", "This question at a glance")}</h2><div class="ev-grid"><div><h3>${l(`웹을 검색한 답 ${searched.length}개에 나온 이름`, `Names in ${searched.length} answers with web search`)}</h3><ul class="ev-names">${people.map((p) => `<li${p.me ? ' class="me"' : ""}><span>${esc(p.name)}${p.me ? ` <small>${l("내 서비스", "Yours")}</small>` : ""}</span><b>${l(`${p.n}번`, `${p.n}`)}</b></li>`).join("")}</ul></div><div><h3>${l("자주 인용한 페이지", "Pages cited most")}</h3>${top.length ? `<ol class="ev-src">${top.map(([s, n]) => `<li>${out(s, esc(pageName(s)))}${mine(s) ? ` <small class="mine">${l("내 사이트", "Your site")}</small>` : ""}<b>${l(`${n}번`, `${n}`)}</b></li>`).join("")}</ol>` : `<p class="mini">${l("이 질문의 답에는 출처가 없었어요.", "No answer to this question gave a source.")}</p>`}</div></div></section>`;
  return `<div class="overview"><div class="wrap answers-top"><div class="meta">${crumbs(l, [[links.home ?? "#top", l("리포트", "Report")]], l(`${i + 1}번 질문`, `Question ${i + 1}`))}<div class="meta-end"><button class="btn quiet small with-js" type="button" data-print data-toast="${l("인쇄 화면에서 PDF로 저장할 수 있어요.", "You can save it as a PDF from the print window.")}">${ico("download")}${l("PDF로 저장", "Save as PDF")}</button></div></div><h1 id="headline">${esc(q.text)}</h1><p class="hero-scope">${q.named ? l(`이름을 넣어 물은 질문이에요. 답 ${a.answers.length}개를 모두 실었어요.`, `This question included a product name. All ${a.answers.length} answers are here.`) : l(`답 ${a.answers.length}개를 모두 실었어요. 웹을 검색한 답 ${web.n}개 중 ${web.hit}개에 ${esc(withJosa(d.service.name, "이", "가"))} 나왔어요.`, `All ${a.answers.length} answers are here. ${web.hit} of the ${web.n} with web search mention ${N}.`)}</p></div></div>
<div class="wrap answers-body">${evidence}${note(l("AI 답은 틀릴 수 있어 확인이 필요해요. 꾸밈 기호와 글 사이의 링크만 빼고 그대로 실었어요.", "AI answers can be wrong, so check them. Only formatting marks and inline links were removed."))}
${blocks.map((w, k) => `<section class="panel fold-panel way-block" aria-labelledby="way${k}"><h2 id="way${k}">${w.ai} <small>${w.mode === "web" ? l("웹 검색함", "Web search") : l("검색 안 함", "No search")} · ${l(`답 ${w.xs.length}개`, `${w.xs.length} ${w.xs.length === 1 ? "answer" : "answers"}`)}</small></h2>${w.xs.map((x) => answerCard(lang, d, x, { judge: !q.named })).join("")}</section>`).join("")}
<nav class="answers-nav" aria-label="${l("다른 질문", "Other questions")}">${prev && links.answers ? `<a class="btn" href="${esc(links.answers(prev.id))}">${l("이전 질문", "Previous")}</a>` : "<span></span>"}<a class="btn quiet" href="${esc(`${links.home ?? "#top"}${links.home ? "#questions" : ""}`)}">${l("리포트로 돌아가기", "Back to the report")}</a>${next && links.answers ? `<a class="btn" href="${esc(links.answers(next.id))}">${l("다음 질문", "Next")}${ico("right")}</a>` : "<span></span>"}</nav></div>`;
}
