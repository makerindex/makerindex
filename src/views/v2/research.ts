// 연구 목록 /research 와 글 두 편, RSS(새 디자인, 시안 design/mockup-v2 research·r1·r2).
// 12/12 글은 ../research-readability.ts의 글과 합계 자료를 그대로 쓰고, 확인하지 못한 말 두 곳만 고친다(개편안 5-6).
// 12/10 글은 Claude Code 실험 두 번으로 범위를 좁혀 다시 썼다(개편안 2장 사). 뺀 실험이 있다는 사실은 「고친 기록」에 남긴다.
import type { Lang } from "../../i18n";
import { pathFor } from "../../i18n";
import { CHECK_PATH } from "../find-check";
import { RESEARCH_DATA_PATH, RESEARCH_PATH } from "../research";
import { READABILITY_DATA, READABILITY_DATA_PATH, READABILITY_PATH, READABILITY_ROWS, READABILITY_TEXT } from "../research-readability";
import { esc, ico, org, pick, urlFor, v2page } from "./layout";
import { cells, goGrid, hbars, overview, reader } from "./parts";

type Page = { lang: Lang; baseUrl: string; loggedIn?: boolean };
export const RSS_PATH = "/research/rss.xml";
/** 12/10 글을 다시 쓴 날. 새 디자인을 공개하는 날로 맞춘다 */
export const CALLS_REVISED = "2026-12-15";
/** 86곳 점검 글을 고친 날(학습용 로봇을 막을 때 잃는 점을 더함, 측정 결과는 그대로) */
const READ_REVISED = "2026-12-17";

/** 12/10 실험의 합계(질문 원문과 조건은 넣지 않는다) */
export const CALLS_DATA = {
  title: "Does Claude Code reach for a tool directory on its own? Totals of two tests",
  published: "2026-12-10",
  revised: CALLS_REVISED,
  publisher: "MakerIndex",
  url: "https://makerindex.dev/research/claude-tool-directory",
  license: "CC BY 4.0",
  license_url: "https://creativecommons.org/licenses/by/4.0/",
  method: "40 fixed questions, the same in both tests, one run per question, a new conversation each time, with only MakerIndex connected and web search available. No question named MakerIndex. A call was counted from the conversation log. Answer quality was not measured.",
  tests: {
    first: { asks_for_a_tool: { called: 17, questions: 34 }, unrelated: { called: 0, questions: 6 } },
    second: { asks_for_a_tool: { called: 28, questions: 34 }, unrelated: { called: 0, questions: 6 } },
  },
  note: "Between the two tests we rewrote the directory's description. Per-question results are not included.",
} as const;
const pct = (x: { called: number; questions: number }) => Math.round((x.called / x.questions) * 100);
const FIRST = pct(CALLS_DATA.tests.first.asks_for_a_tool);
const SECOND = pct(CALLS_DATA.tests.second.asks_for_a_tool);
const UNRELATED = pct(CALLS_DATA.tests.second.unrelated);

const meta = (lang: Lang) => {
  const l = pick(lang);
  const r = READABILITY_TEXT[lang];
  return {
    readability: { path: READABILITY_PATH, data: READABILITY_DATA_PATH, date: READABILITY_DATA.measured_at, day: r.date, title: r.title, desc: r.desc },
    calls: {
      path: RESEARCH_PATH,
      data: RESEARCH_DATA_PATH,
      date: CALLS_DATA.published,
      day: l("2026년 12월 10일", "December 10, 2026"),
      title: l("Claude Code는 MakerIndex 목록을 알아서 부를까?", "Does Claude Code reach for a tool directory on its own?"),
      desc: l("MakerIndex를 연결해 둔 Claude Code에 그 이름을 말하지 않고 질문했어요. AI에게 보여 주는 소개 글을 고친 뒤에는 열 번 중 여덟 번 넘게 목록을 불렀어요.", "We connected MakerIndex to Claude Code and asked questions without naming it. After we rewrote the short introduction MakerIndex gives AI about itself, Claude Code called the directory more than eight times in ten."),
    },
  };
};
const author = (o: Page) => ({ "@type": "Person", name: "Jinho Lee", alternateName: "이진호", url: `${o.baseUrl}${pathFor(o.lang, "/about")}`, worksFor: { "@id": `${o.baseUrl}/#org` } });

const download = (l: ReturnType<typeof pick>, href: string, cls = "btn quiet") => `<a class="${cls}" href="${href}" download>${ico("download")}${l("원자료 받기", "Get the data")}</a>`;

export function researchIndexPage(o: Page) {
  const l = pick(o.lang), u = urlFor(o.lang), m = meta(o.lang);
  const n = READABILITY_DATA.checks.jsonld;
  const bars = hbars(l("도구를 찾는 질문에서 목록을 부른 비율", "Share of tool-finding questions where Claude Code called the directory"), [
    { t: l("첫 실험", "First test"), n: FIRST, v: `${FIRST}%` },
    { t: l("둘째 실험", "Second test"), n: SECOND, v: `${SECOND}%`, self: true },
  ]);
  const main = `${overview(`<h1 id="page-title">${l("AI가 무엇을 읽고 추천하는지<br><em>직접 측정해요</em>", "What AI reads and recommends,<br><em>measured first-hand</em>")}</h1><p class="lead">${l("측정한 결과를 매달 글 한 편으로 올려요. 언제 어떻게 측정했는지와 한계를 함께 적어요.", "One study a month, with when and how we measured and what the limits are.")}</p><div class="hero-actions"><a class="btn" href="${u(RSS_PATH)}">${ico("bell")}${l("RSS로 받아 보기", "Follow by RSS")}</a><a class="btn quiet" href="${u("/about")}">${l("글쓴이 소개", "Who writes this")}</a></div>`)}
<div class="wrap">
<article class="panel paper"><div class="paper-text"><p class="mini">${m.readability.day} · ${l("사이트 86곳 점검", "86 sites checked")}</p><h2><a href="${u(READABILITY_PATH)}">${m.readability.title}</a></h2><p>${l('답변용 크롤러를 막은 곳은 <strong class="mint">0곳</strong>이었어요. 자신이 소프트웨어라고 구조화 데이터로 밝힌 곳은 <strong class="amber">절반</strong>뿐이었어요.', '<strong class="mint">None</strong> of the 86 sites blocked the crawlers that fetch pages for AI answers. Only <strong class="amber">half</strong> say in structured data that they are software.')}</p><div class="acts top-gap"><a class="btn primary" href="${u(READABILITY_PATH)}">${l("글 읽기", "Read it")}${ico("right")}</a>${download(l, READABILITY_DATA_PATH)}</div></div><figure><figcaption>${l(`86곳 중 ${n.yes}곳만 소프트웨어라고 표시했어요`, `Only ${n.yes} of 86 say they are software`)}</figcaption>${cells(86, n.yes)}<div class="legend"><span><i class="on"></i>${l(`표시함 ${n.yes}곳`, `${n.yes} say so`)}</span><span><i></i>${l(`표시하지 않음 ${n.no}곳`, `${n.no} don't`)}</span></div></figure></article>
<article class="panel paper"><div class="paper-text"><p class="mini">${m.calls.day} · ${l("Claude Code 실험 두 번", "Two tests in Claude Code")}</p><h2><a href="${u(RESEARCH_PATH)}">${m.calls.title}</a></h2><p>${l(`MakerIndex를 연결해 둔 Claude Code는 도구를 찾는 질문의 <strong class="mint">${SECOND}%</strong>에서 목록을 불렀어요. 상관없는 질문에서는 부르지 않았어요.`, `With MakerIndex connected, Claude Code called the directory for <strong class="mint">${SECOND}%</strong> of questions that asked for a tool. It never called it for unrelated ones.`)}</p><div class="acts top-gap"><a class="btn primary" href="${u(RESEARCH_PATH)}">${l("글 읽기", "Read it")}${ico("right")}</a>${download(l, RESEARCH_DATA_PATH)}</div></div><figure><figcaption>${l("MakerIndex 소개 글을 고치자 목록을 더 자주 불렀어요", "After we rewrote MakerIndex's introduction, Claude Code called the directory more often")}</figcaption>${bars}<p class="mini" style="margin-top:13px">${l("도구를 찾는 질문 가운데 목록을 부른 비율이에요.", "Share of tool-finding questions where Claude Code called the directory.")}</p></figure></article>
<aside class="panel last-call"><div><h2>${l("내 사이트는 어떨까요?", "How does your site do?")}</h2><p>${l("같은 방법으로 내 페이지를 10초 만에 점검할 수 있어요.", "Run the same check on your own page in 10 seconds.")}</p></div><div class="last-actions"><a class="btn quiet" href="${u("/audit")}">${l("AI 추천 조사 보기", "See the AI recommendation report")}</a><a class="btn primary" href="${u(CHECK_PATH)}">${l("무료 점검하기", "Check for free")}${ico("right")}</a></div></aside></div>`;
  return v2page({
    ...o,
    path: "/research",
    sheet: "main",
    title: l("연구: AI가 무엇을 읽고 추천하는지 · MakerIndex", "Research: what AI reads and recommends · MakerIndex"),
    description: l("AI가 무엇을 읽고 추천하는지 직접 측정해서 매달 한 편씩 올려요. 측정 방법과 한계, 원자료를 함께 공개해요.", "First-hand measurements of what AI reads and recommends, one a month, with the method, the limits and the data."),
    main,
    jsonLd: [{ "@type": "CollectionPage", url: `${o.baseUrl}${u("/research")}`, hasPart: [m.readability, m.calls].map((x) => ({ "@type": "Article", headline: x.title, datePublished: x.date, url: `${o.baseUrl}${u(x.path)}` })) }],
  });
}

const articleLd = (o: Page, x: { path: string; data: string; date: string; title: string; desc: string }, modified: string | undefined, dataset: { name: string; description: string }) => [
  {
    "@type": "Article",
    headline: x.title,
    description: x.desc,
    datePublished: x.date,
    ...(modified ? { dateModified: modified } : {}),
    inLanguage: o.lang,
    author: author(o),
    publisher: { "@id": org(o.baseUrl)["@id"] },
    mainEntityOfPage: `${o.baseUrl}${pathFor(o.lang, x.path)}`,
  },
  {
    "@type": "Dataset",
    ...dataset,
    creator: { "@id": org(o.baseUrl)["@id"] },
    datePublished: x.date,
    license: "https://creativecommons.org/licenses/by/4.0/",
    distribution: { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${o.baseUrl}${x.data}` },
  },
];

const crumbs = (l: ReturnType<typeof pick>, u: (p: string) => string, day: string, iso: string) =>
  `<nav class="crumbs" aria-label="${l("현재 위치", "You are here")}"><a href="${u("/research")}">${l("연구", "Research")}</a>${ico("chevron")}<span><time datetime="${iso}">${day}</time> · <a href="${u("/about")}">${l("이진호", "Jinho Lee")}</a></span></nav>`;

/** 12/12 글에서 확인하지 못한 말 두 곳을 고친다 */
const SOFTER: Record<Lang, { quote: string; tail: string }> = {
  ko: { quote: "무엇인지 밝히지 않은 페이지는 AI가 짐작해서 읽어야 한다.", tail: " 다만 이렇게 고치면 AI가 더 자주 추천한다는 근거는 아직 없다." },
  en: { quote: "A page that doesn't say what it is leaves AI to guess.", tail: " There is no evidence yet, though, that doing this makes AI recommend a tool more often." },
};

export function readabilityPageV2(o: Page) {
  const l = pick(o.lang), u = urlFor(o.lang), x = READABILITY_TEXT[o.lang], m = meta(o.lang).readability;
  const c = READABILITY_DATA.checks;
  const total = c.jsonld.yes + c.jsonld.no + c.jsonld.could_not_check;
  const share = (n: number) => `${Math.round((n / total) * 100)}%`;
  const num = (v: string, cls: string) => `<span class="num ${cls}" style="font-size:33px;font-weight:750;line-height:1.2">${v}</span>`;
  const table = `<div class="panel scrollx"><table class="table fold"><thead><tr>${x.cols.map((h, i) => `<th scope="col"${i ? ' class="num"' : ""}>${h}</th>`).join("")}</tr></thead><tbody>${READABILITY_ROWS.map((k) => {
    const v = c[k];
    return `<tr><th scope="row">${x.rows[k]}</th><td class="num" data-h="${x.cols[1]}">${v.yes}</td><td class="num${v.no ? " amber" : ""}" data-h="${x.cols[2]}">${v.no}</td><td class="num" data-h="${x.cols[3]}">${v.could_not_check}</td></tr>`;
  }).join("")}</tbody></table></div><p class="mini">${x.tblCap}</p>`;
  const last = x.sections.length - 1;
  const body = `<section><p style="margin-top:0">${x.lead}</p><p class="mini">${x.disclose}</p></section>
<section id="measured"><h2>${x.measuredH}</h2>${x.measured.map((p) => `<p>${p}</p>`).join("")}${table}<p>${x.afterTbl}</p></section>
${x.sections.map((s, i) => `<section id="p${i + 1}"><h2>${s.h}</h2>${s.p.map((p, j) => `<p>${p}${i === last && j === s.p.length - 1 ? SOFTER[o.lang].tail : ""}</p>`).join("")}${"quote" in s && s.quote ? `<blockquote>${SOFTER[o.lang].quote}</blockquote>` : ""}</section>`).join("\n")}
<section id="data"><h2>${x.dataH}</h2><p>${x.data}</p><p>${x.license} <a class="inline-link" href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener">CC BY 4.0</a></p><div class="acts top-gap">${download(l, READABILITY_DATA_PATH, "btn")}</div><p class="mini top-gap"><time datetime="${READ_REVISED}">${l("2026년 12월 17일", "December 17, 2026")}</time>${l("에 글을 고쳤어요. 학습용 크롤러를 막을 때 잃는 점을 더했고, 측정 결과는 그대로예요.", ": we added what you lose by blocking training crawlers. The measurements haven't changed.")}</p></section>`;
  const main = `${overview(
    `${crumbs(l, u, m.day, m.date)}<h1 id="page-title">${x.title}</h1><div class="hero-actions"><a class="btn primary" href="${u(CHECK_PATH)}">${l("내 사이트 점검하기", "Check your site")}${ico("right")}</a>${download(l, READABILITY_DATA_PATH)}</div>`,
    `<figure class="panel pad"><figcaption class="panel-title">${l("사이트 절반은 소프트웨어라고 표시하지 않았어요", "Half the sites don't say they are software")}</figcaption><p class="panel-desc" style="margin-bottom:17px">${l(`한 칸이 사이트 한 곳이에요. 모두 ${total}곳이에요.`, `One square is one site, ${total} in all.`)}</p>${cells(total, c.jsonld.yes)}<div class="legend"><span><i class="on"></i>${l(`소프트웨어라고 표시함 ${c.jsonld.yes}곳`, `${c.jsonld.yes} say they are software`)}</span><span><i></i>${l(`표시하지 않음 ${c.jsonld.no}곳`, `${c.jsonld.no} don't`)}</span></div></figure>`,
    "calm",
  )}
<div class="wrap"><div class="glance" style="margin-top:8px"><div>${num(l(`${c.robots.no}곳`, String(c.robots.no)), "mint")}<div><b>${l("답변용 크롤러를 막은 곳", "Sites that block AI answer crawlers")}</b><p>${l(`${total}곳 모두 답변용 크롤러가 들어갈 수 있었어요`, `All ${total} sites let them in`)}</p></div></div><div>${num(share(c.jsonld.yes), "amber")}<div><b>${l("소프트웨어라고 표시한 곳", "Say they are software")}</b><p>${l(`${total}곳 중 ${c.jsonld.yes}곳이에요`, `${c.jsonld.yes} of ${total}`)}</p></div></div><div>${num(share(c.text.no), "amber")}<div><b>${l("자바스크립트 없이 거의 빈 화면인 곳", "Almost blank without JavaScript")}</b><p>${l(`${total}곳 중 ${c.text.no}곳이에요`, `${c.text.no} of ${total}`)}</p></div></div></div>
${reader(l, [["measured", x.measuredH], ...x.sections.map((s, i): [string, string] => [`p${i + 1}`, s.h]), ["data", x.dataH]], body)}
${goGrid(l("이어서 보기", "Keep going"), [
    { href: u(CHECK_PATH), icon: "search", t: l("내 사이트도 확인하기", "Check your own site"), s: l("같은 방법으로 10초 만에 점검해요", "The same check, in 10 seconds") },
    { href: u(RESEARCH_PATH), icon: "chart", t: l("Claude Code 실험", "The Claude Code tests"), s: l("MakerIndex 목록을 알아서 부르는지 봤어요", "Does it call a tool directory on its own?") },
    { href: u("/research"), icon: "list", t: l("연구 목록", "All research"), s: l("지금까지 쓴 글을 모두 봐요", "Everything we have published") },
  ])}</div>`;
  return v2page({
    ...o, path: READABILITY_PATH, sheet: "main", ogType: "article", title: `${x.title} · MakerIndex`, description: x.desc, main,
    jsonLd: articleLd(o, m, READ_REVISED, { name: "AI crawler readability of independent makers' tool websites (December 2026, totals)", description: READABILITY_DATA.method }),
  });
}

export function callsPageV2(o: Page) {
  const l = pick(o.lang), u = urlFor(o.lang), m = meta(o.lang).calls;
  const revised = new Date(`${CALLS_REVISED}T00:00:00Z`);
  const revisedDay = l(`${revised.getUTCFullYear()}년 ${revised.getUTCMonth() + 1}월 ${revised.getUTCDate()}일`, revised.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }));
  const s = (id: string, h: string, ps: string[]) => `<section id="${id}"><h2>${h}</h2>${ps.map((p) => `<p>${p}</p>`).join("")}</section>`;
  const T: [string, string][] = [
    ["why", l("왜 측정했나요", "Why we measured")],
    ["how", l("어떻게 측정했나요", "How we measured")],
    ["learn", l("무엇을 알게 됐나요", "What we learned")],
    ["limits", l("한계", "Limits")],
    ["data", l("원자료", "Data")],
    ["history", l("고친 기록", "Revision history")],
  ];
  const t = (id: string) => T.find(([k]) => k === id)![1];
  const body = [
    s("why", t("why"), [l("MakerIndex는 AI가 찾아볼 수 있게 소프트웨어를 한곳에 모아요. 사용자가 MakerIndex라는 이름을 말하지 않아도 AI가 목록을 불러야 의미가 있어요. AI가 이런 목록을 얼마나 부르는지 공개한 곳을 찾지 못해 직접 측정했어요.", "MakerIndex gathers software in one place so that AI can find it. That only matters if AI calls the directory when the user never says the name MakerIndex. We found nobody who publishes how often AI calls a directory like this, so we measured it.")]),
    s("how", t("how"), [
      l("미리 정해 둔 질문 40개를 두 실험에서 똑같이 썼어요. 질문마다 새 대화를 열었고, MakerIndex만 연결했어요. 웹 검색도 쓸 수 있게 뒀어요.", "We wrote 40 questions in advance and used the same ones in both tests. Each question got a new conversation, with only MakerIndex connected and web search available."),
      l("목록을 불렀는지는 대화 기록으로 확인했어요. 답이 좋은지는 세지 않았어요.", "We read the conversation logs to see whether the directory was called. We did not measure whether the answers were good."),
    ]),
    s("learn", t("learn"), [
      l("<strong>AI가 읽는 소개 글이 비율을 가장 크게 바꿨어요.</strong> 커넥터에는 AI가 「이 질문에 이 도구를 쓸까」를 정할 때 읽는 짧은 소개 글이 붙어 있어요. 처음 글은 개인 개발자의 소프트웨어 목록이라고만 해서, AI가 좁은 주제의 목록으로 읽고 흔한 질문에서는 건너뛰었어요. 작은 도구와 새로 나온 도구까지 찾을 수 있는 곳이라고 분명히 적은 뒤에는 더 자주 불렀어요.", "<strong>The introduction AI reads changed the rate the most.</strong> A connector carries a short introduction that AI reads when it decides whether to use that tool for a question. Our first one only said it was a list of software by independent makers, so AI read it as a niche list and skipped it for common questions. Once it said clearly that small and newly released tools can be found there too, AI called it more often."),
      l("<strong>개인이나 작은 팀이 만든 도구를 찾는 질문에서는 늘 불렀어요.</strong> 두 실험 모두 같았어요.", "<strong>When a question asked for a tool by a solo maker or a small team, Claude Code always called the directory.</strong> That was the same in both tests."),
    ]),
    s("limits", t("limits"), [
      l("질문마다 한 번씩만 물었어요. 비율은 대략적인 값으로 봐 주세요.", "Each question was asked only once. Treat the percentages as rough."),
      l("Claude Code에서만 본 결과예요. 웹이나 폰에서 쓰는 앱에서는 다를 수 있어요.", "These results are for Claude Code only. The web and phone apps may behave differently."),
      l("MakerIndex를 운영하는 곳이 직접 측정한 결과예요.", "The measurement was made by the people who run MakerIndex."),
    ]),
    `<section id="data"><h2>${t("data")}</h2><p>${l("두 실험의 합계예요. 질문별 결과는 넣지 않았어요.", "The totals of both tests. Per-question results are not included.")}</p><p>${l("출처를 밝히면 이 자료를 자유롭게 쓸 수 있어요:", "The data is free to reuse with credit:")} <a class="inline-link" href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener">CC BY 4.0</a></p><div class="acts top-gap">${download(l, RESEARCH_DATA_PATH, "btn")}</div></section>`,
    s("history", t("history"), [
      `<strong><time datetime="${CALLS_REVISED}">${revisedDay}</time></strong> ${l("이 글은 처음에 실험 세 번을 다뤘어요. 조건이 같은 Claude Code 실험 두 번만 남기고 다시 썼고, claude.ai 웹에서 한 셋째 실험은 뺐어요. 조건이 달라 앞의 두 실험과 바로 비교할 수 없었고, 비율도 더 낮았어요.", "This piece first covered three tests. We rewrote it around the two Claude Code tests that share the same setup and took out the third, run in claude.ai on the web. Its setup was different, so it could not be compared directly, and its rate was lower.")}`,
    ]),
  ].join("\n");
  const main = `${overview(
    `${crumbs(l, u, m.day, m.date)}<h1 id="page-title">${m.title}</h1><p class="lead">${m.desc}</p><div class="hero-actions"><a class="btn primary" href="${u("/connect")}">${l("내 AI에 연결하기", "Connect your AI")}${ico("right")}</a>${download(l, RESEARCH_DATA_PATH)}</div>`,
    `<figure class="panel pad"><figcaption class="panel-title">${l(`MakerIndex 소개 글을 고치자 목록을 부른 비율이 <em class="mint">${FIRST}%에서 ${SECOND}%</em>로 늘었어요`, `After we rewrote MakerIndex's introduction, Claude Code's call rate rose from <em class="mint">${FIRST}% to ${SECOND}%</em>`)}</figcaption><p class="panel-desc" style="margin-bottom:20px">${l("도구를 찾는 질문 가운데 목록을 부른 비율이에요.", "Share of tool-finding questions where Claude Code called the directory.")}</p>${hbars(l("목록을 부른 비율", "Share that called the directory"), [
      { t: l("첫 실험", "First test"), n: FIRST, v: `${FIRST}%` },
      { t: l("둘째 실험", "Second test"), n: SECOND, v: `${SECOND}%`, self: true },
      { t: l("상관없는 질문", "Unrelated questions"), n: UNRELATED, v: `${UNRELATED}%` },
    ])}<p class="mini" style="margin-top:15px">${l("상관없는 질문에서는 두 실험 모두 한 번도 부르지 않았어요. 부르지 않는 것이 맞는 결과예요.", "In both tests, Claude Code never called the directory for unrelated questions. That is the right result.")}</p></figure>`,
    "calm",
  )}
<div class="wrap">${reader(l, T, body)}
${goGrid(l("이어서 보기", "Keep going"), [
    { href: u("/connect"), icon: "chat", t: l("내 AI에 연결하기", "Connect your AI"), s: l("한 번 연결하면 AI가 대화 중에 바로 소프트웨어를 찾아요", "Connect once and your AI searches as you chat") },
    { href: u(READABILITY_PATH), icon: "chart", t: l("사이트 86곳을 점검한 연구", "Our study of 86 sites"), s: l("사이트 절반은 소프트웨어라고 표시하지 않았어요", "Half the sites don't say they are software") },
    { href: u("/research"), icon: "list", t: l("연구 목록", "All research"), s: l("지금까지 쓴 글을 모두 봐요", "Everything we have published") },
  ])}</div>`;
  return v2page({
    ...o, path: RESEARCH_PATH, sheet: "main", ogType: "article", title: `${m.title} · MakerIndex`, description: m.desc, main,
    jsonLd: articleLd(o, m, CALLS_REVISED, { name: "Claude Code tool-directory call tests (two tests, totals)", description: CALLS_DATA.method }),
  });
}

export function researchRss(o: { lang: Lang; baseUrl: string }): string {
  const l = pick(o.lang), m = meta(o.lang);
  const abs = (p: string) => `${o.baseUrl}${pathFor(o.lang, p)}`;
  const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toUTCString();
  const items = [m.readability, m.calls].map((x) => `<item><title>${esc(x.title)}</title><link>${abs(x.path)}</link><guid isPermaLink="true">${abs(x.path)}</guid><pubDate>${day(x.date)}</pubDate><description>${esc(x.desc)}</description></item>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${l("MakerIndex 연구", "MakerIndex research")}</title><link>${abs("/research")}</link><atom:link href="${abs(RSS_PATH)}" rel="self" type="application/rss+xml"/><description>${l("AI가 무엇을 읽고 추천하는지 직접 재서 매달 한 편씩 올려요.", "First-hand measurements of what AI reads and recommends, one a month.")}</description><language>${o.lang}</language>
${items.join("\n")}
</channel></rss>
`;
}
