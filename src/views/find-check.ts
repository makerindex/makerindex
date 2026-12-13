// 「AI가 내 도구를 찾을 수 있을까?」 페이지 점검 /makers/check (12/12 대표 확정, 시안 design/mockup-v1/FindCheck.dc.html)
// 점수 대신 「9개 중 몇 개」 사실만. 안 된 것만 골라 「내 AI에게 붙여 넣을 말」을 만든다.
// 2판(12/12, 시안 FindCheck2): 확인 못 함, 고친 뒤 언제 반영되나, 검색에서 직접 확인(판정 없음), 참고 칸.
import { html } from "hono/html";
import type { HtmlEscapedString } from "hono/utils/html";
import { type CheckFacts, type CheckItem, type CheckKey, DESC_MAX, DESC_MIN, type FindCheckResult, PER_DAY, PER_MINUTE, TEXT_MIN } from "../db/find-check";
import { type Lang, pathFor } from "../i18n";
import { LAUNCH_PATH } from "./launch";
import { page } from "./layout";
import { RESEARCH_PATH } from "./research";

export const CHECK_PATH = "/makers/check";

export type CheckError = "bad_url" | "too_many_minute" | "too_many_day";

const TEXT = {
  en: {
    crumb: "For makers",
    free: "Free, no sign-up",
    title: "Can AI assistants find your tool? Check your page",
    desc: "Free check: can Claude, ChatGPT and other AI assistants read your tool's page? Nine facts, what failed, how long fixes take to show up, and a sentence to paste to your AI to fix it.",
    dek: "Paste your tool's page address. We open it the way an AI assistant's crawler does and check 9 things that decide whether it can read and quote your page. You get the facts we saw and what to fix.",
    inH: "Your tool's page address",
    inBtn: "Check",
    inNote: "Our server opens that public page once, plus its robots.txt, sitemap and AI card file locations. We do not keep the address or the result.",
    errors: {
      bad_url: "Enter a public web address, like https://yourtool.com.",
      too_many_minute: `That is more than ${PER_MINUTE} checks in a minute from here. Wait a minute and try again.`,
      too_many_day: `That is more than ${PER_DAY} checks today from here. Try again tomorrow (UTC).`,
    } satisfies Record<CheckError, string>,
    seesH: "What it checks",
    seesP: "Each check is a yes or no you can see for yourself. Why each one matters:",
    resFor: "Result for",
    resWhen: "checked just now",
    resH: (n: number, na: number) => `${n} of 9 checks pass` + (na ? ` · ${na} could not be checked` : ""),
    resNote: "These are the facts we saw, not a score. “Could not check” means we could not see it, not that something is wrong. Passing all of them does not mean an AI will recommend your tool; it means nothing on your page stops it.",
    chip: { ok: "✓ Yes", no: "✕ No", na: "? Could not check" },
    platNote: "This is a page on someone else's platform. Checks only a site owner can change (canonical address, description tag, tool details, sitemap) are marked “could not check”. There, the project's About or description field and the first paragraph of the README do that job.",
    whenH: "When will fixes show up?",
    whenP: "Each place picks up changes on its own schedule. Showing up late in search is not a fault.",
    whens: [
      ["Right away", "This check", "Fix it and run the check again: we keep nothing and open the page fresh each time."],
      ["Days to weeks", "Google Search", "Even after you ask for a recrawl in Search Console it can take a few days to a few weeks, and asking again does not speed it up. URL Inspection in Search Console shows progress."],
      ["A day or more", "Bing", "Bing fetches a sitemap you submit in Bing Webmaster Tools right away and rechecks it daily. New domains take longer to appear in results."],
      ["After search", "AI web search", "Web search in assistants like Claude and ChatGPT uses search engine results, so pages show up there only after they are indexed."],
    ] as [string, string, string][],
    fastTag: "Now",
    fastH: "Skip the wait: list it on MakerIndex",
    fastP: "The moment you publish on MakerIndex, Claude and ChatGPT with MakerIndex connected can find your tool when someone asks for one, even while you wait weeks for search engines. Listing is free.",
    fastBtn: "List it now · 30 seconds",
    fastListedH: "Already on MakerIndex",
    fastListedP: "Claude and ChatGPT with MakerIndex connected can find your tool now, whatever search engines are doing.",
    engH: "Check search engines yourself",
    engP: "We cannot fetch search results, so we give no verdict here (scraping results breaks the engines' terms). Open them and look. Claude leans on Brave, ChatGPT on Bing, Gemini on Google.",
    engTab: "Each link opens Google, Bing or Brave in a new tab. Only this address goes to that search engine; MakerIndex does not record who clicked.",
    engSite: "Is the site in the index? (site: search)",
    engName: "Does the tool name find it?",
    // Brave는 등록 화면이 없음(공식 도움말 search.brave.com/help/brave-search-crawler, 12/12 확인): Googlebot 규칙을 따르고, 다시 가져가기 요청만 있음
    engBrave: ["Brave has no sign-up console like these. Its crawler follows the robots.txt rules for Googlebot, so do not block Googlebot, and get links from other sites so it finds you. After a change, you can ask it to fetch the page again at ", "Brave's URL submission page", "."],
    engOwn: ["Only the site owner can see the exact state: add your site to ", "Google Search Console", " and ", "Bing Webmaster Tools", " to see which pages are indexed and why others are not. Both are free."],
    refH: "For reference",
    refTag: "Note",
    refNote: "Not counted in the 9 checks.",
    ref: {
      cf: ["This site uses Cloudflare", "Depending on settings, Cloudflare can block AI crawlers at its firewall, apart from robots.txt. Check that search crawlers are allowed under AI Crawl Control in the dashboard."],
      cardYes: (p: string) => [`AI card file: ${p}`, "Found. These formats are still being settled, so we do not count them."],
      cardNo: ["No AI card file", "None of /.well-known/agent-card.json (A2A) or the MCP server card paths. These formats are still being settled, so we do not count them. If you run an MCP server, listing it in the official MCP Registry is surer for now."],
      regYes: (names: string) => ["Official MCP Registry", `Remote servers on this domain in the registry list we watch: ${names}.`],
      regNo: ["Official MCP Registry", "We found no remote server on this domain in the registry list we watch (about 1,000 servers that answer without a login)."],
    },
    askH: "Let your AI fix it",
    askP: "If you built the tool with Claude Code, Codex or another coding AI, paste this to it. It lists only what failed:",
    copy: "Copy",
    copied: "Copied",
    liBtn: "Publish it now",
    liNote: "Opens the publish page with this address filled in.",
    listH: "Not on MakerIndex yet",
    listP: "Once it is published it shows up right away in MakerIndex and in the AI assistants connected to it. There is no waiting for a crawler.",
    w1H: "Publish here",
    w1P: "Log in with GitHub; AI writes the card from your page; you check it and publish.",
    w1Time: "About 30 seconds. You verify that you own it afterwards, in one more step (a file or a DNS line). Rarely, automatic review asks a person to look first; then it is public within 24 hours.",
    w1Btn: (host: string) => `Publish ${host}`,
    w2H: "Hand it to your AI",
    w2P: "Built it with Claude Code or Codex? Paste this. Your AI reads the code and README too, so install steps, platforms and the like come out more accurate.",
    w2Good: ["With your own GitHub repository there is no login or key, and “Owner verified” is added automatically.", "When you ship an update, the card updates itself."],
    w2Time: "A few minutes the first time (you commit two files your AI writes). Without a repository you get a key in your dashboard and give it to your AI.",
    w2Q: (base: string) => `List this tool on MakerIndex. Read ${base}/docs/agents and follow it.`,
    listMore: "Where else to post it",
    notH: "What this does not check",
    notP: "Some of what matters most cannot be seen from your page alone:",
    not: [
      "Other sites mentioning and linking to you. For AI answers this matters more than anything on this list.",
      "Whether search engines have actually indexed your page. Use the links above and Search Console.",
      "Whether a firewall blocks AI crawlers only. We do not pretend to be those crawlers, so we cannot see it.",
    ],
    notResearch: ["Whether an AI actually recommends your tool. We measured that for our own directory in ", "a small study", "."],
    faqH: "Common questions",
    faq: [
      ["Why a count and not a score out of 100?", "Any weighting would be a guess. Nobody outside the AI companies knows how much each signal counts, so we show which facts are true and let you decide."],
      ["Do you keep the address I enter?", "No. Our server opens the page, robots.txt, sitemap and AI card file locations once to check them, shows you the result and keeps nothing. To stop abuse we count checks per visitor for the day, without the address."],
      ["My page is a React or Vite app. Why does the text check fail?", "Many crawlers used by AI assistants read the HTML without running JavaScript. If your text is drawn by JavaScript, they see an empty page. Pre-rendering or static generation fixes it."],
      ["Can I check a page that is not mine?", "Yes, any public page. The check only reads what anyone can see."],
    ] as [string, string][],
    disclose: "MakerIndex made this check, and one of the 9 checks is whether you are listed on MakerIndex. The other eight apply wherever you post.",
  },
  ko: {
    crumb: "만드는 사람",
    free: "무료 · 가입 없이",
    title: "AI가 내 도구를 찾을 수 있을까? 페이지 점검",
    desc: "무료 점검: Claude·ChatGPT 같은 AI가 내 도구 페이지를 읽을 수 있을까? 9가지 사실과 안 된 곳, 고친 뒤 언제 반영되는지, 내 AI에게 붙여 넣어 고칠 말까지 알려 드려요.",
    dek: "도구 페이지 주소를 넣으면, AI 로봇이 읽는 방식 그대로 열어서 AI가 내 페이지를 읽고 인용할 수 있는지 9가지를 확인해요. 본 사실과 고칠 곳을 알려 드려요.",
    inH: "도구 페이지 주소",
    inBtn: "점검하기",
    inNote: "우리 서버가 그 공개 페이지와 robots.txt·사이트맵·AI용 명함 파일 자리를 한 번 열어 봐요. 주소와 결과는 저장하지 않아요.",
    errors: {
      bad_url: "https://yourtool.com 같은 공개 웹 주소를 넣어 주세요.",
      too_many_minute: `여기서 1분에 ${PER_MINUTE}번을 넘었어요. 1분 뒤에 다시 해 주세요.`,
      too_many_day: `여기서 오늘 ${PER_DAY}번을 넘었어요. 내일(UTC 기준) 다시 해 주세요.`,
    } satisfies Record<CheckError, string>,
    seesH: "확인하는 것",
    seesP: "하나하나 직접 확인할 수 있는 「된다·안 된다」예요. 왜 중요한지:",
    resFor: "점검한 주소",
    resWhen: "방금 확인",
    resH: (n: number, na: number) => `9개 중 ${n}개 됐어요` + (na ? ` · 확인 못 함 ${na}개` : ""),
    resNote: "점수가 아니라 우리가 본 사실이에요. 「확인 못 함」은 우리가 볼 수 없었다는 뜻이지 문제가 있다는 뜻이 아니에요. 다 돼도 AI가 추천한다는 보장은 없어요. 내 페이지 쪽에서 막는 게 없다는 뜻이에요.",
    chip: { ok: "✓ 됨", no: "✕ 안 됨", na: "? 확인 못 함" },
    platNote: "남의 플랫폼에 있는 페이지예요. 사이트 소유자만 고칠 수 있는 항목(대표 주소, 설명 표시, 도구 정보, 사이트맵)은 「확인 못 함」으로 두었어요. 거기서는 프로젝트의 About·설명 칸과 README 첫 문단이 그 역할을 해요.",
    whenH: "고친 뒤 언제 반영되나요",
    whenP: "고친 것이 어디에 언제 보이는지는 곳마다 달라요. 검색에 늦게 나오는 건 고장이 아니에요.",
    whens: [
      ["바로", "이 점검", "고치고 다시 점검하면 바로 보여요. 결과를 저장하지 않고 매번 새로 열어 봐요."],
      ["며칠~몇 주", "Google 검색", "Search Console에서 다시 가져가 달라고 요청해도 며칠에서 몇 주 걸려요. 같은 요청을 여러 번 해도 빨라지지 않아요. Search Console의 URL 검사에서 진행을 볼 수 있어요."],
      ["하루~며칠", "Bing 검색", "Bing Webmaster Tools에 사이트맵을 내면 바로 가져가고 매일 다시 봐요. 실제 검색 결과에는 새 도메인일수록 더 오래 걸려요."],
      ["검색 다음", "AI의 웹 검색", "Claude·ChatGPT 같은 AI의 웹 검색은 검색 엔진 결과를 쓰기 때문에, 검색에 들어간 뒤에야 나와요."],
    ] as [string, string, string][],
    fastTag: "바로",
    fastH: "기다리지 않는 길: MakerIndex에 올리기",
    fastP: "MakerIndex에 올리면 공개하는 그 순간부터, MakerIndex를 연결한 Claude·ChatGPT가 도구를 찾을 때 바로 나와요. 검색 엔진에 들어가길 몇 주 기다리는 동안에도요. 올리기는 무료예요.",
    fastBtn: "지금 올리기 · 30초",
    fastListedH: "이미 MakerIndex에 올라 있어요",
    fastListedP: "검색 엔진과 상관없이, MakerIndex를 연결한 Claude·ChatGPT가 지금도 이 도구를 찾을 수 있어요.",
    engH: "검색에서 직접 확인하기",
    engP: "검색 결과는 우리가 가져올 수 없어서 판정하지 않아요(검색 결과를 몰래 긁는 건 약관 위반이에요). 눌러서 직접 보세요. Claude는 Brave, ChatGPT는 Bing, Gemini는 Google 결과를 많이 써요.",
    engTab: "누르면 새 탭에서 Google·Bing·Brave가 열려요. 그 검색 사이트에는 이 주소만 넘어가고, MakerIndex는 누가 눌렀는지 남기지 않아요.",
    engSite: "이 사이트가 검색에 들어가 있나 (site: 검색)",
    engName: "도구 이름으로 나오나",
    engBrave: ["Brave는 이런 등록 화면이 없어요. Brave 로봇은 robots.txt의 Googlebot 규칙을 그대로 따르니 Googlebot을 막지 말고, 다른 사이트에 링크를 걸어 두면 찾아와요. 고친 뒤에는 ", "Brave 다시 가져가기 요청", "에서 페이지를 다시 가져가 달라고 할 수 있어요."],
    engOwn: ["정확한 상태는 사이트 소유자만 볼 수 있어요: ", "Google Search Console", "과 ", "Bing Webmaster Tools", "에 사이트를 등록하면 어느 페이지가 검색에 들어갔는지, 왜 빠졌는지 알려 줘요. 둘 다 무료예요."],
    refH: "참고",
    refTag: "참고",
    refNote: "9가지 개수에는 넣지 않아요.",
    ref: {
      cf: ["Cloudflare를 쓰는 사이트예요", "Cloudflare는 설정에 따라 AI 로봇을 방화벽에서 막아요(robots.txt와 별개). 대시보드의 AI 로봇 설정(AI Crawl Control)에서 검색용 로봇이 허용돼 있는지 보세요."],
      cardYes: (p: string) => [`AI용 명함 파일: ${p}`, "있어요. 아직 정해지는 중인 규격이라 개수에 넣지 않아요."],
      cardNo: ["AI용 명함 파일은 없어요", "/.well-known/agent-card.json(A2A)이나 MCP 서버 카드 자리에 파일이 없어요. 아직 정해지는 중인 규격이라 개수에 넣지 않아요. MCP 서버가 있다면 공식 MCP 레지스트리에 올리는 편이 지금은 더 확실해요."],
      regYes: (names: string) => ["공식 MCP 레지스트리", `우리가 지켜보는 레지스트리 목록에 이 도메인의 원격 서버가 있어요: ${names}.`],
      regNo: ["공식 MCP 레지스트리", "우리가 지켜보는 레지스트리 목록(로그인 없이 답하는 원격 서버 1,000여 개)에서 이 도메인의 서버를 찾지 못했어요."],
    },
    askH: "고치는 건 내 AI에게 맡기세요",
    askP: "Claude Code나 Codex 같은 코딩 AI로 만들었다면, 이 말을 붙여 넣으세요. 안 된 것만 들어 있어요:",
    copy: "복사",
    copied: "복사됨",
    liBtn: "지금 올리기",
    liNote: "이 주소가 채워진 올리기 화면이 열려요.",
    listH: "아직 MakerIndex에 없어요",
    listP: "공개하면 MakerIndex 목록과, MakerIndex에 연결된 AI의 검색에 바로 나와요. 로봇이 찾아오기를 기다리지 않아도 돼요.",
    w1H: "여기서 바로 올리기",
    w1P: "GitHub로 로그인하면 AI가 내 페이지를 읽고 카드 초안을 써 줘요. 확인하고 공개하면 끝이에요.",
    w1Time: "30초쯤 걸려요. 내 도구라는 확인(소유자 확인)은 공개한 뒤 한 번 더 해요(확인 파일이나 DNS 한 줄). 드물게 자동 판정기가 사람 확인을 요청하면 24시간 안에 공개돼요.",
    w1Btn: (host: string) => `${host} 올리기`,
    w2H: "내 AI에게 맡기기",
    w2P: "Claude Code나 Codex로 만들었다면 이 말을 붙여 넣으세요. AI가 코드와 README까지 보고 써서, 설치 방법·지원 OS 같은 칸이 더 정확해요.",
    w2Good: ["내 GitHub 저장소가 있으면 로그인·키 없이 올라가고, 「소유자 확인」이 자동으로 붙어요.", "업데이트를 내보내면 카드도 자동으로 바뀌어요."],
    w2Time: "처음 한 번 몇 분 걸려요(AI가 만든 파일 두 개를 커밋). 저장소가 없으면 대시보드에서 키를 받아 AI에게 줘요.",
    w2Q: (base: string) => `이 도구를 MakerIndex에 올려 줘. ${base}/docs/agents 를 읽고 그대로 해.`,
    listMore: "다른 곳에도 알리기",
    notH: "이 점검이 보지 않는 것",
    notP: "가장 중요한 것 중 일부는 내 페이지만 봐서는 알 수 없어요:",
    not: [
      "다른 사이트에서 내 도구를 언급하고 링크하는 것. AI 답에는 이 목록의 어떤 것보다 중요해요.",
      "검색 엔진에 실제로 등록됐는지. 위 「직접 확인」 버튼과 Search Console로 보세요.",
      "방화벽이 AI 로봇만 골라 막는지. 로봇 이름을 사칭하지 않아서 직접 볼 수 없어요.",
    ],
    notResearch: ["AI가 실제로 내 도구를 추천하는지. 우리 목록에 대해서는 ", "작은 실험", "으로 재 봤어요."],
    faqH: "자주 묻는 질문",
    faq: [
      ["왜 100점 만점이 아니라 개수인가요?", "항목마다 몇 점을 줄지는 추측일 수밖에 없어요. AI 회사 밖에서는 아무도 각 신호가 얼마나 중요한지 몰라요. 그래서 무엇이 사실인지만 보여 드리고 판단은 맡겨요."],
      ["넣은 주소를 저장하나요?", "아니요. 우리 서버가 페이지와 robots.txt·사이트맵·AI용 명함 파일 자리를 한 번 열어 확인하고, 결과를 보여 준 뒤 아무것도 남기지 않아요. 남용을 막으려고 하루 동안 점검 횟수만 세요(주소는 빼고)."],
      ["React나 Vite로 만든 페이지인데 왜 「글이 보여요」가 안 되나요?", "AI가 쓰는 로봇 중 많은 수가 자바스크립트를 돌리지 않고 HTML만 읽어요. 글을 자바스크립트로 그리면 빈 페이지로 보여요. 미리 그리기(프리렌더링)나 정적 생성으로 고칠 수 있어요."],
      ["내 것이 아닌 페이지도 점검할 수 있나요?", "네, 공개된 페이지면 돼요. 누구나 볼 수 있는 것만 읽어요."],
    ] as [string, string][],
    disclose: "이 점검은 MakerIndex가 만들었고, 9가지 중 하나는 MakerIndex에 올라 있는지예요. 나머지 8가지는 어디에 올리든 똑같이 도움이 돼요.",
  },
};

/** 항목 이름과 왜 중요한지 */
const HEAD: Record<Lang, Record<CheckKey, [string, string]>> = {
  en: {
    opens: ["The page opens", "If it errors or asks for a login, nothing can read it."],
    robots: ["AI and search crawlers are allowed", "robots.txt can block the crawlers Claude, ChatGPT, Perplexity, Google and Bing use."],
    noindex: ["Nothing tells search engines to skip it", "A noindex tag keeps a page out of every search engine; nosnippet stops search and AI answers from quoting it."],
    canonical: ["The canonical address is this page", "If the canonical link points elsewhere, search engines may list that other address instead."],
    text: ["The text is there without JavaScript", "Many AI crawlers do not run JavaScript, so text drawn by it is invisible to them."],
    meta: ["A title and a description", "Search results and AI answers often quote these."],
    jsonld: ["Tool details for machines (JSON-LD)", "A SoftwareApplication block tells machines the name, price and platforms plainly."],
    sitemap: ["This page is in the sitemap", "Helps search engines find the page and notice when it changes."],
    listed: ["Listed on MakerIndex", "Assistants connected to MakerIndex look here when someone asks for a tool."],
  },
  ko: {
    opens: ["페이지가 열려요", "오류가 나거나 로그인을 요구하면 아무도 읽지 못해요."],
    robots: ["AI·검색 로봇을 막지 않아요", "robots.txt가 Claude·ChatGPT·Perplexity·Google·Bing이 쓰는 로봇을 막을 수 있어요."],
    noindex: ["검색에 넣지 말라는 표시가 없어요", "noindex가 있으면 어느 검색에도 안 나오고, nosnippet이 있으면 검색과 AI 답이 내용을 인용하지 못해요."],
    canonical: ["대표 주소가 이 페이지예요", "대표 주소(canonical)가 다른 곳을 가리키면 검색 엔진이 그 주소를 대신 올릴 수 있어요."],
    text: ["자바스크립트 없이도 글이 보여요", "AI 로봇 중 많은 수가 자바스크립트를 돌리지 않아서, 자바스크립트로 그린 글은 안 보여요."],
    meta: ["제목과 설명이 있어요", "검색 결과와 AI 답이 자주 이걸 인용해요."],
    jsonld: ["구조화 데이터(JSON-LD)", "SoftwareApplication 표시는 이름·가격·지원 OS를 검색 엔진과 AI가 바로 알 수 있게 해요."],
    sitemap: ["사이트맵에 이 페이지가 있어요", "검색 엔진이 이 페이지를 찾고 바뀐 걸 알아차리게 도와요."],
    listed: ["MakerIndex에 올라 있어요", "MakerIndex에 연결된 AI는 누가 도구를 물으면 여기서 찾아봐요."],
  },
};

const sec = (ms: number) => (Math.max(ms, 100) / 1000).toFixed(1);
const list = (xs: string[]) => xs.join(", ");

const notOpenedSaw = (ko: boolean) => (ko ? "페이지가 열리지 않아 확인하지 못했어요." : "The page did not open, so we could not check.");
const headCutSaw = (ko: boolean) => (ko ? "페이지 앞 500KB 안에서 <head>가 끝나지 않아 끝까지 보지 못했어요." : "The <head> did not end within the first 500 KB, so we could not see all of it.");

/** 본 사실(saw)과 고치는 법(fix), 그리고 AI에게 붙여 넣을 말에 들어갈 조각(ask) */
function describe(lang: Lang, item: CheckItem, base: string): { saw: string; fix?: string; ask?: string } {
  const ko = lang === "ko";
  const f = item.facts;
  if (item.state === "na" && (f as { platform?: boolean }).platform)
    return item.key === "meta"
      ? { saw: ko ? "남의 플랫폼 주소라 보지 않았어요. 프로젝트의 About·설명 칸을 채우세요." : "A page on someone else's platform, so we did not check. Fill in the project's About or description field." }
      : { saw: ko ? "남의 플랫폼 주소라 보지 않았어요." : "A page on someone else's platform, so we did not check." };
  switch (item.key) {
    case "noindex": {
      const x = f as CheckFacts["noindex"];
      if (item.state === "na") return { saw: x.headCut ? headCutSaw(ko) : notOpenedSaw(ko) };
      if (item.state === "ok") return { saw: ko ? "noindex·nosnippet 표시가 없어요(페이지와 응답 머리글 X-Robots-Tag 모두)." : "No noindex or nosnippet, in the page or the X-Robots-Tag header." };
      const found = x.found ?? [];
      const where = (x.where ?? []).map((w) => (w === "meta" ? (ko ? "meta robots 태그" : "the meta robots tag") : ko ? "응답 머리글 X-Robots-Tag" : "the X-Robots-Tag header")).join(ko ? "와 " : " and ");
      const what = found.includes("noindex") ? (ko ? "어느 검색에도 들어가지 않아요. 만들 때 넣고 잊은 경우가 많아요." : "No search engine will list it. It is often left over from development.") : ko ? "검색과 AI 답이 내용을 인용하지 못해요." : "Search and AI answers cannot quote it.";
      const clash = x.searchBlocked ? (ko ? " 게다가 robots.txt가 검색 로봇을 막고 있어서, 검색 로봇은 이 표시를 읽지도 못해요. 둘 중 하나만 쓰세요." : " robots.txt also blocks search crawlers, so they cannot even read this tag. Use one or the other.") : "";
      const tags = found.join(", ");
      return {
        saw: (ko ? `${where}에 ${tags}가 있어요. ${what}` : `${where.replace(/^./, (c) => c.toUpperCase())} says ${tags}. ${what}`) + clash,
        fix: ko ? `검색에 나오길 원하면 ${tags}를 지우세요(meta robots 태그와 서버의 X-Robots-Tag 머리글 모두).` : `If you want to be found, remove ${tags} (from the meta robots tag and the server's X-Robots-Tag header).`,
        ask: ko ? `페이지에 ${tags}가 있어요(${where}). 지워 줘` : `the page has ${tags} (${where}); remove it`,
      };
    }
    case "canonical": {
      const x = f as CheckFacts["canonical"];
      if (item.state === "na") return { saw: notOpenedSaw(ko) };
      if (item.state === "ok") return { saw: x.none ? (ko ? "대표 주소(canonical) 표시가 없어요. 이 주소가 그대로 쓰여요." : "No canonical link, so this address is used as is.") : ko ? "대표 주소(canonical)가 이 페이지를 가리켜요." : "The canonical link points to this page." };
      return {
        saw: ko ? `대표 주소(canonical)가 ${x.href} 를 가리켜요. 검색 엔진은 그 주소를 대신 올릴 수 있어요.` : `The canonical link points to ${x.href}. Search engines may list that address instead.`,
        fix: ko ? "canonical을 지금 이 페이지 주소로 바꾸세요. 그 주소가 맞다면 그 주소를 점검하세요." : "Point the canonical link at this page's address. If that other address is the right one, check that one instead.",
        ask: ko ? `canonical이 ${x.href} 를 가리켜요. 지금 주소로 바꿔 줘` : `the canonical link points to ${x.href}; point it at the current address`,
      };
    }
    case "opens": {
      const x = f as CheckFacts["opens"];
      if (item.state === "ok") {
        const t = x.ms !== undefined && x.ms < 100 ? (ko ? "0.1초 안에" : "in under 0.1 s") : ko ? `${sec(x.ms ?? 0)}초 만에` : `in ${sec(x.ms ?? 0)} s`;
        return { saw: ko ? `${t} 정상(${x.status})으로 열렸어요.` : `Opened with status ${x.status} ${t}.` };
      }
      const why = {
        timeout: ko ? "8초 안에 답이 없었어요." : "No answer within 8 seconds.",
        network: ko ? "연결할 수 없었어요(주소가 없거나 서버가 꺼져 있어요)." : "Could not connect (the name does not exist or the server is down).",
        redirect: ko ? "공개 https 주소가 아닌 곳으로 넘겨주거나, 넘겨주기가 너무 많아요." : "It redirects to an address that is not a public https page, or redirects too many times.",
        refused: ko ? `사이트가 우리 요청을 거절했어요(${x.status}). 모르는 로봇을 막는 사이트는 AI 로봇도 막는 경우가 많아요.` : `The site refused our request (${x.status}). Sites that block unknown crawlers often block AI crawlers too.`,
        error: ko ? `오류(${x.status})로 답했어요.` : `It answered with an error (${x.status}).`,
        not_html: ko ? `HTML 페이지가 아니에요(${x.type}).` : `It is not an HTML page (${x.type}).`,
        challenge: ko ? `사람 확인 화면(Cloudflare 챌린지)이 나와요(${x.status}). 로봇은 그 뒤의 글을 읽지 못해요.` : `It shows a human check (Cloudflare challenge, ${x.status}). Crawlers cannot read past it.`,
      }[x.reason ?? "error"];
      return {
        saw: why,
        fix: x.reason === "refused" || x.reason === "challenge" ? (ko ? "봇 차단·방화벽 설정(예: Cloudflare 봇 설정)에서 검색·AI 로봇을 통과시키세요." : "Let search and AI crawlers through in your bot protection or firewall settings (for example Cloudflare's bot settings).") : ko ? "로그인 없이 누구나 열 수 있는 공개 페이지로 만드세요." : "Make it a public page anyone can open without a login.",
        ask: ko ? `페이지가 로봇에게 열리지 않아요(${why}). 누구나 열 수 있게 해 줘` : `the page does not open for crawlers (${why}); make it publicly reachable`,
      };
    }
    case "robots": {
      const x = f as CheckFacts["robots"];
      if (item.state === "na") return { saw: ko ? "robots.txt를 읽지 못했어요(서버 오류나 시간 초과)." : "Could not read robots.txt (server error or timeout)." };
      if (x.missing) return { saw: ko ? "robots.txt가 없어요. 아무것도 막지 않는다는 뜻이에요." : "There is no robots.txt, so nothing is blocked." };
      const train = x.training?.length ? (ko ? ` 학습용 로봇(${list(x.training)})은 막혀 있지만, AI 답·검색에는 영향이 없어요.` : ` Training crawlers (${list(x.training)}) are blocked; that does not affect AI answers or search.`) : "";
      if (item.state === "ok") return { saw: (ko ? "robots.txt가 AI 답·검색 로봇을 모두 허용해요." : "robots.txt allows all the AI answer and search crawlers.") + train };
      const b = list(x.blocked ?? []);
      return {
        saw: (ko ? `robots.txt가 이 로봇을 막아요: ${b}.` : `robots.txt blocks: ${b}.`) + train,
        fix: ko ? `robots.txt에서 ${b}의 Disallow를 지우세요.` : `Remove the Disallow rules for ${b} in robots.txt.`,
        ask: ko ? `robots.txt가 ${b}를 막아요. 허용해 줘` : `robots.txt blocks ${b}; allow them`,
      };
    }
    case "text": {
      const x = f as CheckFacts["text"];
      if (item.state === "na") return { saw: notOpenedSaw(ko) };
      if (item.state === "ok") return { saw: ko ? `HTML에 보이는 글이 ${x.chars}자 있어요.` : `The HTML has ${x.chars} characters of visible text.` };
      const sample = x.sample ? (ko ? `(「${x.sample}」)` : ` (“${x.sample}”)`) : "";
      return {
        saw: ko ? `HTML에 보이는 글이 ${x.chars}자뿐이에요${sample}. ${TEXT_MIN}자는 넘어야 해요.` : `The HTML has only ${x.chars} characters of visible text${sample}. It needs at least ${TEXT_MIN}.`,
        fix: ko ? "첫 화면을 HTML에 미리 넣으세요(미리 그리기, 정적 생성, 서버에서 그리기)." : "Render the first screen into the HTML (pre-rendering, static generation or server rendering).",
        ask: ko ? "첫 화면 글이 자바스크립트가 돌아야만 보여요. HTML에 미리 들어가게 해 줘" : "the first-screen text only appears after JavaScript runs, so render it into the HTML",
      };
    }
    case "meta": {
      const x = f as CheckFacts["meta"];
      if (item.state === "na") return { saw: notOpenedSaw(ko) };
      const t = x.title ? (ko ? `제목: 「${x.title}」(${[...x.title].length}자).` : `Title: “${x.title}” (${[...x.title].length} characters).`) : ko ? "제목이 없어요." : "No title.";
      const n = x.descLen ?? 0;
      const d = n === 0 ? (ko ? " 설명이 없어요." : " No description.") : ko ? ` 설명 ${n}자.` : ` Description: ${n} characters.`;
      if (item.state === "ok")
        return n > DESC_MAX
          ? {
              saw: t + d,
              fix: ko
                ? `설명이 ${DESC_MAX}자를 넘어서 검색 결과에서는 뒷부분이 잘릴 수 있어요. 무엇을 하는지, 누구용인지를 앞에 두세요. AI는 끝까지 읽어요.`
                : `Over ${DESC_MAX} characters, search results may cut off the end. Put what it does and for whom first. AI assistants read all of it.`,
            }
          : { saw: t + d };
      const parts: string[] = [];
      if (!x.title) parts.push(ko ? "<title>이 없어요" : "there is no <title>");
      if (n === 0) parts.push(ko ? "meta description이 없어요" : "there is no meta description");
      else if (n < DESC_MIN) parts.push(ko ? `meta description이 ${n}자로 짧아요` : `the meta description is only ${n} characters`);
      // 왜 안 됐는지를 본 사실에 적는다(12/12: 「설명 234자.」만 보여서 무엇이 문제인지 몰랐음)
      const why = parts.length ? (ko ? ` ${parts.join(", ")}.` : ` ${parts.join("; ").replace(/^./, (c) => c.toUpperCase())}.`) : "";
      return {
        saw: t + why,
        fix: ko ? `무엇을 하는지, 누구용인지, 가격을 담아 ${DESC_MIN}–${DESC_MAX}자 설명을 넣으세요.` : `Write a ${DESC_MIN}–${DESC_MAX} character description: what it does, for whom, the price.`,
        ask: ko ? `${parts.join(", ")}. 무엇을 하는지·누구용인지·가격을 담아 ${DESC_MIN}–${DESC_MAX}자로 써 줘` : `${parts.join("; ")}: write a ${DESC_MIN}–${DESC_MAX} character one with what it does, for whom and the price`,
      };
    }
    case "jsonld": {
      const x = f as CheckFacts["jsonld"];
      if (item.state === "na") return { saw: notOpenedSaw(ko) };
      if (item.state === "ok") {
        const miss = x.missing?.length ? (ko ? ` 빠진 항목: ${list(x.missing)}.` : ` Missing: ${list(x.missing)}.`) : "";
        return { saw: (ko ? `${x.type} 표시가 있어요.` : `Found a ${x.type} block.`) + miss };
      }
      return {
        saw: ko ? "SoftwareApplication 표시가 없어요." : "No SoftwareApplication block found.",
        fix: ko ? "name, description, offers(가격), operatingSystem을 담아 넣으세요." : "Add one with name, description, offers (price) and operatingSystem.",
        ask: ko ? "SoftwareApplication JSON-LD(이름, 설명, 가격, 지원 OS)가 없어요. 넣어 줘" : "there is no SoftwareApplication JSON-LD (name, description, price, operating systems); add it",
      };
    }
    case "sitemap": {
      const x = f as CheckFacts["sitemap"];
      const path = x.url ? new URL(x.url).pathname : "/sitemap.xml";
      const n = (x.count ?? 0).toLocaleString("en-US");
      if (item.state === "ok") return { saw: ko ? `${path}에 이 주소가 있어요(주소 ${n}개 중).` : `${path} lists this address (among ${n}).` };
      if (item.state === "na") {
        if (x.index) return { saw: ko ? `${path}가 사이트맵 ${n}개를 묶은 목록이에요. 한 번에 다 열면 느려져서 이 주소가 들어 있는지는 확인하지 못했어요.` : `${path} is an index of ${n} sitemaps. Opening them all would be slow, so we did not check whether this address is in one.` };
        if (x.gz) return { saw: ko ? `${path}가 압축 파일(.gz)이라 열지 않았어요.` : `${path} is compressed (.gz), so we did not open it.` };
        return { saw: ko ? `${path}가 1MB를 넘어 앞부분만 읽었는데, 거기에는 이 주소가 없었어요.` : `${path} is over 1 MB; this address was not in the part we read.` };
      }
      if (x.count !== undefined)
        return {
          saw: ko ? `${path}에 주소 ${n}개가 있지만 이 주소는 없어요.` : `${path} lists ${n} addresses, but not this one.`,
          fix: ko ? "사이트맵에 이 페이지 주소(넘겨주기 뒤 최종 주소)를 넣으세요." : "Add this page's address (the final one, after redirects) to the sitemap.",
          ask: ko ? "사이트맵에 이 페이지 주소가 없어요. 넣어 줘" : "the sitemap does not list this page; add it",
        };
      return {
        saw: ko ? `${path}에서 사이트맵을 찾지 못했고, robots.txt에도 적혀 있지 않아요.` : `No sitemap at ${path}, and none named in robots.txt.`,
        fix: ko ? "/sitemap.xml을 만들고 robots.txt에 Sitemap: 줄로 적으세요." : "Add /sitemap.xml and name it in robots.txt with a Sitemap: line.",
        ask: ko ? "사이트맵이 없어요. /sitemap.xml을 만들고 robots.txt에 적어 줘" : "there is no sitemap; add /sitemap.xml and name it in robots.txt",
      };
    }
    case "listed": {
      const x = f as CheckFacts["listed"];
      if (item.state === "ok") return { saw: ko ? `「${x.name}」로 올라 있어요.` : `Listed as “${x.name}”.` };
      return { saw: ko ? "아직 목록에 없어요." : "Not listed yet.", ask: `${base}/docs/agents` };
    }
  }
}

/** 안 된 것만 모은 붙여 넣을 말. 고칠 게 없고 이미 올라 있으면 null */
export function askSentence(lang: Lang, result: FindCheckResult, base: string): string | null {
  const ko = lang === "ko";
  const parts = result.items.map((i) => (i.state === "no" ? describe(lang, i, base).ask : undefined));
  const li = result.items.findIndex((i) => i.key === "listed");
  const listAsk = parts[li];
  const fixes = parts.filter((s, n): s is string => !!s && n !== li);
  const where = `${base.replace(/^https:\/\//, "")}${pathFor(lang, CHECK_PATH)}`;
  if (!fixes.length && !listAsk) return null;
  if (!fixes.length) return ko ? `이 도구를 MakerIndex에 올려 줘. ${listAsk} 를 읽고 그대로 해.` : `List this tool on MakerIndex. Read ${listAsk} and follow it.`;
  const nums = fixes.map((s, i) => `(${i + 1}) ${s}`);
  if (ko) return `${where} 점검에서 안 된 것을 고쳐 줘: ${nums.join(". ")}.${listAsk ? ` 다 고치면 ${listAsk} 를 읽고 MakerIndex에 올려 줘.` : ""}`;
  return `My page failed these checks on ${where}: ${nums.join("; ")}. Fix them${listAsk ? `, then read ${listAsk} and list the tool on MakerIndex` : ""}.`;
}

export function findCheckPage(o: { lang: Lang; baseUrl: string; input?: string; result?: FindCheckResult; error?: CheckError }) {
  const x = TEXT[o.lang];
  const lang = o.lang;
  const url = `${o.baseUrl}${pathFor(lang, CHECK_PATH)}`;
  const r = o.result;
  const ask = r ? askSentence(lang, r, o.baseUrl) : null;
  const listed = r?.items.find((i) => i.key === "listed")?.state === "ok";
  const segs = r ? r.items.map((i) => html`<span class="${i.state}"></span>`) : [];
  // 「지금 올리기」: 점검한 주소를 채운 올리기 화면(/submit?url=…, 사람이 눌러야 진행)
  const publishHref = r ? `${pathFor(lang, "/submit")}?url=${encodeURIComponent(r.url)}` : "";
  const host = r ? new URL(r.url).hostname.replace(/^www./, "") : "";

  // 고친 뒤 언제 반영되나 + 기다리지 않는 길, 검색에서 직접 확인(판정 없음, 새 탭), 참고(개수 밖)
  const target = r ? (r.platform ? (() => { const u = new URL(r.url); return `${u.hostname.replace(/^www\./, "")}${u.pathname.replace(/\/+$/, "")}`; })() : host) : "";
  const engines: [string, (q: string) => string][] = [
    ["Google", (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`],
    ["Bing", (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}`],
    ["Brave", (q) => `https://search.brave.com/search?q=${encodeURIComponent(q)}`],
  ];
  const engLinks = (q: string) => html`<div class="fc-eng">${engines.map(([n, u]) => html`<a href="${u(q)}" target="_blank" rel="noopener">${n}: ${q} <span aria-hidden="true">↗</span></a>`)}</div>`;
  const refs: [string, string][] = !r || r.platform
    ? []
    : [
        ...(r.refs.cloudflare ? [x.ref.cf as [string, string]] : []),
        ...(r.refs.cards.length ? r.refs.cards.map((p) => x.ref.cardYes(p) as [string, string]) : [x.ref.cardNo as [string, string]]),
        ...(r.refs.registry ? [(r.refs.registry.length ? x.ref.regYes(r.refs.registry.map((g) => g.name).join(", ")) : x.ref.regNo) as [string, string]] : []),
      ];
  const afterChecks = r
    ? html`<section class="fc-when" aria-labelledby="h-when">
<h2 id="h-when">${x.whenH}</h2>
<p>${x.whenP}</p>
${x.whens.map(([w, h, t]) => html`<div class="fc-ref"><span class="fc-tag fc-tag-w">${w}</span><div><strong>${h}</strong><div class="fc-saw">${t}</div></div></div>`)}
<div class="fc-fast">
<div class="fc-fast-h"><span class="fc-fast-tag">${x.fastTag}</span><strong>${listed ? x.fastListedH : x.fastH}</strong></div>
<p>${listed ? x.fastListedP : x.fastP}</p>
${listed ? "" : html`<div class="fc-go"><a class="btn btn-pink" href="${publishHref}">${x.fastBtn}</a><span class="small mut">${x.liNote}</span></div>`}
</div>
</section>
<section class="fc-card" aria-labelledby="h-eng">
<h2 id="h-eng">${x.engH}</h2>
<p>${x.engP}</p>
<p class="small mut">${x.engTab}</p>
<div class="small mut fc-eng-h">${x.engSite}</div>
${engLinks(`site:${target}`)}
${r.name ? html`<div class="small mut fc-eng-h">${x.engName}</div>${engLinks(`"${r.name}"`)}` : ""}
<p class="fc-fix">${x.engOwn[0]}<a href="https://search.google.com/search-console" target="_blank" rel="noopener">${x.engOwn[1]} <span aria-hidden="true">↗</span></a>${x.engOwn[2]}<a href="https://www.bing.com/webmasters" target="_blank" rel="noopener">${x.engOwn[3]} <span aria-hidden="true">↗</span></a>${x.engOwn[4]}<br>${x.engBrave[0]}<a href="https://search.brave.com/submit-url" target="_blank" rel="noopener">${x.engBrave[1]} <span aria-hidden="true">↗</span></a>${x.engBrave[2]}</p>
</section>
${
  refs.length
    ? html`<section class="fc-card" aria-labelledby="h-ref">
<h2 id="h-ref">${x.refH} <span class="small mut" style="font-weight:400">${x.refNote}</span></h2>
${refs.map(([h, t]) => html`<div class="fc-ref"><span class="fc-tag">${x.refTag}</span><div><strong>${h}</strong><div class="fc-saw">${t}</div></div></div>`)}
</section>`
    : ""
}`
    : "";

  const checks: HtmlEscapedString | Promise<HtmlEscapedString> = r
    ? html`<div class="fc-box">${r.items.map((i) => {
        const d = describe(lang, i, o.baseUrl);
        const [h] = HEAD[lang][i.key];
        const link = i.key === "listed" && i.state === "ok" ? html` <a href="${pathFor(lang, `/tools/${(i.facts as CheckFacts["listed"]).slug}`)}">${lang === "ko" ? "보기" : "View"}</a>` : "";
        return html`<div class="fc-chk"><span class="fc-chip ${i.state}">${x.chip[i.state]}</span><div class="fc-body"><strong>${h}</strong><div class="fc-saw">${d.saw}${link}</div>${d.fix ? html`<div class="fc-fix">${d.fix}</div>` : ""}</div></div>`;
      })}</div>`
    : html`<div class="fc-box">${(Object.keys(HEAD[lang]) as CheckKey[]).map((k, n) => {
        const [h, why] = HEAD[lang][k];
        return html`<div class="fc-chk"><span class="fc-chip na">${n + 1}</span><div class="fc-body"><strong>${h}</strong><div class="fc-saw">${why}</div></div></div>`;
      })}</div>`;

  const body = html`<article class="doc research guide fc">
<p class="small mut" style="margin:0 0 10px"><a class="mut" href="${pathFor(lang, "/makers")}">${x.crumb}</a> · ${x.free}</p>
<h1>${x.title}</h1>
<p class="dek">${x.dek}</p>

<section class="ans fc-in" aria-labelledby="h-in">
<h2 id="h-in">${x.inH}</h2>
<form method="post" action="${pathFor(lang, CHECK_PATH)}" class="fc-form">
<input type="text" name="url" inputmode="url" autocomplete="url" spellcheck="false" required maxlength="2000" placeholder="https://" value="${o.input ?? ""}" aria-labelledby="h-in"${o.error ? html` aria-describedby="fc-err"` : ""}>
<button class="btn btn-navy" type="submit">${x.inBtn}</button>
</form>
${o.error ? html`<p class="err" id="fc-err" role="alert">${x.errors[o.error]}</p>` : ""}
<p class="small mut" style="margin:0">${x.inNote}</p>
</section>

${
  r
    ? html`<section aria-labelledby="h-res" class="fc-res">
<p class="small mut" style="margin:0">${x.resFor} <span class="mono">${r.url}</span> · ${x.resWhen}</p>
<h2 id="h-res">${x.resH(r.passed, r.unknown)}</h2>
<div class="fc-seg" aria-hidden="true">${segs}</div>
<p class="small mut">${x.resNote}</p>
${r.platform ? html`<div class="fc-plat">${x.platNote}</div>` : ""}
${checks}
</section>
${afterChecks}
${
  ask
    ? html`<section class="card-dark" aria-labelledby="h-ask">
<h2 id="h-ask" style="margin-top:0">${x.askH}</h2>
<p style="margin:0 0 12px">${x.askP}</p>
<div class="askq">${ask}</div>
<div class="acts-row" style="align-items:center;margin-top:14px"><button class="btn btn-pink" type="button" data-copy="${ask}" data-copied="${x.copied}">${x.copy}</button></div>
</section>`
    : ""
}
${
  listed
    ? ""
    : html`<section class="fc-list" aria-labelledby="h-list">
<h2 id="h-list">${x.listH}</h2>
<p>${x.listP}</p>
<div class="fc-ways">
<div class="fc-way">
<h3><span class="n p">1</span>${x.w1H}</h3>
<p>${x.w1P}</p>
<p class="small mut">${x.w1Time}</p>
<div><a class="btn btn-pink" href="${publishHref}">${x.w1Btn(host)}</a></div>
</div>
<div class="fc-way">
<h3><span class="n">2</span>${x.w2H}</h3>
<p>${x.w2P}</p>
<ul>${x.w2Good.map((g) => html`<li>${g}</li>`)}</ul>
<p class="small mut">${x.w2Time}</p>
<div class="q">${x.w2Q(o.baseUrl)}</div>
<div><button class="btn" type="button" data-copy="${x.w2Q(o.baseUrl)}" data-copied="${x.copied}">${x.copy}</button></div>
</div>
</div>
<p class="small" style="margin:14px 0 0"><a href="${pathFor(lang, LAUNCH_PATH)}">${x.listMore}</a></p>
</section>`
}`
    : html`<h2>${x.seesH}</h2>
<p>${x.seesP}</p>
${checks}`
}

<h2>${x.notH}</h2>
<p>${x.notP}</p>
<ul>${x.not.map((s) => html`<li>${s}</li>`)}<li>${x.notResearch[0]}<a href="${pathFor(lang, RESEARCH_PATH)}">${x.notResearch[1]}</a>${x.notResearch[2]}</li></ul>

<h2>${x.faqH}</h2>
${x.faq.map(([q, a]) => html`<div class="qa"><h3>${q}</h3><p>${a}</p></div>`)}

<p class="small mut" style="margin-top:28px">${x.disclose}</p>
</article>`;

  return page({
    lang,
    path: CHECK_PATH,
    baseUrl: o.baseUrl,
    title: `${x.title} · MakerIndex`,
    description: x.desc,
    nav: "makers",
    body,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebApplication",
          name: x.title,
          description: x.desc,
          url,
          applicationCategory: "DeveloperApplication",
          operatingSystem: "Any (web browser)",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          inLanguage: lang,
          provider: { "@type": "Organization", name: "MakerIndex", url: o.baseUrl },
        },
        {
          "@type": "FAQPage",
          mainEntity: x.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
        },
      ],
    },
  });
}
