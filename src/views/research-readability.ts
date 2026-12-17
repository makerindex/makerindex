// 정기 측정 1호 /research/ai-readability-2026-12 (12/12 대표 공개 승인, 초안 reports/글/2026-12-12 ⑤ 연구 1호 일괄 점검 (초안).md)
// 모양은 첫 연구 글(/research/claude-tool-directory)과 같다. 표의 숫자는 합계 원자료 src/data/research-ai-readability-2026-12.json에서 바로 읽고,
// 본문의 숫자는 test/research-readability.test.ts가 원자료와 맞춰 본다. 사이트별 결과는 공개하지 않는다.
import { html, raw } from "hono/html";
import data from "../data/research-ai-readability-2026-12.json";
import { type Lang, pathFor } from "../i18n";
import { CHECK_PATH } from "./find-check";
import { page } from "./layout";
import { RESEARCH_PATH } from "./research";

export const READABILITY_PATH = "/research/ai-readability-2026-12";
export const READABILITY_DATA_PATH = `${READABILITY_PATH}/data.json`;
export const READABILITY_DATA = data;

type CheckKey = keyof typeof data.checks;
export const READABILITY_ROWS: CheckKey[] = ["opens", "robots", "noindex", "canonical", "text", "meta", "jsonld", "sitemap"];

export const READABILITY_TEXT = {
  en: {
    crumb: "Research",
    date: "December 12, 2026",
    series: "MakerIndex measurement no. 1",
    disclose: "MakerIndex runs the directory measured here and built the check used to measure it.",
    title: "AI can reach small tools. It still can't tell what they are.",
    desc: "We checked 86 independent makers' tool sites as AI crawlers read them. None blocks AI answer crawlers; only half say in structured data that they are software.",
    lead: "Many people who make software worry about the same thing: that AI assistants can't see their tool because something on the site is shutting them out. We checked every tool listed on MakerIndex to find out how often that is true. On the sites we measured, it almost never is. The crawlers get in. What they find once they are inside is the problem: half of these sites never say, in a form a machine can read without guessing, that they are software at all.",
    measuredH: "What we measured",
    measured: [
      "On 12 December 2026 we ran our public page check on all 97 published cards. Eleven point to someone else's platform: nine GitHub repositories, one npm package page and one site that redirects to GitHub. Their makers can't edit the tags we look at, so we set them aside. The other <strong>86 tools each have their own website, on 86 different domains.</strong>",
      "The check reads a page the way many AI crawlers do: plain HTML, no JavaScript. It records eight facts about the tool's own page.",
    ],
    cols: ["Check", "Yes", "No", "Could not check"],
    rows: {
      opens: "The page opens",
      robots: "robots.txt allows AI answer and search crawlers",
      noindex: "No noindex or nosnippet",
      canonical: "The canonical address is the tool page itself",
      text: "Text is readable without JavaScript",
      meta: "A title and a description",
      jsonld: "Software described in JSON-LD",
      sitemap: "The tool page is in the sitemap",
    } satisfies Record<CheckKey, string>,
    tblCap: "86 tools with their own website, 12 December 2026",
    afterTbl: "The typical site passed seven of the eight checks. 25 of the 86 sites (29%) passed all eight.",
    sections: [
      {
        h: "Nobody is locking the door",
        p: [
          "Not one of the 86 sites blocks any of the seven crawlers that Claude, ChatGPT, Perplexity, Google and Bing use to fetch pages for answers and search. None tells search engines to skip the page. None points its canonical address somewhere else.",
          "Five sites (6%) block a crawler that collects training data: ClaudeBot, or ClaudeBot and GPTBot. All five still allow the crawlers that fetch pages for answers. Blocking training and blocking answers are separate decisions. A maker can turn down having their pages used for training and still be found when an assistant searches the web. The cost is that future models won't learn about the tool from its own site, so a maker who wants to be known may prefer to leave both open. The robots.txt file has been able to express that difference since it was proposed in 1994. It only matters now because the two kinds of crawler finally do different jobs.",
          "Getting in, then, is not the problem on these sites. Being understood is.",
        ],
      },
      {
        h: "Half of them never say they are software",
        p: [
          "Only <strong>43 of the 86 sites (50%)</strong> describe themselves as software in structured data: a SoftwareApplication or WebApplication block in JSON-LD that names the product, its price and the systems it runs on.",
          "Without that block, a crawler has to work out from the prose that this is a tool rather than a blog post or a landing page for a consultancy. It also has to guess what the tool costs and where it runs. Sometimes it guesses well and sometimes it doesn't. We don't know how much weight any AI company gives to this block, and nobody outside those companies does. What the block does is take the guessing out.",
          "The share varies a lot by kind. Apps have it far more often (18 of 25, 72%) than MCP servers do (19 of 50, 38%). That is the opposite of what you would expect. MCP servers are built for AI to use, and they are the ones least likely to introduce themselves to it.",
        ],
        quote: "A crawler that can't tell what a page is has nothing to recommend.",
      },
      {
        h: "One in ten pages is blank without JavaScript",
        p: [
          "Nine sites (10%) showed almost nothing until JavaScript ran. Seven of them had fewer than 20 characters of visible text: a logo word, or “Loading…”. A person with a browser sees a full product page. Many AI crawlers fetch the HTML and move on, and to them the page is empty. Pre-rendering the first screen, or generating it at build time, fixes this.",
        ],
      },
      {
        h: "The rest are open questions, not failures",
        p: [
          "Some results are worth noting without treating them as faults.",
          "<strong>Sitemaps.</strong> For 26 sites (30%) the sitemap is an index that points to other sitemaps. We don't open every file, so we can't say whether the tool's page is listed. Thirteen sites had no sitemap we could find, and two had one that left out the tool's own page.",
          "<strong>Long descriptions.</strong> Twenty-eight sites (33%) have a description over 160 characters. Search results may cut it off. AI assistants read all of it. We don't count this as a failure.",
          "<strong>AI card files.</strong> Seventeen sites (20%) already publish an agent card or an MCP server card under <code>/.well-known/</code>, and fourteen of those are MCP servers. These formats are still being settled, so they are not among the eight checks. Twenty percent this early is notable all the same.",
          "<strong>Cloudflare.</strong> Forty sites (47%) sit behind Cloudflare. Depending on its settings, Cloudflare can stop AI crawlers at the firewall, independently of robots.txt. Our check doesn't pretend to be those crawlers, so it can't see that kind of block. If your site is behind Cloudflare, look at its AI crawler settings yourself.",
        ],
      },
      {
        h: "Limits of this measurement",
        p: [
          "This is not a random sample of the web. These are tools on MakerIndex. Most were imported from the official MCP Registry and from public GitHub projects that have their own website. Sites that want AI to find them are probably over-represented, which may explain why none of them blocks an answer crawler.",
          "The check reports facts it could see, not a score. A site that passes all eight is not a better tool. It only means nothing on the page gets in the way.",
          "We used the same code and the same crawler name as the public check. We did not impersonate any other crawler. We opened at most four sites at once and made a few requests to each. We don't publish per-site results.",
        ],
      },
      {
        h: "What to do with this",
        p: [
          "If you make a tool, start with the cheap fixes. Add a SoftwareApplication block with the name, a one-line description, the price and the systems it runs on. Make sure the first screen exists in the HTML. Keep the answer and search crawlers allowed. Training crawlers are your call, but blocking them means future models won't learn from your site.",
        ],
      },
    ],
    checkLink: "Run the same check on your own page.",
    checkNote: "It takes about ten seconds and keeps no record.",
    next: "We will keep measuring every month. The core checks will stay the same so the numbers can be compared, and we will add new measurements and better data as we go.",
    dataH: "Data",
    data: "The totals behind every number in this piece, with the method. Per-site results are not included.",
    license: "The data is free to reuse with credit:",
    moreH: "Earlier research",
    more: "Does Claude reach for a tool directory on its own? Three small tests",
  },
  ko: {
    crumb: "연구",
    date: "2026년 12월 12일",
    series: "MakerIndex 측정 1호",
    disclose: "측정 대상인 소프트웨어 목록과 측정에 쓴 점검 도구는 모두 MakerIndex가 운영한다.",
    title: "AI 크롤러는 개인 개발자의 사이트에 들어간다. 다만 무슨 소프트웨어인지는 알아보지 못한다",
    desc: "개인 개발자의 소프트웨어 사이트 86곳을 AI 크롤러와 같은 방식으로 점검했다. 답변용 크롤러를 막은 곳은 없었지만, 구조화 데이터로 소프트웨어임을 밝힌 곳은 절반뿐이었다.",
    lead: "서비스를 만든 사람들은 흔히 이런 걱정을 한다. 사이트 설정 어딘가가 AI를 막고 있어서 AI가 내 서비스를 못 보는 것 아닐까. 실제로 그런지 확인하려고 MakerIndex에 등록된 소프트웨어를 전부 점검했다. 측정한 사이트에서는 거의 그렇지 않았다. 크롤러는 들어간다. 문제는 들어간 다음이다. 절반의 사이트가 자신이 소프트웨어라는 사실조차 기계가 읽을 수 있는 형태로 밝히지 않는다.",
    measuredH: "무엇을 측정했나",
    measured: [
      "2026년 12월 12일, 공개 점검 도구로 MakerIndex에 공개된 소프트웨어 97개를 전부 점검했다. 이 가운데 11개는 다른 플랫폼에 있는 페이지다. GitHub 저장소 9개, npm 패키지 페이지 1개, GitHub로 리디렉션되는 사이트 1개다. 이런 페이지는 개발자가 메타 태그나 구조화 데이터를 직접 고칠 수 없으므로 집계에서 따로 뺐다. 나머지 <strong>86개는 모두 자체 웹사이트가 있고, 도메인도 86개로 전부 다르다.</strong>",
      "점검 도구는 상당수 AI 크롤러처럼 자바스크립트를 실행하지 않고 HTML만 읽는다. 그리고 각 소프트웨어 페이지에서 8가지 항목을 확인한다.",
    ],
    cols: ["항목", "통과", "미통과", "확인 불가"],
    rows: {
      opens: "페이지가 정상적으로 열린다",
      robots: "robots.txt가 AI 답변·검색용 크롤러를 허용한다",
      noindex: "noindex·nosnippet 지시어가 없다",
      canonical: "canonical URL이 소프트웨어 페이지 자신을 가리킨다",
      text: "자바스크립트 없이도 본문이 보인다",
      meta: "title과 meta description이 있다",
      jsonld: "JSON-LD로 소프트웨어 정보를 제공한다",
      sitemap: "사이트맵에 소프트웨어 페이지가 들어 있다",
    } satisfies Record<CheckKey, string>,
    tblCap: "자체 웹사이트가 있는 소프트웨어 86개, 2026년 12월 12일",
    afterTbl: "중간값은 8개 중 7개 통과였다. 86곳 중 25곳(29%)은 8개를 모두 통과했다.",
    sections: [
      {
        h: "크롤러를 막은 곳은 없다",
        p: [
          "86곳 중 Claude, ChatGPT, Perplexity, Google, Bing이 답변과 검색에 쓰는 크롤러 7종 가운데 하나라도 막은 곳은 없었다. noindex로 검색 노출을 막은 곳도, canonical URL을 다른 주소로 지정한 곳도 없었다.",
          "학습 데이터를 수집하는 크롤러를 막은 곳은 5곳(6%)이다. ClaudeBot만 막았거나 ClaudeBot과 GPTBot을 함께 막았다. 이 5곳 모두 답변을 위해 페이지를 가져가는 크롤러는 허용해 두었다. 둘은 별개의 결정이다. 개발자는 자기 콘텐츠가 학습에 쓰이는 것은 거부하면서도, AI가 웹을 검색해서 답할 때는 자기 사이트가 나오게 할 수 있다. 대신 앞으로 나올 AI는 그 사이트의 글을 학습하지 못한다. 알려지는 것이 중요하다면 둘 다 열어 두는 편이 나을 수 있다. robots.txt는 1994년 처음 제안됐을 때부터 이런 구분을 표현할 수 있었다. 그 구분이 이제야 의미를 갖는 것은 두 종류의 크롤러가 비로소 서로 다른 일을 하게 됐기 때문이다.",
          "결국 이 사이트들의 문제는 크롤러가 들어가느냐가 아니다. 들어가서 무엇인지 알아볼 수 있느냐다.",
        ],
      },
      {
        h: "사이트 절반은 자신이 소프트웨어라고 밝히지 않는다",
        p: [
          "86곳 중 <strong>43곳(50%)</strong>만 구조화 데이터로 자신이 소프트웨어임을 밝히고 있었다. JSON-LD의 SoftwareApplication이나 WebApplication 스키마로 제품 이름, 가격, 지원 운영체제를 적어 두는 방식이다.",
          "이 정보가 없으면 크롤러는 본문만 보고 이 페이지가 블로그 글이나 회사 소개 페이지가 아니라 소프트웨어라는 사실을 스스로 판단해야 한다. 가격과 지원 환경도 추측해야 한다. 추측은 맞을 때도 있고 틀릴 때도 있다. AI 기업들이 이 데이터에 얼마나 비중을 두는지는 우리도 모르고, 해당 기업 밖의 누구도 알지 못한다. 확실한 것은 구조화 데이터가 그런 추측을 필요 없게 만든다는 점이다.",
          "갖춘 비율은 종류마다 크게 달랐다. 앱은 25곳 중 18곳(72%)이 갖추고 있었지만 MCP 서버는 50곳 중 19곳(38%)에 그쳤다. 예상과 반대되는 결과다. AI가 사용하라고 만든 MCP 서버가 정작 AI에게 자신을 가장 덜 설명하고 있다.",
        ],
        quote: "무엇인지 알 수 없는 페이지는 추천될 수도 없다.",
      },
      {
        h: "열 곳 중 한 곳은 자바스크립트 없이는 빈 화면이다",
        p: [
          "9곳(10%)은 자바스크립트가 실행되기 전까지 사실상 아무 내용도 보여 주지 않았다. 그중 7곳은 HTML에 보이는 텍스트가 20자도 되지 않았다. 로고 글자 하나나 ‘Loading…’이 전부였다. 브라우저로 접속한 사람에게는 완성된 제품 페이지지만, HTML만 가져가는 상당수 AI 크롤러에게는 빈 페이지다. 첫 화면을 서버 사이드 렌더링(SSR)이나 정적 생성(SSG)으로 HTML에 미리 담아 두면 해결된다.",
        ],
      },
      {
        h: "나머지 결과는 결함이라기보다 더 확인해야 할 부분이다",
        p: [
          "다음 결과는 문제로 단정하지 않고 기록만 남긴다.",
          "<strong>사이트맵.</strong> 26곳(30%)은 사이트맵이 다른 사이트맵 여러 개를 묶은 사이트맵 인덱스였다. 점검 도구는 하위 파일까지 열지 않기 때문에 소프트웨어 페이지가 포함돼 있는지는 판단하지 않았다. 13곳은 사이트맵을 찾을 수 없었고, 2곳은 사이트맵에 소프트웨어 페이지가 빠져 있었다.",
          "<strong>긴 description.</strong> 28곳(33%)은 meta description이 160자를 넘었다. 검색 결과에서는 뒷부분이 잘릴 수 있지만 AI는 끝까지 읽는다. 미통과로 보지 않았다.",
          "<strong>AI용 메타데이터 파일.</strong> 17곳(20%)이 이미 <code>/.well-known/</code> 경로에 에이전트 카드(A2A)나 MCP 서버 카드 같은 파일을 두고 있었고, 그중 14곳이 MCP 서버였다. 아직 표준이 정해지는 중이라 8가지 항목에는 넣지 않았다. 그럼에도 초기 단계에 20%라는 수치는 주목할 만하다.",
          "<strong>Cloudflare.</strong> 40곳(47%)이 Cloudflare를 쓰고 있었다. Cloudflare는 설정에 따라 robots.txt와 별개로 방화벽 단에서 AI 크롤러를 차단할 수 있다. 점검 도구는 다른 크롤러를 사칭하지 않기 때문에 이런 차단은 확인할 수 없다. Cloudflare를 쓰고 있다면 대시보드의 AI 크롤러 설정을 직접 확인해 보는 것이 좋다.",
        ],
      },
      {
        h: "이 측정의 한계",
        p: [
          "이 결과는 웹 전체에서 무작위로 뽑은 표본이 아니다. MakerIndex에 등록된 소프트웨어이고, 대부분 공식 MCP 레지스트리와 자체 웹사이트가 있는 공개 GitHub 프로젝트에서 수집했다. AI에 노출되기를 원하는 사이트가 실제보다 많이 포함됐을 가능성이 높고, 답변용 크롤러를 막은 곳이 한 곳도 없는 것도 그 영향일 수 있다.",
          "점검 도구는 확인한 사실만 기록하고 점수를 매기지 않는다. 8개를 모두 통과했다고 해서 더 좋은 소프트웨어라는 뜻은 아니다. 페이지에 노출을 가로막는 요소가 없다는 뜻일 뿐이다.",
          "측정에는 공개 점검 도구와 같은 코드, 같은 크롤러 이름을 사용했고 다른 크롤러를 사칭하지 않았다. 동시에 최대 4곳까지만 접속했고, 사이트당 요청은 몇 건에 그쳤다. 사이트별 결과는 공개하지 않는다.",
        ],
      },
      {
        h: "무엇부터 고칠까",
        p: [
          "소프트웨어를 만들었다면 비용이 적게 드는 것부터 고치면 된다. 이름, 한 줄 설명, 가격, 지원 운영체제를 담은 SoftwareApplication 스키마를 추가한다. 첫 화면이 HTML에 담겨 있도록 한다. 답변·검색용 크롤러는 허용해 둔다. 학습용 크롤러를 막을지는 각자 정할 일이지만, 막으면 앞으로 나올 AI가 내 사이트의 글을 학습하지 못한다.",
        ],
      },
    ],
    checkLink: "내 사이트도 같은 방식으로 점검할 수 있다.",
    checkNote: "10초 정도 걸리고, 결과는 저장하지 않는다.",
    next: "측정은 매달 이어 간다. 수치를 비교할 수 있도록 기본 항목은 유지하되, 새로운 측정과 보완된 자료를 더해 나갈 것이다.",
    dataH: "원자료",
    data: "이 글의 모든 숫자에 해당하는 합계와 측정 방법이다. 사이트별 결과는 넣지 않았다.",
    license: "출처를 밝히면 이 자료를 자유롭게 쓸 수 있다:",
    moreH: "이전 연구",
    more: "Claude는 소프트웨어 목록을 알아서 부를까? 작은 실험 세 가지",
  },
};

export function readabilityPage(o: { lang: Lang; baseUrl: string }) {
  const x = READABILITY_TEXT[o.lang];
  const url = `${o.baseUrl}${pathFor(o.lang, READABILITY_PATH)}`;
  const dataUrl = `${o.baseUrl}${READABILITY_DATA_PATH}`;
  const body = html`<article class="doc research">
<p class="small mut" style="margin:0 0 10px">${x.crumb} · ${x.series} · <time datetime="${data.measured_at}">${x.date}</time></p>
<h1>${x.title}</h1>
<p class="dek">${x.lead}</p>
<p class="small mut">${x.disclose}</p>

<h2>${x.measuredH}</h2>
${x.measured.map((p) => html`<p>${raw(p)}</p>`)}
<div class="tbl-wrap"><table class="tbl rfit">
<caption class="small mut" style="caption-side:bottom;text-align:left;padding-top:6px">${x.tblCap}</caption>
<thead><tr>${x.cols.map((c, i) => html`<th style="width:${i === 0 ? 55 : 15}%">${c}</th>`)}</tr></thead>
<tbody>${READABILITY_ROWS.map((k) => {
    const c = data.checks[k];
    return html`<tr><td>${x.rows[k]}</td><td class="n">${c.yes}</td><td class="n">${c.no}</td><td class="n">${c.could_not_check}</td></tr>`;
  })}</tbody>
</table></div>
<p>${x.afterTbl}</p>

${x.sections.map(
  (s) => html`<h2>${s.h}</h2>
${s.p.map((p) => html`<p>${raw(p)}</p>`)}${"quote" in s && s.quote ? html`<blockquote class="rquote">${s.quote}</blockquote>` : ""}`,
)}
<p><a href="${pathFor(o.lang, CHECK_PATH)}"><strong>${x.checkLink}</strong></a> ${x.checkNote}</p>
<p>${x.next}</p>

<h2>${x.dataH}</h2>
<p>${x.data}</p>
<p><a href="${READABILITY_DATA_PATH}"><code>${dataUrl.replace(/^https?:\/\//, "")}</code></a></p>
<p class="small mut">${x.license} <a href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener">CC BY 4.0</a></p>

<p class="small mut" style="margin-top:28px">${x.moreH}: <a href="${pathFor(o.lang, RESEARCH_PATH)}">${x.more}</a></p>
</article>`;

  return page({
    lang: o.lang,
    path: READABILITY_PATH,
    baseUrl: o.baseUrl,
    title: `${x.title} · MakerIndex`,
    description: x.desc,
    body,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Article",
          headline: x.title,
          description: x.desc,
          datePublished: data.measured_at,
          inLanguage: o.lang,
          author: { "@type": "Organization", name: "MakerIndex", url: o.baseUrl },
          publisher: { "@type": "Organization", name: "MakerIndex", url: o.baseUrl },
          mainEntityOfPage: url,
        },
        {
          "@type": "Dataset",
          name: "AI crawler readability of independent makers' tool websites (December 2026, totals)",
          description: data.method,
          creator: { "@type": "Organization", name: "MakerIndex" },
          datePublished: data.measured_at,
          license: "https://creativecommons.org/licenses/by/4.0/",
          distribution: { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: dataUrl },
        },
      ],
    },
  });
}
