// 만드는 사람 알리기 안내 /makers/launch (12/10 대표 확정, 시안 design/mockup-v1/LaunchGuide.dc.html)
// 「AI로 만든 도구, 어디에 올려 알릴까?」라는 질문에 검색·AI 답이 인용할 수 있게, 다른 곳까지 솔직하게 정리한다.
// 다른 곳 설명은 12/10 각 곳 공식 안내와 맞춰 봄(Show HN 안내, Product Hunt 출시 FAQ, MCP Registry README, Claude 커넥터 제출 문서).
import { html } from "hono/html";
import { type Lang, pathFor } from "../i18n";
import { page } from "./layout";
import { RESEARCH_PATH } from "./research";

export const LAUNCH_PATH = "/makers/launch";

const TEXT = {
  en: {
  crumb: "For makers", updated: "Updated December 10, 2026",
  title: "You built a tool with AI. Where do you post it so people find it?",
  dek: "A short, honest checklist for makers who built an app, script or MCP server with Claude, ChatGPT or another AI, and now want people (and their AI assistants) to find it.",
  shortH: "Short answer",
  desc: "Where to post a tool you built with AI: your own page first, then lasting listings (MakerIndex, so AI assistants find it), then Show HN, Product Hunt or Reddit.",
  short: "Give it a clear page of its own first. Then list it where it stays findable (directories and registries, including MakerIndex so AI assistants can find it), and only then post it where people gather on one day (Show HN, Product Hunt, Reddit). One-day launches fade; listings and your own page keep working.",
  orderH: "A good order",
  orderP: "Each step makes the next one work better.",
  steps: [
    ["Write one clear page", "Say what it does in the first paragraph, who it is for, the price and the platforms. This is the paragraph search engines and AI assistants quote.", ""],
    ["List it where it stays", "Directories and registries keep sending people for months. On MakerIndex your AI lists it for you, you verify ownership, and AI assistants connected to MakerIndex can recommend it.", "us"],
    ["Post it where people are, on one day", "Show HN, Product Hunt, Reddit, Indie Hackers. Pick one or two, be there to answer comments, and say plainly that you made it.", ""],
    ["Keep it alive", "Update the page and the listings when you ship. Lists drop tools that look abandoned, and so do AI answers.", ""]
  ],
  whereH: "Where to post",
  whereP: "Places that work for small tools. We have no deal with any of them.",
  cols: ["Where", "Good for", "What to prepare", "How long it lasts"],
  rows: [
    ["Your own site or README", "Everything else links here", "One clear first paragraph, a screenshot, price, how to install", "As long as you keep it"],
    ["Google Search Console · Bing Webmaster Tools", "Getting your page into search (and into AI answers that use search)", "Verify the site, submit a sitemap", "Ongoing"],
    ["MakerIndex", "Being found by AI assistants (Claude, ChatGPT and others) when someone asks for a tool", "Ask your AI to list it; verify ownership", "Ongoing; free"],
    ["Show HN (Hacker News)", "Developer tools, things people can try right away", "A working demo without a sign-up wall; a short first comment on why you made it", "1–2 days"],
    ["Product Hunt", "Consumer and productivity apps", "Images, a tagline, being online on launch day", "1 day, then a page that stays"],
    ["Reddit (r/SideProject and topic communities)", "Early feedback from people with the problem", "Read each community's self-promotion rules first", "1–3 days"],
    ["Indie Hackers", "Telling the story of building it", "A post about what you learned, not only an ad", "Days to weeks"],
    ["GitHub lists (awesome-…)", "Open source tools, developer tools", "A pull request that follows the list's format", "Months"],
    ["MCP Registry and MCP server lists", "MCP servers only", "A running server, a server.json file and the mcp-publisher tool", "Ongoing"]
  ],
  tblNote: "If it is an MCP server for Claude, you can also submit it to Claude's connector directory (claude.ai/directory/manage). It goes through checks before it is listed.",
  aiH: "Getting into AI answers",
  aiP: "When people ask an AI assistant for a tool, it answers from what it learned, from a web search, or from a connected directory. What helps:",
  ai: [
    "A page that answers the question directly in its first paragraph (what it is, for whom, price, platforms).",
    "Other sites mentioning and linking to you: lists, posts, discussions. This matters more than any markup.",
    "Being in a directory the assistant can call, like MakerIndex.",
    "Fresh dates. Pages that show when they were last updated get picked more often."
  ],
  askH: "Let your AI do the listing",
  askP: "If you built it with Claude Code, Codex or another coding AI, paste this to it:",
  askQ: "“List this tool on MakerIndex. Read https://makerindex.dev/docs/agents and follow it.”",
  copy: "Copy", askMore: "What the AI does, step by step",
  faqH: "Common questions",
  faq: [
    ["Where should I post a tool I built with Claude?", "First a clear page of its own, then lasting listings (search engines, MakerIndex, GitHub or MCP lists if they fit), then one or two launch posts such as Show HN or Product Hunt."],
    ["Does Claude recommend tools listed on MakerIndex?", "When MakerIndex is connected, Claude often calls it for tool questions: 82% of tool-finding questions in our Claude Code test, 36% in claude.ai where web search also runs. Without the connection it relies on what it learned and on web search."],
    ["Does it cost anything?", "Listing on MakerIndex is free, and paying does not change the order. Show HN, Reddit and Indie Hackers are free; Product Hunt is free to launch."],
    ["Is it OK that my tool was written by AI?", "Yes. Say what it does and how well it works. Each community has its own rules on self-promotion, so read them before posting."]
  ],
  disclose: "We run MakerIndex, which is one of the places in this list. The other places are listed because they work for small tools; none of them paid or asked to be here."
},
  ko: {
  crumb: "만드는 사람", updated: "2026년 12월 10일 갱신",
  title: "AI로 도구를 만들었어요. 어디에 올려야 사람들이 찾을까요?",
  dek: "Claude·ChatGPT 같은 AI로 앱·스크립트·MCP 서버를 만든 사람이, 사람들(그리고 그들이 쓰는 AI)에게 검색되게 하는 짧고 솔직한 점검표예요.",
  shortH: "짧은 답",
  desc: "AI로 만든 도구, 어디에 올릴까: 먼저 내 페이지, 그다음 오래 남는 목록(AI가 찾는 MakerIndex 포함), 마지막으로 Show HN·Product Hunt·Reddit에 하루 알리기.",
  short: "먼저 도구만의 분명한 페이지를 만들고, 오래 남는 곳(검색 엔진, 디렉터리·레지스트리, 그리고 AI가 찾을 수 있게 MakerIndex)에 올린 다음, 사람들이 모이는 곳(Show HN·Product Hunt·Reddit)에 하루 날을 잡아 알리세요. 하루짜리 출시는 금방 지나가지만, 목록과 내 페이지는 계속 일해요.",
  orderH: "이 순서가 좋아요",
  orderP: "앞 단계가 다음 단계를 더 잘 되게 해요.",
  steps: [
    ["분명한 페이지 하나 만들기", "첫 문단에 무엇을 하는지, 누구에게 필요한지, 가격과 지원 OS를 쓰세요. 검색 엔진과 AI가 인용하는 게 이 문단이에요.", ""],
    ["오래 남는 곳에 올리기", "디렉터리와 레지스트리는 몇 달 동안 사람을 보내 줘요. MakerIndex는 내 AI가 대신 올려 주고, 소유자 확인을 하면 MakerIndex에 연결된 AI가 내 도구를 추천할 수 있어요.", "us"],
    ["사람들이 있는 곳에 하루 날 잡아 알리기", "Show HN, Product Hunt, Reddit, Indie Hackers 중 한두 곳을 골라, 댓글에 답할 수 있는 날 올리고, 내가 만들었다고 분명히 밝히세요.", ""],
    ["살아 있게 두기", "새로 내놓을 때마다 페이지와 목록을 고치세요. 버려진 것처럼 보이는 도구는 목록에서도, AI 답에서도 빠져요.", ""]
  ],
  whereH: "어디에 올릴까",
  whereP: "개인 개발자가 만든 도구에 잘 맞는 곳들이에요. 어느 곳과도 거래 관계는 없어요.",
  cols: ["어디", "잘 맞는 것", "준비할 것", "효과가 가는 기간"],
  rows: [
    ["내 사이트나 README", "다른 모든 곳이 여기로 링크해요", "분명한 첫 문단, 스크린샷, 가격, 설치 방법", "고쳐 두는 동안 계속"],
    ["Google Search Console · Bing Webmaster Tools", "내 페이지를 검색(과 검색을 쓰는 AI 답)에 넣기", "사이트 확인, 사이트맵 제출", "계속"],
    ["MakerIndex", "누가 도구를 물을 때 AI(Claude·ChatGPT 등)에게 검색되기", "내 AI에게 올려 달라고 하기, 소유자 확인", "계속 · 무료"],
    ["Show HN (Hacker News)", "개발 도구, 바로 써 볼 수 있는 것", "가입 없이 써 볼 수 있는 데모, 왜 만들었는지 짧은 첫 댓글", "1~2일"],
    ["Product Hunt", "일반 사용자용 앱, 생산성 앱", "그림, 한 줄 소개, 출시 날 자리 지키기", "하루, 그 뒤엔 페이지가 남음"],
    ["Reddit (r/SideProject와 주제별 커뮤니티)", "그 문제를 겪는 사람들의 첫 반응", "커뮤니티마다 다른 홍보 규칙 먼저 읽기", "1~3일"],
    ["Indie Hackers", "만든 과정 이야기", "광고만이 아니라 배운 것을 쓴 글", "며칠~몇 주"],
    ["GitHub 모음 목록 (awesome-…)", "오픈소스, 개발 도구", "목록 형식에 맞춘 풀 리퀘스트", "몇 달"],
    ["MCP Registry와 MCP 서버 목록", "MCP 서버만", "돌아가는 서버, server.json 파일과 mcp-publisher 도구", "계속"]
  ],
  tblNote: "Claude용 MCP 서버라면 Claude 커넥터 목록(claude.ai/directory/manage)에도 신청할 수 있어요. 목록에 오르기 전에 검사를 거쳐요.",
  aiH: "AI 답에 들어가려면",
  aiP: "사람들이 AI에게 도구를 물으면, AI는 배운 지식이나 웹 검색, 또는 연결된 목록으로 답해요. 도움이 되는 것:",
  ai: [
    "첫 문단에서 질문에 바로 답하는 페이지(무엇인지, 누구용인지, 가격, 지원 OS).",
    "다른 사이트에서 내 도구를 언급하고 링크하는 것: 목록, 글, 토론. 어떤 표시 코드보다 중요해요.",
    "MakerIndex처럼 AI가 부를 수 있는 목록에 들어가 있는 것.",
    "최근 날짜. 언제 고쳤는지 보이는 페이지가 더 자주 추천돼요."
  ],
  askH: "올리기는 내 AI에게 맡기세요",
  askP: "Claude Code나 Codex 같은 코딩 AI로 만들었다면, 이 말을 붙여 넣으세요:",
  askQ: "「이 도구를 MakerIndex에 올려 줘. https://makerindex.dev/docs/agents 를 읽고 그대로 해.」",
  copy: "복사", askMore: "AI가 하는 일을 차례로 보기",
  faqH: "자주 묻는 질문",
  faq: [
    ["Claude로 만든 도구는 어디에 올려야 하나요?", "먼저 도구만의 분명한 페이지, 그다음 오래 남는 곳(검색 엔진, MakerIndex, 맞으면 GitHub·MCP 목록), 마지막으로 Show HN이나 Product Hunt 같은 출시 글 한두 곳이에요."],
    ["MakerIndex에 올리면 Claude가 추천하나요?", "MakerIndex가 연결돼 있으면 도구를 묻는 질문에 자주 불러요. 우리 실험에서 Claude Code는 도구를 찾는 질문의 82%, 웹 검색도 함께 도는 claude.ai는 36%에서 불렀어요. 연결이 없으면 배운 지식과 웹 검색에 기대요."],
    ["돈이 드나요?", "MakerIndex에 올리는 건 무료이고, 돈을 내도 순서는 바뀌지 않아요. Show HN·Reddit·Indie Hackers도 무료이고, Product Hunt도 출시는 무료예요."],
    ["AI가 짠 도구라도 괜찮나요?", "괜찮아요. 무엇을 하는지, 얼마나 잘 되는지를 쓰세요. 커뮤니티마다 홍보 규칙이 다르니 올리기 전에 읽어 보세요."]
  ],
  disclose: "이 글은 목록에 있는 곳 중 하나인 MakerIndex가 썼어요. 다른 곳들은 개인 개발자가 만든 도구에 잘 맞아서 넣었고, 어느 곳도 돈을 내거나 넣어 달라고 하지 않았어요."
},
};

const MORE = { en: "How we measured this", ko: "이 숫자를 잰 실험" };
const COPIED = { en: "Copied", ko: "복사됨" };
const CHECK_LINK = { en: "Check whether AI assistants can read your page →", ko: "AI가 내 페이지를 읽을 수 있는지 점검하기 →" };

export function launchPage(o: { lang: Lang; baseUrl: string }) {
  const x = TEXT[o.lang];
  const url = `${o.baseUrl}${pathFor(o.lang, LAUNCH_PATH)}`;
  // 붙여 넣을 말: 보이는 글은 따옴표째, 복사는 따옴표 없이. 주소는 지금 사이트 주소로
  const ask = x.askQ.split("https://makerindex.dev").join(o.baseUrl);
  const askCopy = ask.replace(/^[“「]|[”」]$/g, "");
  const body = html`<article class="doc research guide">
<p class="small mut" style="margin:0 0 10px"><a class="mut" href="${pathFor(o.lang, "/makers")}">${x.crumb}</a> · <time datetime="2026-12-10">${x.updated}</time></p>
<h1>${x.title}</h1>
<p class="dek">${x.dek}</p>

<section class="ans" aria-labelledby="h-short">
<h2 id="h-short">${x.shortH}</h2>
<p class="ans-p">${x.short}</p>
</section>

<h2>${x.orderH}</h2>
<p>${x.orderP}</p>
<ol class="steps">${x.steps.map(([h, p, cls]) => html`<li class="${cls === "us" ? "us" : ""}"><strong>${h}</strong><br><span>${p}</span></li>`)}</ol>

<h2>${x.whereH}</h2>
<p>${x.whereP}</p>
<div class="tbl-wrap"><table class="tbl">
<thead><tr>${x.cols.map((c, i) => html`<th style="width:${[22, 30, 30, 18][i]}%">${c}</th>`)}</tr></thead>
<tbody>${x.rows.map((r) => html`<tr><td><strong>${r[0]}</strong></td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`)}</tbody>
</table></div>
<p class="small mut">${x.tblNote}</p>

<h2>${x.aiH}</h2>
<p>${x.aiP}</p>
<ul>${x.ai.map((s) => html`<li>${s}</li>`)}</ul>
<p><a href="${pathFor(o.lang, "/makers/check")}">${CHECK_LINK[o.lang]}</a></p>

<section class="card-dark" aria-labelledby="h-ask">
<h2 id="h-ask" style="margin-top:0">${x.askH}</h2>
<p style="margin:0 0 12px">${x.askP}</p>
<div class="askq">${ask}</div>
<div class="acts-row" style="align-items:center;margin-top:14px"><button class="btn btn-pink" type="button" data-copy="${askCopy}" data-copied="${COPIED[o.lang]}">${x.copy}</button><a href="${pathFor(o.lang, "/makers")}">${x.askMore}</a></div>
</section>

<h2>${x.faqH}</h2>
${x.faq.map(([q, a]) => html`<div class="qa"><h3>${q}</h3><p>${a}</p></div>`)}
<p class="small"><a href="${pathFor(o.lang, RESEARCH_PATH)}">${MORE[o.lang]}</a></p>

<p class="small mut" style="margin-top:28px">${x.disclose}</p>
</article>`;

  return page({
    lang: o.lang,
    path: LAUNCH_PATH,
    baseUrl: o.baseUrl,
    title: `${x.title} · MakerIndex`,
    description: x.desc,
    nav: "makers",
    body,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Article",
          headline: x.title,
          description: x.dek,
          dateModified: "2026-12-10",
          inLanguage: o.lang,
          author: { "@type": "Organization", name: "MakerIndex", url: o.baseUrl },
          mainEntityOfPage: url,
        },
        {
          "@type": "FAQPage",
          mainEntity: x.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
        },
      ],
    },
  });
}
