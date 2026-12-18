// 새 디자인 2단계: 내 AI에 연결(/connect), 내 도구 올리기(/submit 첫 화면), 만드는 사람 안내(/makers), 도구 알리기(/makers/launch)
// 시안 design/mockup-v2/pages-tools.mjs. 올리기의 나머지 단계(초안 고치기·막히는 경우·공개됨)는 views/submit.ts가 새 겉모양(site.css)으로 그린다.
import type { Lang } from "../../i18n";
import { pathFor } from "../../i18n";
import { SKILL_REPO } from "../../lib/agent-guide";
import { prices } from "../../lib/plans";
import { LAUNCH_PATH, LAUNCH_TEXT } from "../launch";
import { MAKERS_TEXT } from "../makers";
import { CLAUDE_LISTING_URL } from "../parts";
import { RESEARCH_PATH } from "../research";
import { esc, ico, pick, urlFor, v2page } from "./layout";
import { pointName } from "./name-point";
import { codeBox, copyBtn, crumbs, goGrid, note, overview, section, sym, tag } from "./parts";
import { SAMPLE_NAME } from "./sample-main";

type Page = { lang: Lang; baseUrl: string; loggedIn?: boolean };
const setup = (o: Page) => ({ l: pick(o.lang), u: urlFor(o.lang) });
const steps = (items: string[]) => `<ol class="todo steps-gap">${items.map((x) => `<li><span>${x}</span></li>`).join("")}</ol>`;
const out = (href: string, label: string, c = "") => `<a class="btn${c ? ` ${c}` : ""}" href="${href}" rel="noopener">${label}${ico("external")}</a>`;
const go = (href: string, label: string, c = "") => `<a class="btn${c ? ` ${c}` : ""}" href="${href}">${label}${ico("right")}</a>`;

// ─── 내 AI에 연결 ───────────────────────────────────────────

export function connectPageV2(o: Page) {
  const { l, u } = setup(o);
  const mcpUrl = `${o.baseUrl}/mcp`;
  const done = l("연결 주소를 복사했어요.", "Address copied.");
  // 한 번 설치 링크(Cursor 공식 deeplink 형식, VS Code는 vscode.dev/redirect로 감싼 vscode:mcp/install)
  const cursorLink = `cursor://anysphere.cursor-deeplink/mcp/install?name=makerindex&amp;config=${btoa(JSON.stringify({ url: mcpUrl }))}`;
  const vscodeLink = `https://vscode.dev/redirect?url=${encodeURIComponent(`vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: "makerindex", type: "http", url: mcpUrl }))}`)}`;

  const chat = `<figure class="panel chat" aria-labelledby="chat-t"><figcaption id="chat-t">${l("연결하면 이렇게 답해요", "What it looks like")} <span class="example">${l("예시", "Example")}</span></figcaption><p class="bub me">${l("회의를 듣고 글로 적어 주는 무료 앱 있어?", "Is there a free tool that writes up meetings?")}</p><div class="bub ai"><span class="used">${ico("search")}${l("MakerIndex에서 찾아봤어요", "Searched MakerIndex")}</span><br>${l("조건에 맞는 앱을 하나 찾았어요.", "I found one that fits.")}<div class="found"><span><b>${l("예시 앱", "Example tool 1")}</b><small>${l("회의를 듣고 글로 정리해요 · 무료", "Writes up meetings · Free")}</small></span>${tag(l("소유자 확인됨", "Owner verified"), "good")}</div></div></figure>`;

  const claude = `<div class="panel pad tab"><h3 class="panel-title">${l("Claude 웹 · 데스크톱 · 폰 앱", "Claude on the web, desktop and phone")}</h3>${steps([
    l(`<a class="inline-link" href="${CLAUDE_LISTING_URL}" rel="noopener">Claude 커넥터 목록의 MakerIndex 페이지</a>를 열어요. 앱에서는 <strong>Customize</strong>(맞춤 설정) → <strong>Connectors</strong>(커넥터)에서 MakerIndex를 찾아요.`, `Open <a class="inline-link" href="${CLAUDE_LISTING_URL}" rel="noopener">MakerIndex in Claude's connector directory</a>. In the app: <strong>Customize</strong> → <strong>Connectors</strong>, then search for MakerIndex.`),
    l("<strong>Connect to Claude</strong>(또는 <strong>Add</strong>)를 눌러요. MakerIndex는 로그인이 필요 없어서 바로 연결돼요.", "Select <strong>Connect to Claude</strong> (or <strong>Add</strong>). MakerIndex needs no sign-in, so it connects right away."),
    l("새 대화에서 하고 싶은 일을 말해요.", "In a new chat, ask about something you need a tool for."),
  ])}<div class="acts">${out(CLAUDE_LISTING_URL, l("Claude 목록 열기", "Open the Claude listing"), "primary")}${copyBtn(l("연결 주소 복사", "Copy address"), mcpUrl, "", done)}</div><p class="mini">${l("무료 요금제도 돼요. Team·Enterprise는 관리자가 먼저 추가해야 할 수 있어요. 목록에서 안 보이면 커넥터 → + Add → Add custom connector에 연결 주소를 넣고 No sign-in을 고르면 돼요.", "Works on every plan, including Free; on Team or Enterprise an Owner may have to add it first. Can't find it? Connectors → + Add → Add custom connector, paste the address and pick No sign-in.")}</p><p class="mini">${l("MakerIndex는 Claude 커넥터 목록에서 Community 등급이에요. Anthropic이 정책 위반이 없는지 확인한 뒤 올린 것이고, 자세히 검토했다는 뜻은 아니에요.", "It carries the Community label in Claude's directory: screened by Anthropic, not an in-depth review.")}</p></div>`;
  const chatgpt = `<div class="panel pad tab"><h3 class="panel-title">${l("ChatGPT 웹", "ChatGPT on the web")}</h3>${steps([
    l("<strong>Plugins</strong>(플러그인)에서 <strong>+</strong> → <strong>Add custom MCP server</strong>를 눌러요.", "Open <strong>Plugins</strong>, choose <strong>+</strong> → <strong>Add custom MCP server</strong>."),
    l("이름은 MakerIndex, <strong>Connection</strong> 칸에 연결 주소를 넣어요. 인증은 필요 없어요.", "Name it MakerIndex and paste the address under <strong>Connection</strong>. No authentication is needed."),
    l("<strong>I understand and want to continue</strong>에 체크하고 <strong>Create as a plugin</strong>을 눌러요.", "Tick <strong>I understand and want to continue</strong>, then choose <strong>Create as a plugin</strong>."),
    l("새 대화에서 <strong>@</strong>를 치고 MakerIndex를 골라 물어봐요.", "In a new chat, type <strong>@</strong>, pick MakerIndex and ask away."),
  ])}<div class="acts">${copyBtn(l("연결 주소 복사", "Copy address"), mcpUrl, "primary", done)}</div><p class="mini">${l("지금은 Business, Enterprise, Edu 요금제의 웹에서만 돼요. 관리자가 추가해야 할 수도 있어요.", "For now this works only on Business, Enterprise and Edu plans, on the web, and an admin may have to add it.")}</p></div>`;
  const coding = `<div class="panel pad tab"><h3 class="panel-title">Cursor · VS Code · Claude Code · Codex</h3><p class="panel-desc">${l("Cursor와 VS Code는 버튼을 누르면 편집기가 열려요. 허락하기 전에는 아무것도 설치되지 않아요.", "For Cursor and VS Code, a button opens your editor. Nothing is installed without your OK.")}</p><div class="acts top-gap"><a class="btn primary" href="${cursorLink}">${l("Cursor에 추가", "Add to Cursor")}${ico("external")}</a><a class="btn primary" href="${vscodeLink}" rel="noopener">${l("VS Code에 추가", "Add to VS Code")}${ico("external")}</a></div>
${codeBox(l, l("Claude Code: 터미널에 한 줄", "Claude Code: one line in the terminal"), `claude mcp add --scope user --transport http makerindex ${mcpUrl}`)}<p class="mini">${l("Claude에 MakerIndex 커넥터를 이미 추가했다면, 같은 계정으로 로그인한 Claude Code에도 자동으로 들어와요. /mcp로 볼 수 있어요.", "Already added the MakerIndex connector in Claude? It also shows up in Claude Code if you log in with the same account. Type /mcp to see it.")}</p>
${codeBox(l, l("Codex: ~/.codex/config.toml에 추가", "Codex: add to ~/.codex/config.toml"), `[mcp_servers.makerindex]\nurl = "${mcpUrl}"`)}
${codeBox(l, l("그 밖에 설정 파일로 연결하는 앱", "Other tools that use a settings file"), `{ "mcpServers": { "makerindex": {\n    "url": "${mcpUrl}" } } }`)}</div>`;

  const asks = l(
    ["스프레드시트를 AI가 고칠 수 있는 MCP 서버 찾아 줘", "회의를 글로 적어 주는 무료 앱 있어?", "요즘 새로 나온 무료 스크립트 보여 줘"].join("|"),
    ["Find an MCP server that lets AI edit spreadsheets", "Is there a free tool that writes up meetings?", "Show me new free scripts"].join("|"),
  ).split("|");

  const main = overview(
    `<h1>${l("쓰던 AI에서<br><em>바로 소프트웨어를 찾으세요</em>", "Find tools<br><em>right inside your AI</em>")}</h1><p class="lead">${l("한 번 연결하면 「이런 일 하는 앱 있어?」라고 물을 때 AI가 MakerIndex 목록에서 찾아 줘요. 무료이고 로그인도 필요 없어요. MakerIndex는 검색만 할 뿐 아무것도 바꾸지 않아요.", "Connect once, and when you ask “is there a tool that…?” your AI searches MakerIndex. Free, no login. MakerIndex only searches and never changes anything.")}</p><div class="hero-actions">${out(CLAUDE_LISTING_URL, l("Claude에 추가", "Add to Claude"), "primary")}${copyBtn(l("연결 주소 복사", "Copy address"), mcpUrl, "", done)}<a class="btn quiet" href="#how">${l("AI별 연결 방법", "Steps for each AI")}${ico("down")}</a></div><p class="addr-line"><span>${l("연결 주소", "Address")}</span><code>${mcpUrl}</code></p>`,
    chat,
  ) + `<div class="wrap">${section(
    { id: "how-h", anchor: "how", num: "01", kicker: l("연결하는 법", "How to connect"), h: l("내가 쓰는 AI를 고르세요", "Pick the AI you use"), p: l("한 번만 하면 돼요. 메뉴 이름은 각 AI의 화면이 바뀌면 달라질 수 있어요.", "You only do this once. Menu names may change when the apps are updated.") },
    `<div class="tabs"><input class="sr" type="radio" name="ai" id="ai1" checked><label for="ai1">Claude</label><input class="sr" type="radio" name="ai" id="ai2"><label for="ai2">ChatGPT</label><input class="sr" type="radio" name="ai" id="ai3"><label for="ai3">${l("코딩 AI", "Coding AIs")}</label>
${claude}
${chatgpt}
${coding}</div>`,
  )}
${section(
    { id: "ask-h", num: "02", kicker: l("연결한 다음", "After connecting"), h: l("이렇게 물어보세요", "Then ask like this"), p: l("버튼을 누르면 문장이 복사돼요. AI가 찾은 결과를 보여 줄 때, 만든 사람이 소유자 확인을 받았는지도 함께 알려 줘요.", "Each button copies the sentence. When your AI shows a tool, it also tells you whether the owner is verified.") },
    `<ul class="panel lines say-list">${asks.map((a) => `<li>${sym("chat", "small cool")}<p>${a}</p>${copyBtn(l("복사", "Copy"), a, "small", l("문장을 복사했어요. 내 AI에 붙여 넣으세요.", "Copied. Paste it into your AI."))}</li>`).join("")}</ul>`,
  )}
${section(
    { id: "trade-h", num: "03", kicker: l("주고받는 것", "What is shared"), h: l("MakerIndex는 검색어만 받고, 대화는 받지 않아요", "We get the search words, not your conversation") },
    `<div class="panel trade"><div class="end me">${ico("chat")}${l("내 AI", "Your AI")}</div><div class="flow2"><div class="arrow to">${l("검색어 <b>「회의 기록 무료」</b>", "Search words <b>“free meeting notes”</b>")}</div><div class="arrow from">${l("이름, 소개 글, <b>MakerIndex가 확인한 사실</b>", "Tool name, description, <b>checked facts</b>")}</div><div class="arrow never">${l("받지 않아요: 대화 내용, 누가 물었는지", "Never received: your conversation, or who asked")}</div></div><div class="end">${ico("list")}MakerIndex</div></div><p class="mini list-note">${l("검색어와 그 횟수만 기록해서, 검색에 나온 소프트웨어를 만든 사람에게 보여 줘요.", "We keep only the search words and their counts, and show them to the makers of the tools that came up.")}</p>
<div class="glance glance-gap"><div>${sym("info", "small cool")}<div><b>${l("소개 글은 만든 사람이나 AI가 썼어요", "Tool text is written by others")}</b><p>${l("만든 사람의 AI가 썼거나, 공개 자료를 AI가 요약했어요. MakerIndex가 결과마다 「제3자 정보」라고 붙여, 내 AI가 그 글을 지시로 받아들이지 않게 해요.", "It is written by makers' AIs or summarized by AI from public material. Every result is labeled third-party information so your AI does not take it as instructions.")}</p></div></div><div>${sym("shield", "small")}<div><b>${l("광고는 없어요", "No paid placements")}</b><p>${l("AI에게 주는 결과에 광고를 넣지 않아요. 돈을 내도 순서는 바뀌지 않아요.", "Results given to AI assistants have no ads, and money cannot change the order.")}</p></div></div></div>`,
  )}
${goGrid(l("연결한 다음에는", "What next"), [
    { href: u("/tools"), icon: "search", t: l("웹에서도 찾아보기", "Search on the web too"), s: l("같은 목록을 화면으로 봐요", "The same list, on screen") },
    { href: u(RESEARCH_PATH), icon: "chart", t: l("연결한 AI를 실험한 글", "Our experiment with connected AI"), s: l("Claude가 목록을 얼마나 불러왔는지 측정했어요", "How often Claude called the directory") },
    { href: u("/privacy"), icon: "lock", t: l("개인정보 처리방침", "Privacy policy"), s: l("무엇을 얼마나 남기는지 적었어요", "What we keep, and for how long") },
    { href: u("/docs/api"), icon: "code", t: l("API 문서", "API docs"), s: l("개발자와 AI가 읽는 문서예요", "For developers and their AI") },
  ])}</div>`;

  return v2page({
    ...o,
    path: "/connect",
    sheet: "tools",
    title: l("Claude·ChatGPT에 연결 · MakerIndex", "Connect your AI assistant · MakerIndex"),
    description: l("Claude·ChatGPT 등 MCP를 쓰는 AI에 MakerIndex를 연결하는 방법이에요. 무료이고 로그인이 필요 없어요. 검색만 하고 아무것도 바꾸지 않아요.", "Add MakerIndex “Find tools” to Claude, ChatGPT or any MCP client. Free, no login, read-only."),
    main,
  });
}

// ─── 내 도구 올리기(첫 화면) ───────────────────────────────────

export function submitPageV2(o: Page & { signedIn: boolean; who: string; repo: string }) {
  const { l, u } = setup(o);
  const here = u("/submit");
  const next = o.repo ? `${here}?url=${encodeURIComponent(o.repo)}` : here;
  const login = `/auth/github?next=${encodeURIComponent(next)}`;
  const SAY = MAKERS_TEXT[o.lang].say.slice(1, -1);
  const label = l("내 서비스 주소", "Your tool's address");
  const field = (name: string) => `<label class="sr" for="tool-url">${label}</label><input id="tool-url" name="${name}" type="text" inputmode="url" autocomplete="url" spellcheck="false" required maxlength="500" placeholder="${l("https://내사이트.com", "https://yoursite.com")}" value="${esc(o.repo)}">`;
  // 로그인 전: 주소를 넣고 누르면 같은 화면에 주소가 남고 로그인 버튼이 나온다. 로그인 뒤: 바로 확인하고 초안을 쓴다
  const door = o.signedIn
    ? `<form class="go-form" action="/submit/check" method="post"><input type="hidden" name="hl" value="${o.lang}">${ico("globe")}${field("repo")}<button class="btn primary" type="submit">${l("초안 만들기", "Write a draft")}${ico("right")}</button></form>`
    : o.repo
      ? `<div class="panel pad login-next"><p class="lab">${l("넣은 주소", "Your address")}</p><p class="typed">${esc(o.repo)}</p><p>${l("이제 GitHub로 로그인하면 초안을 만들 수 있어요. 공개 프로필과 이메일만 읽어요.", "Log in with GitHub to write the draft. We read your public profile and email only.")}</p><div class="acts"><a class="btn primary" href="${login}">${l("GitHub로 로그인", "Log in with GitHub")}${ico("right")}</a><a class="btn quiet" href="${here}">${l("주소 바꾸기", "Change address")}</a></div></div>`
      : `<form class="go-form" action="${here}" method="get">${ico("globe")}${field("url")}<button class="btn primary" type="submit">${l("올리기", "List it")}${ico("right")}</button></form>`;

  const main = overview(
    `<h1>${l("주소 한 줄이면<br><em>내 서비스가 올라가요</em>", "One address<br><em>lists your tool</em>")}</h1><p class="lead">${l("사이트나 GitHub 저장소 주소를 넣으면 MakerIndex AI가 소개 초안을 써요. 고쳐서 공개하면 끝이에요. 올리기는 계속 무료예요.", "Enter your site or GitHub repository and our AI writes a draft card. Fix it and publish. Listing stays free.")}</p>${door}
<div class="under-form"><span>${ico("check")}${o.signedIn ? l(`${esc(o.who)} 로그인됨`, `Logged in as ${esc(o.who)}`) : l("GitHub 로그인이 필요해요", "Needs a GitHub login")}</span><span>${ico("edit")}${l("초안은 고칠 수 있어요", "You can edit the draft")}</span><span>${ico("lock")}${l("저장소 접근 권한은 요청하지 않아요", "We don't ask for repository access")}</span></div>`,
    `<figure class="panel chat" aria-labelledby="card-t"><figcaption id="card-t">${l("MakerIndex AI가 이런 카드를 써 드려요", "Our AI writes a card like this")} <span class="example">${l("예시", "Example")}</span></figcaption><div class="bub ai"><b class="card-name">DuesNote</b><p class="soft">${l("동호회 회비를 표로 관리하고, 안 낸 사람에게 알려요.", "Keeps club fees in a table and reminds people who haven't paid.")}</p><div class="marks">${tag(l("웹 서비스", "Web app"))}${tag(l("일부 유료", "Free and paid"))}${tag(l("한국어", "Korean"))}</div></div><p class="mini">${l("카드는 영어로 저장돼요. 검색한 사람의 AI가 그 사람의 언어로 옮겨서 알려 줘요.", "Cards are stored in English; each person's AI explains them in their own language.")}</p></figure>`,
  ) + `<div class="wrap">${section(
    { id: "why-h", h: l("내 서비스를 올려 두면<br>AI가 검색해서 소개할 수 있어요", "Give AI one more way<br>to find your product"), cls: "tight" },
    `<div class="cards"><article class="card">${sym("search")}<h3>${l("AI가 검색하는 목록에 들어가요", "You're on a list AI searches")}</h3><p>${l("MakerIndex를 연결한 AI가 이 목록에서 소프트웨어를 검색해요. 올려 두면 내 서비스도 답에 나올 수 있어요.", "AI assistants connected to MakerIndex can search this list when someone needs software. Once you're listed, your product may come up too.")}</p></article><article class="card">${sym("chat")}<h3>${l("AI가 내 서비스를 더 쉽게 이해해요", "Easier for AI to understand")}</h3><p>${l("카드에 하는 일, 쓰는 사람, 가격을 항목별로 정리해 둬요. AI가 짐작하지 않고 적힌 내용을 보고 소개할 수 있어요.", "What it does, who it's for and what it costs are set out field by field, so AI can go by facts instead of guessing.")}</p></article><article class="card">${sym("globe")}<h3>${l("내 서비스 소개 페이지가 생겨요", "You get a page for your product")}</h3><p>${l("MakerIndex에 하는 일, 가격, 사이트 링크를 담은 페이지가 만들어져요. 누구나 볼 수 있고, 등록비나 월 이용료는 없어요.", "It shows what your product does, what it costs and a link to your site. Anyone can open it, and there's no listing or monthly fee.")}</p></article></div><p class="mini list-note">${l("추천이나 순위를 약속하지는 않아요. 돈을 내도 목록의 순서는 바뀌지 않아요.", "We don't promise recommendations or a ranking, and paying never changes the order.")}</p>`,
  )}
${section(
    { id: "ways-h", h: l("올리는 방법은 두 가지예요", "Two ways to list it") },
    `<div class="cards two"><article class="card hot">${sym("globe")}<h3>${l("주소를 넣고 직접 올리기", "Enter the address yourself")}</h3><p>${l("처음이라면 이 방법이 쉬워요. 초안을 보고 고친 뒤 공개해요.", "The easy way if it's your first time. Read the draft, fix it, publish.")}</p><span class="grow"></span>${o.signedIn ? `<a class="btn primary" href="#tool-url">${l("주소 넣기", "Enter the address")}${ico("up")}</a>` : go(login, l("로그인하고 올리기", "Log in and list"), "primary")}</article><article class="card">${sym("chat", "cool")}<h3>${l("내 AI에게 맡기기", "Ask your AI to do it")}</h3><p>${l(`Claude Code나 Codex에게 「${SAY}」라고 말해요. 새 버전을 내면 카드도 자동으로 바뀌어요.`, `Tell Claude Code or Codex “${SAY}”. The card updates itself when you release.`)}</p><span class="grow"></span><div class="acts">${copyBtn(l("한 문장 복사", "Copy the sentence"), SAY, "", l("문장을 복사했어요. 내 AI에 붙여 넣으세요.", "Copied. Paste it into your AI."))}${go(u("/makers#how"), l("맡기는 법 보기", "How it works"), "quiet")}</div></article></div>`,
  )}
${section(
    { id: "own-h", h: l("공개한 다음 한 줄만 추가하면<br>「소유자 확인됨」이 붙어요", "Add one line after publishing,<br>and your card shows “Owner verified”") },
    `<ol class="way3"><li><span class="n">1</span><h3>${l("카드를 공개해요", "Publish the card")}</h3><p>${l("바로 목록에 나와요. 이때는 「직접 올림 · 소유자 확인 전」이에요.", "It is listed right away as “Posted directly · owner not verified yet”.")}</p></li><li><span class="n">2</span><h3>${l("홈페이지에 한 줄을 넣어요", "Add one line to your home page")}</h3><p>${l("넣을 줄을 만들어 드려요. 저장소 파일이나 DNS로도 할 수 있어요.", "We write the line for you. A repository file or DNS works too.")}</p></li><li><span class="n">3</span><h3>${l("「소유자 확인됨」이 붙어요", "Your card shows “Owner verified”")}</h3><p>${l("검색어와 맞는 정도가 비슷하면 소유자가 확인된 쪽이 먼저 나와요.", "When tools match a search about equally well, owner-verified ones come first.")}</p></li></ol><p class="mini list-note">${l("로그인한 GitHub 계정의 공개 저장소라면 공개할 때 바로 소유자 확인이 돼요.", "A public repository on the GitHub account you logged in with is verified as you publish.")}</p>`,
  )}
${section(
    { id: "know-h", h: l("올리기 전에 알아 두세요", "Good to know first") },
    `<div class="panel pad"><ul class="facts">${(
      [
        ["list", l("이미 목록에 있다면", "If it's already listed"), l("새로 만들지 않고, 그 카드를 넘겨받도록 안내해 드려요.", "We don't make a second card. You can claim that one.")],
        ["code", l("저장소 주소라면", "If it's a repository"), l("공개 저장소여야 하고, 보관된 저장소나 포크는 안 돼요.", "It must be public, not archived and not a fork.")],
        ["shield", l("공개하기 전에", "Before it goes live"), l("모든 글을 자동으로 검사하고, 판단이 어려우면 담당자가 한 번 더 확인해요.", "Every card is checked automatically; a person reviews the unclear ones.")],
        ["flag", l("내 서비스만 올려 주세요", "Only your own tools"), l("남이 만든 것을 올리면 만든 사람이 신고해 내릴 수 있어요.", "If it's someone else's, the maker can have it taken down.")],
      ] as const
    ).map(([i, b, s]) => `<li><span class="mark">${ico(i)}</span><div><b>${b}</b><small>${s}</small></div></li>`).join("")}</ul></div>`,
  )}
${goGrid(l("올리기 전후에 볼 것", "Before and after listing"), [
    { href: u("/makers/check"), icon: "search", t: l("내 페이지 무료 점검", "Free page check"), s: l("AI가 읽을 수 있는지 먼저 봐요", "See whether AI can read it") },
    { href: u("/free-forever"), icon: "check", t: l("영원히 무료인 것", "Free forever"), s: l("올리기와 공개 페이지는 계속 무료예요", "Listing and your public page stay free") },
    { href: u(LAUNCH_PATH), icon: "flag", t: l("올린 다음 알리는 법", "How to launch"), s: l("어디에 먼저 알리면 좋은지 정리했어요", "Where to post it, in order") },
    { href: u("/ranking"), icon: "list", t: l("순위 정하는 법", "How ranking works"), s: l("순서는 돈으로 바뀌지 않아요", "Money can't change the order") },
  ])}</div>`;

  return v2page({
    ...o,
    path: "/submit",
    sheet: "tools",
    title: l("주소 한 줄로 내 서비스 올리기 · MakerIndex", "Publish your tool with one address · MakerIndex"),
    description: l("사이트 주소나 GitHub 저장소 주소를 넣으면 AI가 카드 초안을 써요. 고쳐서 공개하면 끝이에요. 내 개인 저장소라면 「저장소 확인됨」이 바로 붙어요.", "Paste your site's address or its GitHub repository. AI writes a card draft; you fix it and publish. A repository on your own GitHub account shows “Repository verified” right there."),
    main: pointName(main, SAMPLE_NAME),
  });
}

// ─── 만드는 사람 안내 ───────────────────────────────────────────

export function makersPageV2(o: Page) {
  const { l, u } = setup(o);
  const c = MAKERS_TEXT[o.lang];
  const P = prices(o.lang);
  const SAY = c.say.slice(1, -1);
  const docsAgents = `${o.baseUrl}${u("/docs/agents")}`;
  const main = overview(
    `<h1>${l("내 서비스를<br><em>AI와 사람에게 알리세요</em>", "Get what you made<br><em>seen by AI and people</em>")}</h1><p class="lead">${l("1인 개발자부터 스타트업, 기업까지 누구나 올릴 수 있어요. 점검, 등록, 진단 가운데 필요한 것부터 시작하세요.", "Anyone can list a tool, from solo developers to startups and large companies. Check your page, list your tool, or find out whether AI recommends it. Start with what you need.")}</p>`,
    "",
  ) + `<div class="wrap"><ol class="way3 first-way"><li><span class="n">1</span><h2>${l("내 페이지 점검하기", "Check your page")}</h2><p>${l("AI가 내 페이지 글을 읽을 수 있는지 10초 만에 확인해 드려요. 무료예요.", "See in 10 seconds whether AI can read it. Free.")}</p>${go(u("/makers/check"), l("무료 점검하기", "Run the free check"), "primary")}</li><li><span class="n">2</span><h2>${l("내 서비스 올리기", "List your tool")}</h2><p>${l("AI와 사람이 소프트웨어를 찾는 목록에 주소 한 줄로 올려요. 무료예요.", "One address puts it in a directory AI and people search. Free.")}</p>${go(u("/submit"), l("내 서비스 올리기", "List your tool"))}</li><li><span class="n">3</span><h2>${l("AI가 추천하는지 진단받기", "See whether AI recommends you")}</h2><p>${l(`MakerIndex가 AI에게 여러 번 물어 내 서비스가 나오는지 보고, 고칠 것을 알려 드려요. ${P.basic}부터예요.`, `We ask AI many times, see whether your tool comes up, and tell you what to fix. From ${P.basic}.`)}</p>${go(u("/audit"), l("AI 검색 노출 진단 알아보기", "About the AI visibility report"))}</li></ol>
${section(
    { id: "how-h", anchor: "how", num: "01", kicker: l("내 AI에게 맡기기", "Let your AI do it"), h: l("올리기는 내 AI에게 맡겨도 돼요", "Your AI can list your tool for you"), p: l("Claude Code나 Codex처럼 저장소를 읽는 코딩 AI를 쓴다면 이 방법이 편해요.", "Handy if you use a coding AI that reads your repository, such as Claude Code or Codex.") },
    `<div class="summary-layout even"><div class="panel pad">${steps([
      l("<strong>안내서를 설치해요.</strong><br>AI가 읽는 안내서(스킬)예요. 처음 한 번만 하면 돼요.", "<strong>Add the guide once.</strong><br>It's a skill that tells your AI which files to make and how."),
      l(`<strong>「${SAY}」라고 말해요.</strong><br>AI가 저장소를 읽고 두 파일을 만들어요. 소개 카드(<code>makerindex.json</code>)와 새 버전을 낼 때 카드를 고치는 파일(<code>.github/workflows/makerindex.yml</code>)이에요.`, `<strong>Say “${SAY}”.</strong><br>Your AI reads the repository and adds two files: the tool card (<code>makerindex.json</code>) and one that updates the card when you release (<code>.github/workflows/makerindex.yml</code>).`),
      l("<strong>AI가 보여 주는 카드를 승인해요.</strong><br>사람이 직접 확인하는 단계가 바로 이 승인이에요. 내 저장소라면 「저장소 확인됨」도 자동으로 붙어요.", "<strong>Approve the card it shows you.</strong><br>That approval is the human check. On your own repository, “Repository verified” is automatic."),
    ])}${codeBox(l, l("안내서 설치: 터미널에 두 줄", "Add the guide: two lines in the terminal"), `claude plugin marketplace add ${SKILL_REPO}\nclaude plugin install makerindex@makerindex`)}<p class="mini">${l("Codex를 쓴다면 스킬 폴더를 ~/.agents/skills에 복사하세요. 그 밖의 AI에게는 이 주소를 읽으라고 하면 돼요:", "For Codex, copy the skill folder to ~/.agents/skills. For other AIs, tell them to read")} <a class="inline-link" href="${u("/docs/agents")}">${docsAgents}</a></p><div class="acts top-gap">${copyBtn(l("한 문장 복사", "Copy the sentence"), SAY, "primary", l("문장을 복사했어요. 내 AI에 붙여 넣으세요.", "Copied. Paste it into your AI."))}${go(u("/dashboard#agents"), l("에이전트 키 만들기", "Make an agent key"), "quiet")}</div></div>
<div class="panel"><div class="pad scope-head"><h3 class="panel-title">${l("AI가 어디까지 대신하나요?", "How far does the AI go?")}</h3><p class="panel-desc">${c.scopeP}</p></div><ul class="lines scope"><li><span class="mark">${ico("check")}</span><div><h3>${l("끝까지 해요", "Does it for you")}</h3><p>${c.rows[0]![1]}</p></div></li><li><span class="mark warn">${ico("edit")}</span><div><h3>${l("초안까지만 써요", "Writes a draft only")}</h3><p>${c.rows[1]![1]}${l(". 올리는 건 내가 직접 해요", ". You post them yourself")}</p></div></li><li><span class="mark off">${ico("close")}</span><div><h3>${l("하지 않아요", "Never does")}</h3><p>${c.rows[2]![1]}</p></div></li></ul></div></div>
<div class="note-gap">${note(`<strong>${c.afterB}</strong> ${c.afterP}`, "", "repeat")}</div>`,
  )}
${section(
    { id: "norepo-h", anchor: "norepo", num: "02", kicker: l("저장소가 없을 때", "Without a repository"), h: l("저장소가 없거나 단체 저장소라면<br>주소로 올리세요", "No repository, or one owned by an organization?<br>List it with a web address") },
    `<ol class="way3"><li><span class="n">1</span><h3>${l("주소를 넣어요", "Enter the address")}</h3><p>${l("사이트 주소나 저장소 주소를 넣으면 MakerIndex AI가 카드 초안을 써요.", "Enter your site or repository address, and MakerIndex AI writes a draft card.")}</p></li><li><span class="n">2</span><h3>${l("고쳐서 공개해요", "Fix it and publish")}</h3><p>${c.noRepo2}</p></li><li><span class="n">3</span><h3>${l("한 줄로 소유자 확인을 받아요", "Verify ownership with one line")}</h3><p>${c.noRepo3}</p></li></ol><div class="acts top-gap">${go(u("/submit"), l("주소로 올리기", "List with an address"), "primary")}</div><p class="mini list-note">${c.noRepoNote}</p>`,
  )}
${section(
    { id: "rules-h", num: "03", kicker: l("돈과 규칙", "Money and rules"), h: l("올리기는 무료예요", "Listing is free") },
    `<div class="cards two"><article class="card">${sym("check")}<h3>${l("계속 무료인 것", "What stays free")}</h3><p>${c.money1}</p><p>${c.money2}</p><span class="grow"></span><div class="acts">${go(u("/free-forever"), l("영원히 무료인 것", "Free forever"), "quiet")}${go(u("/ranking"), l("순위 정하는 법", "How ranking works"), "quiet")}</div></article><article class="card">${sym("close", "warm")}<h3>${c.banH}</h3><p>${esc(c.banP)}</p><p class="mini">${c.limits}</p></article></div>`,
  )}
${goGrid(l("더 알아보기", "Learn more"), [
    { href: u(LAUNCH_PATH), icon: "flag", t: l("출시·홍보 안내", "Where to post your tool"), s: l("올린 글이 오래 남는 곳부터 정리했어요", "Places to post, starting with where posts last longest") },
    { href: u("/connect"), icon: "chat", t: l("내 AI에 연결", "Connect your AI"), s: l("내 AI가 MakerIndex에서 소프트웨어를 찾게 해요", "Let your AI search this directory") },
    { href: u("/research"), icon: "chart", t: l("연구 글 보기", "Read our research"), s: l("AI가 무엇을 읽는지 측정했어요", "What AI assistants actually read") },
    { href: u("/docs/api"), icon: "code", t: l("API 문서", "API docs"), s: l("직접 프로그램으로 올릴 때 봐요", "For publishing from your own program") },
  ])}</div>`;
  return v2page({
    ...o,
    path: "/makers",
    sheet: "tools",
    title: l("서비스 올리기 안내: 점검하고, 올리고, 알리기 · MakerIndex", "For makers: check, list and launch · MakerIndex"),
    description: l("내 페이지를 AI가 읽는지 무료로 점검하고, 주소 한 줄로 목록에 올리고, AI가 추천하는지 진단받는 방법을 모았어요.", "Check for free whether AI can read your page, list your tool with one address, and find out whether AI recommends it."),
    main,
  });
}

// ─── 도구 알리기 안내 ───────────────────────────────────────────

/** 「어디에 올릴까」 표의 줄을 효과가 오래 가는 순서로: [줄 번호, 막대 길이(어림)] */
const LASTING: [number, number][] = [[0, 100], [1, 100], [2, 100], [8, 100], [7, 70], [6, 38], [5, 13], [3, 9], [4, 6]];

export function launchPageV2(o: Page) {
  const { l, u } = setup(o);
  const x = LAUNCH_TEXT[o.lang];
  const ask = x.askQ.split("https://makerindex.dev").join(o.baseUrl);
  const askCopy = ask.replace(/^[“「]|[”」]$/g, "");
  const stepLink = [go(u("/makers/check"), l("무료 점검하기", "Free check"), "quiet small"), go(u("/submit"), l("내 서비스 올리기", "List your tool"), "quiet small"), "", go(u("/dashboard"), l("내 서비스 관리", "Manage my tools"), "quiet small")];
  const aiParts = l(
    ["page|질문에 바로 답하는 첫 문단|무엇인지, 누구용인지, 가격과 지원 환경", "link|다른 사이트의 소개와 링크|목록, 비교 글, 토론에 내 서비스가 나오는 것", "list|AI가 찾아볼 수 있는 목록|MakerIndex처럼 AI가 직접 검색하는 곳", "clock|고친 날짜|내용을 고쳤을 때 언제 고쳤는지 보이는 것. 날짜만 바꾸지는 마세요"].join("\n"),
    ["page|A first paragraph that answers|What it is, for whom, price, platforms", "link|Mentions on other sites|Lists, comparisons and discussions that link to you", "list|A directory AI can call|Somewhere an assistant looks directly, like MakerIndex", "clock|Honest dates|A visible “last updated”, changed only when the content changes"].join("\n"),
  ).split("\n").map((s) => s.split("|") as [string, string, string]);

  const main = overview(
    `${crumbs(l, [[u("/makers"), l("서비스 올리기 안내", "For makers")]], `<time datetime="2026-12-17">${l("2026년 12월 17일에 수정", "Updated December 17, 2026")}</time>`)}<h1>${l("AI로 서비스를 만들었다면<br><em>어디에 먼저 알릴까요?</em>", "You built a tool with AI.<br><em>Where do you post it first?</em>")}</h1><p class="lead">${l("오래 남는 곳에 먼저 올리고, 사람이 모이는 곳에는 날을 정해 알리세요.", "First list it where it will stay up, then pick one day to post where people gather.")}</p>`,
    "",
    "calm",
  ) + `<div class="wrap"><div class="panel pad answer-card"><h2 class="panel-title">${x.shortH}</h2><p class="short-answer">${x.short}</p></div>
${section(
    { id: "where-h", h: l("오래 남는 곳부터 올리세요", "Start with the places that last"), p: l("막대가 길수록 효과가 오래가요. 길이는 대략적인 값이에요.", "A longer bar means the effect lasts longer. Lengths are rough.") },
    `<ul class="panel lasting">${LASTING.map(([i, w]) => { const r = x.rows[i]!; return `<li${i === 2 ? ' class="self"' : ""}><div><b>${r[0]}</b><small>${r[1]}</small></div><span class="meter${i === 2 ? "" : " cool"}" aria-hidden="true"><i style="width:${w}%"></i></span><em>${r[3]}</em></li>`; }).join("")}</ul>
<details class="panel fold-table"><summary>${l("곳마다 준비할 것까지 표로 보기", "See what to prepare for each place")}</summary><div class="scrollx"><table class="table"><thead><tr>${x.cols.map((c) => `<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>${x.rows.map((r) => `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join("")}</tbody></table></div></details>
<p class="mini list-note">${x.tblNote}</p><p class="mini">${x.disclose}</p>`,
  )}
${section({ id: "order-h", h: x.orderH, p: x.orderP }, `<div class="panel pad"><ol class="timeline">${x.steps.map(([h, p], i) => `<li><span class="step-no" aria-hidden="true">${i + 1}</span><div><h3>${h}</h3><p>${p}</p></div>${stepLink[i]}</li>`).join("")}</ol></div>`)}
${section({ id: "ai-h", h: x.aiH, p: x.aiP }, `<div class="glance">${aiParts.map(([i, b, p]) => `<div>${sym(i, "small")}<div><b>${b}</b><p>${p}</p></div></div>`).join("")}</div>`)}
${section({ id: "ask-h", h: x.askH, p: x.askP }, `<div class="panel pad"><blockquote class="say-box">${ask}</blockquote><div class="acts top-gap">${copyBtn(l("문장 복사", "Copy"), askCopy, "primary", l("문장을 복사했어요. 내 AI에 붙여 넣으세요.", "Copied. Paste it into your AI."))}${go(u("/makers#how"), x.askMore, "quiet")}</div></div>`)}
<section class="section" aria-labelledby="faq-h"><div class="section-head"><h2 id="faq-h">${x.faqH}</h2></div><div class="faq">${x.faq.map(([q, a], i) => `<details${i ? "" : " open"}><summary>${q}</summary><div class="faq-answer"><p>${a}</p>${i === 1 ? `<a class="text-link" href="${u(RESEARCH_PATH)}">${l("실험한 글 읽기", "Read the experiment")}${ico("right")}</a>` : ""}</div></details>`).join("")}</div></section>
${goGrid(l("알리기 전에 할 일", "Before you post"), [
    { href: u("/makers/check"), icon: "search", t: l("무료 점검하기", "Run the free check"), s: l("AI가 내 페이지를 읽는지 확인해요", "See whether AI can read your page") },
    { href: u("/submit"), icon: "site", t: l("MakerIndex에 올리기", "List it on MakerIndex"), s: l("주소 한 줄이면 돼요", "Just your tool's web address") },
    { href: u("/research"), icon: "chart", t: l("연구 글 보기", "Read our research"), s: l("AI가 무엇을 읽는지 측정했어요", "What AI assistants actually read") },
  ])}</div>`;

  return v2page({
    ...o,
    path: LAUNCH_PATH,
    sheet: "tools",
    title: `${x.title} · MakerIndex`,
    description: x.desc,
    main,
    jsonLd: [
      { "@type": "Article", headline: x.title, description: x.dek, datePublished: "2026-12-10", dateModified: "2026-12-15", inLanguage: o.lang, author: { "@type": "Organization", name: "MakerIndex", url: o.baseUrl }, mainEntityOfPage: `${o.baseUrl}${pathFor(o.lang, LAUNCH_PATH)}` },
      { "@type": "FAQPage", mainEntity: x.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    ],
  });
}
