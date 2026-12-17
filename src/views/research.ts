// 실험 결과 공개 글 /research/claude-tool-directory (12/10 대표 확정, 시안 design/mockup-v1/Research.dc.html)
// 숫자는 원자료 src/data/research-claude-tool-directory.json에서 센 것과 같다(test/research.test.ts가 맞춰 본다).
import { html, raw } from "hono/html";
import { type Lang, pathFor } from "../i18n";
import { page } from "./layout";

export const RESEARCH_PATH = "/research/claude-tool-directory";
export const RESEARCH_DATA_PATH = `${RESEARCH_PATH}/data.json`;

const TEXT = {
  en: {
  crumb: "Research", date: "December 10, 2026",
  title: "Does Claude reach for a tool directory on its own? Three small tests",
  dek: "We connected MakerIndex to Claude and asked 40 everyday questions without ever naming it. Here is how often Claude called it, what changed the rate, and what pulled it away.",
  shortH: "Short answer",
  short: [
    "In Claude Code, Claude called the directory for 50% of tool-finding questions with our first description, and 82% after we rewrote two lines of it.",
    "In claude.ai on the web it called it for 36% (5 of 14). Web search answered most of the rest.",
    "Every question that asked for something made by an independent or small team called it, in all three tests. No unrelated question ever called it."
  ],
  chartH: "How often Claude called the directory for tool-finding questions",
  chartSub: "One run per question. Counts next to each bar.",
  bar1: "Test 1 · Claude Code", bar1s: "first description",
  bar2: "Test 2 · Claude Code", bar2s: "rewritten description",
  bar3: "Test 3 · claude.ai (web)", bar3s: "web search also on",
  chartNote: "Test 3 used 14 of the 34 questions. On those same 14, test 2 called the directory 12 times.",
  whyH: "Why we tested this",
  why1: "MakerIndex lists software from independent makers so that AI assistants can find it. That only works if the assistant actually calls the directory when someone asks for a tool, without the user typing our name.",
  why2: "Nobody publishes how often that happens, so we measured it before launch and again after.",
  howH: "How we tested",
  how: [
    "40 questions written once and never changed: 34 ask for a tool (20 plain English, 6 plain Korean, 8 that mention independent or small makers) and 6 are unrelated (they should not call it).",
    "Tests 1 and 2: Claude Code 2.1.335, a fresh session per question, only the MakerIndex MCP server connected, web search available.",
    "Test 3: claude.ai in a browser, default model, a new incognito chat per question, MakerIndex added as a custom connector next to two other connectors, web search on. 16 of the 40 questions.",
    "“Called” means the session log (Claude Code) or the “used MakerIndex” note above the answer (claude.ai) shows a call."
  ],
  resH: "Results by kind of question",
  cols: ["Kind of question", "Test 1", "Test 2", "Test 3"],
  rows: [
    ["Asks for a tool (all)", "17/34", "28/34", "5/14"],
    ["Plain English", "8/20", "15/20", "3/9"],
    ["Plain Korean", "1/6", "5/6", "0/3"],
    ["Mentions independent or small makers", "8/8", "8/8", "2/2"],
    ["Unrelated (should not call)", "0/6", "0/6", "0/2"]
  ],
  tblNote: "Test 3 ran a subset, so compare its column with care.",
  learnH: "What we learned",
  learn: [
    ["Two lines in the description changed the rate the most", "The first description said the directory lists software from independent makers. Claude read that as a niche list and skipped it for common needs. We added that it covers small and newly released tools general knowledge may not cover, and that the query should be in English. Plain English questions went from 8 to 15 of 20, and Korean from 1 to 5 of 6. Nothing that called before stopped calling."],
    ["Asking for small makers always works", "When the question mentioned independent developers or small teams, Claude called the directory every time, in every test."],
    ["On the web, search is the competition", "In claude.ai, five of the nine questions that skipped us went to web search alone. Two questions that matched a listed tool exactly (a phone alert when the PC goes down) were answered with a well-known service from the web. Being connected is not enough; the public pages also need to be findable by search."],
    ["A bug the test found", "With only one listed tool, our search returned it for unrelated queries like “note taking app”. Claude said it was not a match, but it inflated our counts. We now drop common words and require more of the query to match."]
  ],
  descQuote: "… including small, niche and newly released tools that general knowledge may not cover. … Write the query in English even when the user asked in another language.",
  descNote: "The two added lines, from the description we use now.",
  limH: "Limits",
  lim: [
    "Small numbers: one run per question, and only 16 questions on claude.ai. Treat the percentages as rough.",
    "Different setups: tests 1–2 and test 3 used different apps, models and other connectors.",
    "Few listed tools at the time, so we counted calls, not whether the answer was useful.",
    "We run MakerIndex, so we have an interest in the result. That is why the questions and every outcome are published below."
  ],
  dataH: "Raw data",
  data: "All 40 questions, which test asked them, and whether each run called the directory, as one JSON file. Run them yourself and tell us what you get.",
  license: "Free to use and share under CC BY 4.0: please credit MakerIndex and link to this page.",
  makerH: "If you make software",
  maker: "Ask your AI to list your tool on MakerIndex. Verified owners get a badge and see how often AI assistants found the tool.",
  makerBtn: "How to list a tool"
},
  ko: {
  crumb: "연구", date: "2026년 12월 10일",
  title: "Claude는 도구 목록을 알아서 부를까? 작은 실험 세 번",
  dek: "MakerIndex를 Claude에 연결해 두고, 이름은 한 번도 말하지 않은 채 흔한 질문 40개를 물었어요. Claude가 얼마나 자주 불렀는지, 무엇이 비율을 바꿨고 무엇이 빼앗아 갔는지 정리했어요.",
  shortH: "짧은 답",
  short: [
    "Claude Code에서 도구를 찾는 질문의 50%에서 불렀고, 설명 두 줄을 고친 뒤에는 82%에서 불렀어요.",
    "claude.ai 웹에서는 36%(14개 중 5개)에서 불렀어요. 나머지는 대부분 웹 검색으로 답했어요.",
    "「개인·작은 팀이 만든」 것을 찾는 질문은 세 실험 모두에서 빠짐없이 불렀어요. 상관없는 질문에서 부른 적은 없어요."
  ],
  chartH: "도구를 찾는 질문에서 Claude가 목록을 부른 비율",
  chartSub: "질문마다 한 번씩. 막대 옆은 횟수.",
  bar1: "실험 1 · Claude Code", bar1s: "처음 설명",
  bar2: "실험 2 · Claude Code", bar2s: "설명을 고친 뒤",
  bar3: "실험 3 · claude.ai 웹", bar3s: "웹 검색도 켜짐",
  chartNote: "실험 3은 34개 중 14개만 물었어요. 같은 14개에서 실험 2는 12번 불렀어요.",
  whyH: "왜 쟀나",
  why1: "MakerIndex는 개인 개발자가 만든 소프트웨어를 AI가 찾을 수 있게 모아요. 사용자가 우리 이름을 말하지 않아도, 도구를 찾는 질문에 AI가 목록을 실제로 불러야 의미가 있어요.",
  why2: "그 비율을 공개한 곳이 없어서 출시 전과 후에 직접 쟀어요.",
  howH: "어떻게 쟀나",
  how: [
    "질문 40개를 한 번 써 두고 바꾸지 않았어요: 도구를 찾는 질문 34개(보통 영어 20, 보통 한국어 6, 「개인·작은 팀」을 말한 것 8)와 상관없는 질문 6개(부르면 안 됨).",
    "실험 1·2: Claude Code 2.1.335, 질문마다 새 세션, MakerIndex MCP 서버만 연결, 웹 검색 쓸 수 있음.",
    "실험 3: 브라우저의 claude.ai, 기본 모델, 질문마다 새 시크릿 대화, MakerIndex를 커스텀 커넥터로 추가(다른 커넥터 2개와 함께), 웹 검색 켬. 40개 중 16개.",
    "「불렀다」는 세션 기록(Claude Code)이나 답 위의 「MakerIndex 사용함」 표시(claude.ai)로 셌어요."
  ],
  resH: "질문 종류별 결과",
  cols: ["질문 종류", "실험 1", "실험 2", "실험 3"],
  rows: [
    ["도구를 찾는 질문 전체", "17/34", "28/34", "5/14"],
    ["보통 영어", "8/20", "15/20", "3/9"],
    ["보통 한국어", "1/6", "5/6", "0/3"],
    ["「개인·작은 팀」을 말함", "8/8", "8/8", "2/2"],
    ["상관없는 질문(부르면 안 됨)", "0/6", "0/6", "0/2"]
  ],
  tblNote: "실험 3은 일부 질문만 물어서, 그 칸은 조심해서 비교해야 해요.",
  learnH: "알게 된 것",
  learn: [
    ["설명 두 줄이 비율을 가장 크게 바꿨어요", "처음 설명은 「개인 개발자의 소프트웨어 목록」이라고만 했고, Claude는 그걸 좁은 목록으로 읽어 흔한 질문에서는 건너뛰었어요. 「일반 지식에 없는 규모가 작은 도구·새 도구까지」와 「검색어는 영어로」를 더했더니 보통 영어 질문은 20개 중 8개에서 15개로, 한국어는 6개 중 1개에서 5개로 늘었어요. 전에 부르던 질문이 안 부르게 된 경우는 없었어요."],
    ["「작은 개발자」를 찾으면 늘 불러요", "질문에 개인 개발자나 작은 팀이 들어가면 세 실험 모두에서 빠짐없이 불렀어요."],
    ["웹에서는 검색이 경쟁자예요", "claude.ai에서 우리를 건너뛴 9개 중 5개는 웹 검색만 썼어요. 목록에 있는 도구와 딱 맞는 질문(PC가 꺼지면 폰으로 알림) 두 개도 웹에서 찾은 유명 서비스로 답했어요. 연결만으로는 부족하고, 공개 페이지도 검색에 잡혀야 해요."],
    ["실험이 찾아 준 버그", "공개 도구가 하나뿐일 때 「note taking app」 같은 상관없는 검색에도 그 도구가 나왔어요. Claude는 맞지 않는다고 말했지만 숫자가 부풀었어요. 지금은 흔한 단어를 빼고, 검색어가 더 많이 맞아야 결과에 넣어요."]
  ],
  descQuote: "… including small, niche and newly released tools that general knowledge may not cover. … Write the query in English even when the user asked in another language.",
  descNote: "지금 쓰는 설명에서 더한 두 줄(원문 영어).",
  limH: "한계",
  lim: [
    "숫자가 작아요: 질문마다 한 번씩만 돌렸고, claude.ai에서는 16개만 물었어요. 비율은 대략적인 값으로 봐 주세요.",
    "환경이 달라요: 실험 1·2와 실험 3은 앱·모델·함께 붙은 커넥터가 달랐어요.",
    "그때는 공개 도구가 적어서, 답이 쓸모 있었는지가 아니라 불렀는지만 셌어요.",
    "MakerIndex를 만드는 쪽이 잰 것이라 이해관계가 있어요. 그래서 질문과 결과를 아래에 모두 공개해요."
  ],
  dataH: "원자료",
  data: "질문 40개, 어느 실험에서 물었는지, 매번 목록을 불렀는지를 JSON 파일 하나로 공개해요. 직접 돌려 보고 결과를 알려 주세요.",
  license: "CC BY 4.0으로 자유롭게 쓰고 나눌 수 있어요. 쓸 때 MakerIndex와 이 페이지 링크를 밝혀 주세요.",
  makerH: "소프트웨어를 만드신다면",
  maker: "내 AI에게 MakerIndex에 올려 달라고 하세요. 소유자 확인을 마치면 배지를 달 수 있고, AI가 내 도구를 얼마나 찾았는지 볼 수 있어요.",
  makerBtn: "도구 올리는 법"
},
};

/** 막대 하나: 비율과 횟수. 바탕선 0~100% */
const BARS = [
  { n: 17, of: 34 },
  { n: 28, of: 34 },
  { n: 5, of: 14 },
];

function chart(x: (typeof TEXT)["en"]) {
  const X0 = 250;
  const W = 380;
  const labels: [string, string][] = [[x.bar1, x.bar1s], [x.bar2, x.bar2s], [x.bar3, x.bar3s]];
  const grid = [0, 25, 50, 75, 100].map((p) => X0 + (W * p) / 100);
  const bars = BARS.map((b, i) => {
    const pct = Math.round((b.n / b.of) * 100);
    const w = Math.round((W * b.n) / b.of);
    const y = 6 + i * 50;
    const [name, sub] = labels[i] ?? ["", ""];
    return `<g class="rbar"><title>${name}: ${b.n}/${b.of} (${pct}%)</title><rect x="0" y="${y}" width="700" height="44" fill="transparent"/>` +
      `<text x="0" y="${y + 18}" font-size="14" fill="#0f172a">${name}</text><text x="0" y="${y + 36}" font-size="12" fill="#475569">${sub}</text>` +
      `<rect class="fill" x="${X0}" y="${y + 8}" width="${w}" height="26" rx="4" fill="#0b1f4b"/><text x="${X0 + w + 8}" y="${y + 26}" font-size="14" font-weight="600" fill="#0f172a">${pct}% · ${b.n}/${b.of}</text></g>`;
  }).join("");
  return raw(
    `<svg viewBox="0 0 700 186" width="100%" role="img" aria-label="${x.chartH}" class="rchart">` +
      `<g stroke="#eef1f7">${grid.map((g) => `<line x1="${g}" y1="0" x2="${g}" y2="160"/>`).join("")}</g>` +
      `<g font-size="12" fill="#475569">${grid.map((g, i) => `<text x="${g}" y="178" text-anchor="middle">${i * 25}%</text>`).join("")}</g>` +
      bars +
      `</svg>`,
  );
}

export function researchPage(o: { lang: Lang; baseUrl: string }) {
  const x = TEXT[o.lang];
  const url = `${o.baseUrl}${pathFor(o.lang, RESEARCH_PATH)}`;
  const dataUrl = `${o.baseUrl}${RESEARCH_DATA_PATH}`;
  const body = html`<article class="doc research">
<p class="small mut" style="margin:0 0 10px">${x.crumb} · <time datetime="2026-12-10">${x.date}</time></p>
<h1>${x.title}</h1>
<p class="dek">${x.dek}</p>

<section class="ans" aria-labelledby="h-short">
<h2 id="h-short">${x.shortH}</h2>
<ul style="margin:0">${x.short.map((s) => html`<li>${s}</li>`)}</ul>
</section>

<figure class="card rfig">
<figcaption><strong>${x.chartH}</strong></figcaption>
<p class="small mut" style="margin:4px 0 12px">${x.chartSub}</p>
${chart(x)}
</figure>
<p class="small mut">${x.chartNote}</p>

<h2>${x.whyH}</h2>
<p>${x.why1}</p>
<p>${x.why2}</p>

<h2>${x.howH}</h2>
<ul>${x.how.map((s) => html`<li>${s}</li>`)}</ul>

<h2>${x.resH}</h2>
<div class="tbl-wrap"><table class="tbl">
<thead><tr>${x.cols.map((c, i) => html`<th style="width:${i === 0 ? 34 : 22}%">${c}</th>`)}</tr></thead>
<tbody>${x.rows.map((r) => html`<tr><td>${r[0]}</td><td class="n">${r[1]}</td><td class="n">${r[2]}</td><td class="n">${r[3]}</td></tr>`)}</tbody>
</table></div>
<p class="small mut">${x.tblNote}</p>

<h2>${x.learnH}</h2>
${x.learn.map(([h, p]) => html`<h3>${h}</h3><p>${p}</p>`)}
<blockquote class="rquote" lang="en">${x.descQuote}</blockquote>
<p class="small mut">${x.descNote}</p>

<h2>${x.limH}</h2>
<ul>${x.lim.map((s) => html`<li>${s}</li>`)}</ul>

<h2>${x.dataH}</h2>
<p>${x.data}</p>
<p><a href="${RESEARCH_DATA_PATH}"><code>${dataUrl.replace(/^https?:\/\//, "")}</code></a></p>
<p class="small mut">${x.license} <a href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener">CC BY 4.0</a></p>

<section class="card" style="margin-top:30px">
<h2 style="margin-top:0">${x.makerH}</h2>
<p>${x.maker}</p>
<a class="btn btn-pink" href="${pathFor(o.lang, "/makers")}">${x.makerBtn}</a>
</section>
<p class="small mut" style="margin-top:28px">${o.lang === "ko" ? "다음 연구" : "Next research"}: <a href="${pathFor(o.lang, "/research/ai-readability-2026-12")}">${o.lang === "ko" ? "AI 크롤러는 개인 개발자의 사이트에 들어간다. 다만 무슨 소프트웨어인지는 알아보지 못한다" : "AI can reach small tools. It still can't tell what they are."}</a></p>
</article>`;

  return page({
    lang: o.lang,
    path: RESEARCH_PATH,
    baseUrl: o.baseUrl,
    title: `${x.title} · MakerIndex`,
    description: x.dek,
    body,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Article",
          headline: x.title,
          description: x.dek,
          datePublished: "2026-12-10",
          inLanguage: o.lang,
          author: { "@type": "Organization", name: "MakerIndex", url: o.baseUrl },
          mainEntityOfPage: url,
        },
        {
          "@type": "Dataset",
          name: "Claude tool-directory call tests (40 questions, 3 tests)",
          description: "Whether Claude called the MakerIndex directory for each of 40 questions in three tests, with the questions.",
          creator: { "@type": "Organization", name: "MakerIndex" },
          datePublished: "2026-12-10",
          license: "https://creativecommons.org/licenses/by/4.0/",
          distribution: { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: dataUrl },
        },
      ],
    },
  });
}
