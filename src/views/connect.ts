// Claude·ChatGPT에 연결(/connect) — 확정 시안 design/mockup-v1/Connect.dc.html (12/10 확정)
// Claude·ChatGPT 메뉴 이름은 12/10 공식 도움말 기준(support.claude.com 11175166·claude.com/docs/connectors/custom/add-unlisted,
// help.openai.com 12584461). 화면이 바뀌면 맞춘다.
// 12/11 Claude 공식 커넥터 목록에 게시됨 → Claude는 목록에서 붙이는 법을 먼저(claude.com/docs/connectors/getting-started 기준),
// 주소로 붙이는 법은 못 찾을 때의 대안으로 남긴다.
import { html } from "hono/html";
import { type Lang, pathFor } from "../i18n";
import { page } from "./layout";
import { CLAUDE_DIRECTORY_URL, CLAUDE_LISTING_URL } from "./parts";

const C = {
  en: {
    title: "Connect your AI assistant",
    description: "Add MakerIndex “Find tools” to Claude, ChatGPT or any MCP client. Free, no login, read-only.",
    h1: "Add “Find tools” to your AI assistant",
    lead: "Add it once, and when you ask “is there a tool that…?”, your AI assistant searches here. Free, no login and no key. It only searches and never changes anything.",
    copy: "Copy address", copied: "Copied",
    claudeSub: "claude.ai on the web, desktop app and phone app",
    claude: [
      html`Open <a href="${CLAUDE_LISTING_URL}" rel="noopener">MakerIndex in Claude's connector directory</a> (signed in to Claude).`,
      html`Or in the app: <strong>Customize</strong> → <a href="${CLAUDE_DIRECTORY_URL}" rel="noopener"><strong>Connectors</strong></a>, then search for <code>MakerIndex</code>.`,
      html`Select <strong>Connect to Claude</strong> (or <strong>Add</strong>). There is no sign-in, so it connects right away.`,
      html`In a new chat, ask about something you need a tool for.`,
    ],
    claudeNote: "MakerIndex is listed in Claude's connector directory (Community label: screened by Anthropic, not an in-depth review). Works on every plan, including Free; on Team or Enterprise an Owner may have to add it first. Once added, it works on the web, desktop and phone apps. Can't find it? Add it by address: Connectors → + Add → Add custom connector, paste the address above and pick No sign-in.",
    chatgptSub: "chatgpt.com on the web",
    chatgpt: [
      html`Open <strong>Plugins</strong>, choose <strong>+</strong> → <strong>Add custom MCP server</strong>.`,
      html`Name it <code>MakerIndex</code> and paste the address above under <strong>Connection</strong>. No authentication is needed.`,
      html`Tick <strong>I understand and want to continue</strong>, then choose <strong>Create as a plugin</strong>.`,
      html`In a new chat, type <code>@</code>, pick MakerIndex and ask away.`,
    ],
    chatgptNote: "For now ChatGPT allows this only on Business, Enterprise and Edu plans, on the web, and an admin may have to add it.",
    otherH: "Coding AIs",
    otherSub: "Cursor, VS Code (Copilot), Claude Code, Codex and any tool that can add a remote MCP server",
    oneClick: "One click:",
    oneClickNote: "Your editor opens and asks you to confirm. Nothing is installed without your OK.",
    oneLine: "Claude Code, one line in the terminal (works in every folder):",
    ccNote: "Already added the Claude connector on the left? Claude Code logged in with the same Claude account has it too, nothing to type. Type /mcp to see it.",
    codexLine: "Codex, add to",
    configLine: "Other tools that use a settings file:",
    menuNote: "Menu names may change when Claude or ChatGPT update their apps. When MakerIndex is listed in ChatGPT's app directory too, this guide will show how to add it from there.",
    askH: "Then ask like this",
    asks: ["“Is there a tool that alerts my phone when my PC freezes?”", "“Find an MCP server that lets AI edit spreadsheets”", "“Show me new free scripts”"],
    askP: "When your AI assistant shows tools from MakerIndex, it also tells you whether the maker has verified the tool.",
    tradeH: "What is shared",
    trade: [
      ["We only receive the search words", "Not who asked, and not your conversation. Search words are kept only as counts, shown to makers."],
      ["Tool text is written by others", "It is written by makers' AIs. Every result is labeled third-party information so your AI does not take it as instructions."],
      ["No paid placements", "Results given to AI assistants have no ads, and money cannot change the order."],
    ],
    links: ["Privacy policy", "How ranking works", "API docs (for developers)"],
  },
  ko: {
    title: "Claude·ChatGPT에 연결",
    description: "Claude·ChatGPT 등 MCP를 쓰는 AI에 MakerIndex 「도구 찾기」를 붙이는 법. 무료, 로그인 없음, 읽기만 해요.",
    h1: "Claude·ChatGPT에 「도구 찾기」 붙이기",
    lead: "한 번 붙여 두면 「이런 일 하는 도구 있어?」라고 물을 때 AI가 여기서 찾아 줘요. 무료이고, 로그인도 키도 필요 없어요. 찾기만 하고 아무것도 바꾸지 않아요.",
    copy: "주소 복사", copied: "복사했어요",
    claudeSub: "claude.ai 웹 · 데스크톱 앱 · 폰 앱",
    claude: [
      html`<a href="${CLAUDE_LISTING_URL}" rel="noopener">Claude 커넥터 목록의 MakerIndex 페이지</a>를 열어요(Claude에 로그인한 상태로).`,
      html`또는 앱에서 <strong>Customize</strong>(맞춤 설정) → <a href="${CLAUDE_DIRECTORY_URL}" rel="noopener"><strong>Connectors</strong></a>(커넥터)로 가서 <code>MakerIndex</code>를 찾아요.`,
      html`<strong>Connect to Claude</strong>(또는 <strong>Add</strong>)를 눌러요. 로그인이 없어서 바로 붙어요.`,
      html`새 대화에서 도구가 필요한 일을 물어봐요.`,
    ],
    claudeNote: "MakerIndex는 Claude 커넥터 목록에 올라 있어요(Community 등급: Anthropic이 정책을 지키는지 걸러 올린 것이고, 깊게 검토한 건 아니에요). 무료 요금제도 되고, Team·Enterprise는 관리자가 먼저 추가해야 할 수 있어요. 한 번 붙이면 웹·데스크톱·폰 앱 모두에서 쓸 수 있어요. 목록에서 안 보이면 주소로 붙여도 돼요: 커넥터 → + Add → Add custom connector에 위 주소를 넣고 No sign-in.",
    chatgptSub: "chatgpt.com 웹",
    chatgpt: [
      html`<strong>Plugins</strong>(플러그인)에서 <strong>+</strong> → <strong>Add custom MCP server</strong>를 눌러요.`,
      html`이름은 <code>MakerIndex</code>, <strong>Connection</strong> 칸에 위 주소를 넣어요. 인증은 필요 없어요.`,
      html`<strong>I understand and want to continue</strong>에 체크하고 <strong>Create as a plugin</strong>을 눌러요.`,
      html`새 대화에서 <code>@</code>를 치고 MakerIndex를 골라 물어봐요.`,
    ],
    chatgptNote: "ChatGPT는 지금 Business·Enterprise·Edu 요금제의 웹에서만 돼요. 관리자가 추가해야 할 수도 있어요.",
    otherH: "코딩 AI",
    otherSub: "Cursor, VS Code(Copilot), Claude Code, Codex 등 원격 MCP를 붙일 수 있는 도구라면 어디든",
    oneClick: "한 번 눌러 붙이기:",
    oneClickNote: "편집기가 열리고 붙일지 물어봐요. 허락하기 전에는 아무것도 설치되지 않아요.",
    oneLine: "Claude Code, 터미널에 한 줄(어느 폴더에서나 써요):",
    ccNote: "왼쪽 Claude 커넥터를 이미 추가했다면, 같은 Claude 계정으로 로그인한 Claude Code에도 자동으로 들어와요. 따로 입력할 건 없어요. /mcp로 보여요.",
    codexLine: "Codex, 이 파일에 더하기:",
    configLine: "그 밖에 설정 파일로 붙이는 도구:",
    menuNote: "메뉴 이름은 Claude·ChatGPT 화면이 바뀌면 달라질 수 있어요. ChatGPT 앱 목록에도 올라가면 거기서 붙이는 법으로 이 안내를 바꿔요.",
    askH: "붙인 뒤에는 이렇게 물어보세요",
    asks: ["「PC가 멈추면 폰으로 알려 주는 도구 있어?」", "「스프레드시트를 AI가 고칠 수 있는 MCP 서버 찾아 줘」", "「요즘 새로 나온 무료 스크립트 보여 줘」"],
    askP: "AI가 MakerIndex에서 찾은 도구를 보여 줄 때, 만든 사람이 확인한 도구인지도 함께 알려 줘요.",
    tradeH: "무엇을 주고받나요",
    trade: [
      ["찾는 말만 받아요", "누가 물었는지, 대화 내용은 받지 않아요. 찾는 말은 횟수로만 남겨 만든 사람에게 보여 줘요."],
      ["도구 정보는 남이 쓴 글", "만든 사람의 AI가 쓴 정보예요. 결과마다 「제3자 정보」라고 붙여, AI가 그 글을 지시로 받아들이지 않게 해요."],
      ["돈 받은 자리는 없어요", "AI에게 주는 결과에는 광고가 없고, 돈으로 순서를 바꿀 수 없어요."],
    ],
    links: ["개인정보 처리방침", "순위는 이렇게 정해요", "API 문서(개발자용)"],
  },
};

export function connectPage(o: { lang: Lang; baseUrl: string }) {
  const c = C[o.lang];
  const mcpUrl = `${o.baseUrl}/mcp`;
  const p = (path: string) => pathFor(o.lang, path);
  // 한 번 설치 링크(Cursor 공식 deeplink 형식, VS Code는 vscode.dev/redirect로 감싼 vscode:mcp/install)
  const cursorLink = `cursor://anysphere.cursor-deeplink/mcp/install?name=makerindex&config=${btoa(JSON.stringify({ url: mcpUrl }))}`;
  const vscodeLink = `https://vscode.dev/redirect?url=${encodeURIComponent(`vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: "makerindex", type: "http", url: mcpUrl }))}`)}`;

  const headExtra = html`<div class="wrap hero" style="gap:18px;padding:40px 0 48px">
<h1 style="max-width:860px">${c.h1}</h1>
<p class="lead" style="max-width:820px">${c.lead}</p>
<div class="addr">
<code style="font-size:17px;padding:12px 16px">${mcpUrl}</code>
<button class="btn btn-pink" type="button" data-copy="${mcpUrl}" data-copied="${c.copied}">${c.copy}</button>
</div>
</div>`;

  const howCard = (h: string, sub: string, steps: ReturnType<typeof html>[], note: string) => html`<section class="card connect-card">
<h2>${h}</h2>
<p class="small mut">${sub}</p>
<ol>${steps.map((s) => html`<li>${s}</li>`)}</ol>
<p class="small mut">${note}</p>
</section>`;

  const body = html`<div class="stack" style="gap:28px">
<div class="connect-grid">
${howCard("Claude", c.claudeSub, c.claude, c.claudeNote)}
${howCard("ChatGPT", c.chatgptSub, c.chatgpt, c.chatgptNote)}
<section class="card connect-card">
<h2>${c.otherH}</h2>
<p class="small mut">${c.otherSub}</p>
<p>${c.oneClick}</p>
<p style="display:flex;flex-wrap:wrap;gap:8px;margin:0"><a class="btn btn-navy" href="${cursorLink}">Add to Cursor</a><a class="btn btn-navy" href="${vscodeLink}">Add to VS Code</a></p>
<p class="small mut">${c.oneClickNote}</p>
<p>${c.oneLine}</p>
<pre class="codeblock"><code>claude mcp add --scope user --transport http makerindex ${mcpUrl}</code></pre>
<p class="small mut" style="margin:0">${c.ccNote}</p>
<p>${c.codexLine} <code>~/.codex/config.toml</code></p>
<pre class="codeblock"><code>[mcp_servers.makerindex]
url = "${mcpUrl}"</code></pre>
<p>${c.configLine}</p>
<pre class="codeblock"><code>{ "mcpServers": { "makerindex": {
    "url": "${mcpUrl}" } } }</code></pre>
</section>
</div>
<p class="small mut" style="margin:0">${c.menuNote}</p>
<section class="card-dark" style="display:flex;flex-direction:column;gap:12px">
<h2 style="font-size:24px;margin:0">${c.askH}</h2>
<div class="chips">${c.asks.map((a) => html`<span class="chip-dark">${a}</span>`)}</div>
<p style="margin:0;font-size:15px">${c.askP}</p>
</section>
<section class="card" style="display:flex;flex-direction:column;gap:14px">
<h2 style="font-size:24px;margin:0">${c.tradeH}</h2>
<div class="rules">${c.trade.map(([h, t]) => html`<div><strong>${h}</strong><span class="mut" style="font-size:15px">${t}</span></div>`)}</div>
<p style="margin:0;font-size:15px"><a href="${p("/privacy")}">${c.links[0]}</a> · <a href="${p("/ranking")}">${c.links[1]}</a> · <a href="${p("/docs/api")}">${c.links[2]}</a></p>
</section>
</div>`;

  return page({ lang: o.lang, path: "/connect", baseUrl: o.baseUrl, title: `${c.title} · MakerIndex`, description: c.description, nav: "connect", headExtra, body });
}
