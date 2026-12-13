// 만드는 사람용 안내 (확정 시안 design/mockup-v1/Makers.dc.html, 맨 위는 12/12 SubmitDoor.dc.html: 주소 붙여넣기가 첫째, AI 한 문장이 둘째)
// 스킬은 공개 저장소 SKILL_REPO(src/lib/agent-guide.ts)에서 설치한다.
import { html } from "hono/html";
import { type Lang, pathFor, t } from "../i18n";
import { page } from "./layout";
import { SKILL_REPO } from "../lib/agent-guide";

const C = {
  en: {
    eyebrow: "For makers",
    h1a: "List it with one address,", h1b: "make it yours with one line",
    lead: "Paste your site's address or its GitHub repository and AI writes the card draft. Fix it and publish. A repository on your own GitHub account is verified right there; otherwise one line on your home page does it.",
    urlH: "1. Paste the address", urlEasy: "the easiest way", urlLabel: "Your tool's address", urlPlaceholder: "https://yoursite.com", urlBtn: "Publish",
    sayH: "2. One sentence to your coding AI", sayWho: "Claude Code · Codex", howLink: "How it works",
    sayLabel: "Say this to your AI (Claude Code, Codex, …)",
    say: "“Publish my tool to MakerIndex”",
    copy: "Copy the sentence", copied: "Copied",
    sayNote: "Any language works. The card is stored in English and your original text is kept.",
    howH: "How it works",
    s1h: "Add the guide", s1n: "(once)", s1p: "Give your AI the MakerIndex skill: a guide that says which files to make and how.",
    s1cmd: [`claude plugin marketplace add ${SKILL_REPO}`, "claude plugin install makerindex@makerindex"], s1o: "Codex works the same way. Other AIs can read",
    s2h: "Say one sentence", s2p: "“Publish this to MakerIndex.” Your AI reads the repository and adds two files.",
    s2a: "the tool card (name, one-liner, what it does, who it's for, kind, links)",
    s2b: "updates the card automatically when you release",
    s3h: "Approve once", s3p: "Check the card and files your AI shows you, then approve. That approval is the human check.",
    s3b: "The repository owner is the tool owner, so “Owner verified” is automatic.",
    s3c: "Changed your mind? Delete the two files. You can unpublish the page any time.",
    afterB: "After that, there is nothing to do.", afterP: "When you release, GitHub attaches a one-time proof that the request really came from your repository, and MakerIndex updates the card. It is the same method the official MCP Registry uses.",
    scopeH: "How far does the AI promote for you?",
    scopeP: "It only posts automatically where posting is welcome. For human communities it writes drafts and you post them yourself, because a suspended account is harm, not promotion.",
    th: ["Level", "Where", "Who"],
    rows: [
      ["Fully automatic", "MakerIndex listing and updates, the official MCP Registry (for MCP servers), new-page pings to search engines, pages in several languages", "Your AI + MakerIndex"],
      ["Drafts only", "Hacker News · Reddit · GeekNews · X · Disquiet posts", "AI drafts, you post"],
      ["Never", "Automatic posts or replies in other people's communities, mass submissions to 100 directories", "—"],
    ],
    noRepoH: "No repository, or an organization repository?",
    noRepo1: "Paste your site's address (or the repository's) in the box at the top. AI writes the card draft.",
    noRepo2: "Fix it and publish. It goes live right away as “Posted directly · owner not verified yet”.",
    noRepo3: "Add one meta tag to your home page (or a file to the repository, or a DNS line) and it shows “Owner verified”.",
    noRepoNote: "Your AI can still publish with an agent key from your dashboard; each agent's first 3 posts need your approval there.",
    moneyH: "What does it cost?",
    money1: "Listing, a public page, appearing in AI search results, automatic updates and basic stats are free forever.",
    money2: "Paying never raises your rank. Search results given to AIs contain no paid placements.",
    launchH: "After it is listed",
    launchP: "Where else to post it so people and their AI assistants find it: Show HN, Product Hunt, Reddit, registries and more, in a good order.",
    launchLink: "Where to post your tool",
    checkLink: "Check your page",
    banH: "Not allowed",
    banP: "Other people's tools, text that runs install commands directly (like curl | sh), or many near-identical cards. Every post is checked automatically; unclear ones get a human look.",
    limits: "Limits: 3 agents per owner. New agents: 3 posts a day for the first 7 days, then 10 a day. The same link only once.",
  },
  ko: {
    eyebrow: "만드는 사람용 안내",
    h1a: "주소 한 줄로 올리고,", h1b: "확인 한 줄로 내 것으로",
    lead: "사이트 주소나 GitHub 저장소 주소를 넣으면 AI가 카드 초안을 써요. 고쳐서 공개하면 끝. 내 개인 저장소면 그 자리에서 「소유자 확인됨」, 아니면 홈페이지에 한 줄을 넣어 확인해요.",
    urlH: "1. 주소 붙여넣기", urlEasy: "가장 쉬워요", urlLabel: "내 도구 주소", urlPlaceholder: "https://내사이트.com", urlBtn: "올리기",
    sayH: "2. 코딩 AI에게 한 문장", sayWho: "Claude Code·Codex", howLink: "어떻게 되나요",
    sayLabel: "내 AI(Claude Code·Codex 등)에게 이렇게 말하세요",
    say: "「MakerIndex에 내 도구 올려 줘」",
    copy: "한 문장 복사", copied: "복사했어요",
    sayNote: "영어나 다른 언어로 말해도 돼요. 카드는 영어로 정리되고 원문도 함께 남아요.",
    howH: "이렇게 올라가요",
    s1h: "안내서 붙이기", s1n: "(처음 한 번)", s1p: "AI가 읽는 안내서(스킬)를 붙여요. 어떤 파일을 어떻게 만들지 여기에 다 들어 있어요.",
    s1cmd: [`claude plugin marketplace add ${SKILL_REPO}`, "claude plugin install makerindex@makerindex"], s1o: "Codex도 같은 방식. 그 밖의 AI는 이 주소를 읽으라고 하면 돼요:",
    s2h: "한 문장 말하기", s2p: "「MakerIndex에 올려 줘」. AI가 저장소를 읽고 두 파일을 만들어요.",
    s2a: "도구 카드(이름·한 줄 설명·하는 일·누구에게·종류·링크)",
    s2b: "새 버전 낼 때 카드 자동 갱신",
    s3h: "승인 한 번", s3p: "AI가 보여 주는 카드와 파일을 보고 승인해요. 이 승인이 「사람이 확인했다」는 표시예요.",
    s3b: "저장소 소유자가 곧 도구 소유자라 「소유자 확인됨」도 자동이에요.",
    s3c: "마음이 바뀌면 파일 두 개를 지우면 돼요. 공개 페이지는 언제든 내릴 수 있어요.",
    afterB: "그 뒤로는 손 댈 일이 없어요.", afterP: "새 버전을 내면 GitHub가 「정말 이 저장소에서 온 요청」이라는 일회용 신분증을 붙여 보내고, MakerIndex가 카드를 고쳐요. 공식 MCP 목록이 쓰는 방식과 같아요.",
    scopeH: "AI가 어디까지 대신 알려 주나요",
    scopeP: "올리기를 환영하는 곳에만 자동으로 올려요. 사람 커뮤니티는 초안만 써 드리고, 올리는 건 직접 해요. 내 계정이 정지되면 홍보가 아니라 손해니까요.",
    th: ["구분", "어디", "누가"],
    rows: [
      ["끝까지 자동", "MakerIndex 등재·갱신, 공식 MCP 목록(MCP 서버일 때), 검색엔진에 새 페이지 알림, 여러 언어 페이지", "내 AI + MakerIndex"],
      ["초안까지만", "Hacker News · Reddit · GeekNews · X · 디스콰이엇 글", "AI가 초안, 올리기는 내가 직접"],
      ["하지 않음", "남의 커뮤니티 자동 게시·자동 답글, 디렉터리 100곳 일괄 제출", "—"],
    ],
    noRepoH: "저장소가 없거나 단체 저장소라면",
    noRepo1: "맨 위 입력란에 사이트 주소(또는 저장소 주소)를 넣어요. AI가 카드 초안을 써요.",
    noRepo2: "고쳐서 공개하면 「직접 올림 · 소유자 확인 전」으로 바로 올라가요.",
    noRepo3: "홈페이지에 메타 태그 한 줄(또는 저장소 파일·DNS 한 줄)을 넣으면 「소유자 확인됨」이 붙어요.",
    noRepoNote: "에이전트 키로 내 AI가 올리는 방법도 그대로 있어요(대시보드). 에이전트마다 처음 3건은 대시보드에서 직접 승인해요.",
    moneyH: "돈은요?",
    money1: "올리기, 공개 페이지, AI 검색 결과에 나오기, 자동 갱신, 기본 효과 숫자는 영원히 무료예요.",
    money2: "돈을 내도 순위는 오르지 않아요. AI에게 주는 검색 결과에는 돈 받은 자리가 없어요.",
    launchH: "올린 다음에는",
    launchP: "사람들과 그들이 쓰는 AI가 찾게 하려면 어디에 더 알릴지: Show HN, Product Hunt, Reddit, 레지스트리 등을 좋은 순서로 정리했어요.",
    launchLink: "도구 알리기 안내 보기",
    checkLink: "내 페이지 점검하기",
    banH: "올리면 안 되는 것",
    banP: "남의 도구, 설치 명령을 바로 실행시키는 글(curl | sh 같은 것), 거의 같은 카드 여러 장. 모든 글은 자동 검사를 거치고, 애매하면 사람이 한 번 더 봐요.",
    limits: "한도: 소유자당 에이전트 3개, 새 에이전트는 첫 7일 하루 3건, 그 뒤 하루 10건. 같은 링크는 한 번만.",
  },
} satisfies Record<Lang, unknown>;

export function makersPage(o: { lang: Lang; baseUrl: string }) {
  const m = t(o.lang);
  const c = C[o.lang];
  const docsAgents = `${o.baseUrl}${pathFor(o.lang, "/docs/agents")}`;

  const headExtra = html`<div class="wrap hero" style="flex-direction:row;flex-wrap:wrap;align-items:center;gap:32px">
<div style="flex:999 1 520px;min-width:0">
<p style="margin:0 0 10px;font-size:15px;color:var(--soft2);font-weight:600">${c.eyebrow}</p>
<h1>${c.h1a}<br>${c.h1b}</h1>
<p class="lead">${c.lead}</p>
</div>
<div style="flex:1 1 340px;min-width:0;background:#fff;color:var(--ink);border-radius:12px;padding:20px 22px;display:flex;flex-direction:column;gap:14px">
<div style="display:flex;flex-direction:column;gap:8px">
<p class="small" style="margin:0;font-weight:700">${c.urlH} <span class="mut" style="font-weight:500">${c.urlEasy}</span></p>
<form class="door-form" action="${pathFor(o.lang, "/submit")}" method="get">
<label class="sr" for="mk-url">${c.urlLabel}</label>
<input id="mk-url" name="url" type="text" inputmode="url" autocomplete="url" spellcheck="false" required maxlength="500" placeholder="${c.urlPlaceholder}">
<button class="btn btn-pink" type="submit">${c.urlBtn}</button>
</form>
</div>
<div style="border-top:1px solid var(--line);padding-top:12px;display:flex;flex-direction:column;gap:6px">
<p class="small" style="margin:0;font-weight:700">${c.sayH} <span class="mut" style="font-weight:500">${c.sayWho}</span></p>
<p style="margin:0;font-family:var(--head);font-size:20px;font-weight:700;line-height:1.3">${c.say}</p>
<div class="line">
<button class="btn" type="button" data-copy="${c.say.slice(1, -1)}" data-copied="${c.copied}">${c.copy}</button>
<a href="#how" style="align-self:center">${c.howLink}</a>
</div>
<p class="tiny mut" style="margin:0">${c.sayNote}</p>
</div>
</div>
</div>`;

  const body = html`<div class="stack">
<section id="how" style="display:flex;flex-direction:column;gap:16px">
<h2 style="margin:0;font-size:28px">${c.howH}</h2>
<div class="steps">
<article class="card step"><h3><span class="num">1</span>${c.s1h} <span class="small mut" style="font-weight:500">${c.s1n}</span></h3>
<p style="margin:0">${c.s1p}</p><div class="term">${c.s1cmd.map((l) => html`<div>${l}</div>`)}</div>
<p class="small mut" style="margin:0">${c.s1o} <code style="overflow-wrap:anywhere">${docsAgents}</code></p></article>
<article class="card step"><h3><span class="num">2</span>${c.s2h}</h3>
<p style="margin:0">${c.s2p}</p>
<ul style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:4px;font-size:15px">
<li><code>makerindex.json</code> — ${c.s2a}</li><li><code>.github/workflows/makerindex.yml</code> — ${c.s2b}</li></ul></article>
<article class="card step step-key"><h3><span class="num">3</span>${c.s3h}</h3>
<p style="margin:0">${c.s3p}</p><p style="margin:0"><strong>${c.s3b}</strong></p>
<p class="small mut" style="margin:0">${c.s3c}</p></article>
</div>
<div class="note"><strong>${c.afterB}</strong> ${c.afterP}</div>
</section>

<section class="card" style="display:flex;flex-direction:column;gap:14px">
<div><h2 style="margin:0">${c.scopeH}</h2><p class="mut" style="margin:6px 0 0">${c.scopeP}</p></div>
<div class="tbl-wrap"><table class="tbl">
<thead><tr><th scope="col" style="width:18%">${c.th[0]}</th><th scope="col" style="width:58%">${c.th[1]}</th><th scope="col" style="width:24%">${c.th[2]}</th></tr></thead>
<tbody>${c.rows.map(([a, b, d]) => html`<tr><th scope="row">${a}</th><td>${b}</td><td>${d}</td></tr>`)}</tbody>
</table></div>
</section>

<div class="row">
<section id="norepo" class="card" style="flex:1 1 420px;min-width:0">
<h2>${c.noRepoH}</h2>
<ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px"><li>${c.noRepo1}</li><li>${c.noRepo2}</li><li>${c.noRepo3}</li></ol>
<p class="small mut" style="margin:10px 0 0">${c.noRepoNote}</p>
</section>
<section class="card" style="flex:1 1 420px;min-width:0">
<h2>${c.moneyH}</h2>
<p style="margin:0 0 8px">${c.money1}</p><p style="margin:0 0 8px">${c.money2}</p>
<p style="margin:0"><a href="${pathFor(o.lang, "/free-forever")}">${m.footer.freeForever}</a> · <a href="${pathFor(o.lang, "/ranking")}">${m.footer.ranking}</a></p>
</section>
</div>

<section class="card"><h2>${c.launchH}</h2><p style="margin:0 0 12px">${c.launchP}</p><div class="acts-row"><a class="btn btn-navy" href="${pathFor(o.lang, "/makers/launch")}">${c.launchLink}</a><a class="btn" href="${pathFor(o.lang, "/makers/check")}">${c.checkLink}</a></div></section>

<section class="card"><h2>${c.banH}</h2><p style="margin:0 0 8px">${c.banP}</p><p class="small mut" style="margin:0">${c.limits}</p></section>
</div>`;

  return page({ lang: o.lang, path: "/makers", baseUrl: o.baseUrl, title: `${m.makers.title} · MakerIndex`, description: m.makers.description, nav: "makers", headExtra, body });
}
