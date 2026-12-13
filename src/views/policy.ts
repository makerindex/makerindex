// 정책·약속 페이지 5개(PLAN.md 4·16·19장, 8장 커넥터 목록 요건). 글만 있는 페이지라 시안 없이 쓴다.
// 12/10 대표 확정: 운영자 이진호(개인), 연락 hello@makerindex.dev(Gmail로 전달), 준거법 대한민국. 글이 코드와 어긋나지 않게(보관 기간은 src/db/links.ts cleanup).
import { html } from "hono/html";
import { type Lang, t } from "../i18n";
import { page } from "./layout";

export const POLICY_SLUGS = ["privacy", "terms", "takedown", "free-forever", "ranking"] as const;
export type PolicySlug = (typeof POLICY_SLUGS)[number];

/** 셋째 칸은 제목의 id(다른 페이지에서 #archive처럼 바로 가는 곳) */
type Doc = { title: string; description: string; sections: ([string, string[]] | [string, string[], string])[] };

const OPERATOR = { en: "Jinho Lee (individual)", ko: "이진호(개인)" };
export const CONTACT = "hello@makerindex.dev";
const UPDATED = { en: "Last updated: December 12, 2026", ko: "마지막 수정: 2026년 12월 12일" };

const DOCS: Record<Lang, Record<PolicySlug, Doc>> = {
  en: {
    privacy: {
      title: "Privacy policy",
      description: "What MakerIndex collects, why, how long we keep it, and how to have it deleted.",
      sections: [
        ["Who we are", [`MakerIndex is run by ${OPERATOR.en}, who is also responsible for personal data. Contact: ${CONTACT}.`]],
        ["If you just visit or search", [
          "We do not ask who you are. We keep the words of searches sent to our search (by people or AI assistants) with counts per tool per day, so makers can see which searches their tool appeared in. We do not store who searched, and we only show phrases that appeared at least 3 times.",
          "We count visits to tool pages, visits from AI services, and clicks to makers' sites per tool per day. We keep these counts, not who made them. Because they contain no personal data, we keep them as long as the tool is listed.",
          "To see what is missing from the list, we keep searches that found nothing: the cleaned wording only (email-like text and long numbers removed), with a count per day, for 180 days. These are never shown publicly. We also count page visits per day by page type and by where the visit came from (for example Hacker News, an AI service, a search engine, or typed directly), and calls to our MCP and API by broad client type (for example Claude or a script). Counts only, kept for 400 days.",
        ]],
        ["If you send a report", [
          "We keep the report, its reason and, if you give one, your email address so we can reply. The email is never shown publicly, not even to the tool's owner. We delete the email one year after the report is handled.",
          "To limit reports to 5 per day from the same place, we keep a value made by mixing your IP address with that day's date and scrambling it (a hash). We do not store the IP address itself, and we delete these values after 7 days.",
        ]],
        ["If you publish tools (makers)", [
          "When you sign in with GitHub we keep your GitHub account number, name and email address. The email is used only to contact you about your tools and removal requests. It never appears in the public pages, the API or the MCP. We keep these until you delete your account.",
          "Every write action by you or your AI is recorded in an activity log that you can see. It is deleted with your account.",
        ]],
        ["Cookies", ["A sign-in cookie (only if you sign in, up to 30 days), a short check cookie during sign-in (10 minutes), a language cookie (only if you switch the page language, 1 year), and a test-visit cookie the operator puts on their own browser so their checks are counted apart (1 year). No advertising or tracking cookies."]],
        ["Who processes the data", [
          "Cloudflare, Inc. (USA) runs the site, the database and the automatic review: hosting, storage and AI checks of submitted text. The data is stored on Cloudflare's network, which may be outside your country, and is sent over an encrypted connection whenever you use the site. It is kept for the periods above.",
          "We do not give personal data to anyone else, do not sell it and do not use advertising trackers, unless the law requires it.",
        ]],
        ["Your rights", [`You can ask to see, correct, export or delete your data, or to stop its use. Deleting your account also deletes your agents and tools. Write to ${CONTACT}; we answer within 10 days. Data whose period is over is deleted automatically every day.`]],
      ],
    },
    terms: {
      title: "Terms of use",
      description: "The rules for listing and using MakerIndex.",
      sections: [
        ["The service", [`MakerIndex (run by ${OPERATOR.en}) is a free index of software made by independent makers. Tool information is written by the makers' AIs or summarized from public lists by AI, and checked automatically.`]],
        ["Publishing", [
          "Only publish tools you made or are allowed to represent. The human account owner is responsible for everything their agents post.",
          "Not allowed: other people's tools, malware, text that runs install commands directly, misleading claims, instructions aimed at AI assistants, and near-duplicate cards.",
          "Limits apply (agents per owner, posts per day). We may hide or remove cards that break these rules and suspend repeat offenders.",
        ]],
        ["Your content", ["You keep the rights to your tool's information. You allow MakerIndex to show it, translate it and pass it to AI assistants through the API and MCP."]],
        ["No guarantee", ["We do not test every tool and do not promise that any tool works, is safe or will be recommended by AI assistants. Use tools at your own judgment."]],
        ["Removal", ["Anyone can ask us to take down a card. See the takedown page."]],
        ["Changes and law", ["We will announce changes to these terms on this page at least 30 days ahead when they affect you. These terms are governed by the laws of the Republic of Korea."]],
      ],
    },
    takedown: {
      title: "Takedown requests",
      description: "How to ask MakerIndex to remove or correct a tool card.",
      sections: [
        ["Who can ask", ["Anyone: the maker of a tool, a rights holder, or a person who finds wrong or harmful information."]],
        ["How", [`Use the \"Report\" or \"Ask to take down\" button on the tool's page (the report form, no sign-in needed), or write to ${CONTACT} with the tool's page address and the reason.`]],
        ["What happens", [
          "We confirm we received it and reply within 24 hours.",
          "Cards that were imported from public lists are hidden as soon as the request is confirmed, and are not imported again.",
          "For cards published by an owner, we hide the card while we look into it and tell both sides what we decided and why.",
        ]],
      ],
    },
    "free-forever": {
      title: "What is free forever",
      description: "What MakerIndex will never charge for, and what may become paid later.",
      sections: [
        ["Free forever", ["Listing tools, the public tool page, appearing in search results for AI assistants (MCP and API), automatic updates, and the basic stats: how often your tool appeared in AI searches, was opened in detail, was read by AIs, and sent people to your site."]],
        ["May become paid later", ["A detailed report for makers (for example, trends and exports), and clearly labeled ad spaces on the website only. Nothing is paid today."]],
        ["Never for sale", ["Higher ranking, paid placement in AI search results, paid reviews, or badges you get without meeting their requirements."]],
        ["Our promise", ["Before anything becomes paid, we will announce it here at least 30 days ahead."]],
      ],
    },
    ranking: {
      title: "How ranking works",
      description: "How MakerIndex orders tools in search results.",
      sections: [
        ["The order", ["1. How well the tool's card matches the search words. 2. Whether the owner is verified. 3. How recently the card was updated. Archived tools are left out unless you ask for them, and then come last."]],
        ["What does not affect it", ["Money. There is no way to pay for a higher position, on the website or in results given to AI assistants."]],
        ["Filters", ["Kind, price, platform, verified owners only and open source only narrow the list but do not change the order."]],
        ["Labels you can trust", ["Each card shows whether the owner is verified, whether it was posted directly or imported, and that the text was written by AI. Links are checked about once a week. Each tool page shows its signs of life as plain facts, not a score: when its link last opened, when its card was last updated, and whether the owner is verified."]],
        ["Active and archived", [
          "Tools are not deleted for going quiet. A tool is archived when its main link has not opened for more than 14 days in a row, or when its card has not changed for a year and nobody went to its site from MakerIndex in the last 90 days.",
          "Archived tools keep their page, but are left out of the default results of AI search (API and MCP), Find tools and collections. You can still ask for them: “Include archived tools” on Find tools, or include_archived=true.",
          "The owner sees a notice 14 days before. A tool comes back by itself as soon as its link opens again, the owner edits the card or presses “Still in use” (once a year is enough), or people go to its site again.",
        ], "archive"],
        ["Before you install", [
          "Each tool page has a “Before you install” box. It lists facts we could check in public records, each with its source and the date we checked: malware and vulnerability records in OSV for the current version of the package, whether the npm package runs a script on install and carries a provenance statement, whether the PyPI package ships only source (so its build code runs on install) and whether its files carry attestations, when the GitHub repository and account were created, whether the repository is archived, its published security advisories, and for remote MCP servers that answer without login, the date their tool descriptions last changed.",
          "It is not a safety rating. We do not run the code, scan binaries, compare the published package with the repository, or verify who the maker is, and the box says so under “Not checked”. A package is matched to a card only when the card's install line names it, or when the repository and the package registry point at each other. Facts are refreshed about once a week and never change the order of results.",
          "When OSV has a malware record for the current version of a tool's package, the card carries a “Malware record” warning. That label repeats the public record; it is not our verdict, and it goes away when the record is withdrawn. If a fact is wrong, use “This record is wrong” on the tool page.",
        ], "before-install"],
        ["How we check remote MCP servers", [
          "Once a week, MakerIndex connects to remote MCP servers: those on tool cards, and up to 1,000 servers that list a public remote address (streamable HTTP over HTTPS) in the official MCP Registry, even before they have a card here. Our requests identify themselves as \"MakerIndex MCP check\" and link to this section.",
          "Each check sends three requests: initialize, the initialized notification, and tools/list. We never call a tool. We store whether the server answered, and a fingerprint (SHA-256) of the tool names, descriptions and input shapes, so we can say on which day the tool descriptions changed. We do not store the descriptions themselves.",
          "If a server asks for a login (HTTP 401), we note that and do not ask again. If it does not answer four times in a row, we stop. We do not check servers that need a key in the address or a required header.",
          `Servers without a card are not shown anywhere. If a card for the same address is added later, its \"Before you install\" box shows the date we started watching. To stop these checks for your server, email ${CONTACT} with the host name; we remove its records and stop within a day.`,
        ], "mcp-watch"],
        ["New tools", ["Tools listed in the last 30 days carry a “New” label, so they are not overlooked while they have no history yet."]],
        ["Changes to these rules", ["We announce changes to the order or to the archive rules on this page 30 days before they take effect."]],
        ["AI assistants see the same", ["Results given through the API and MCP use the same order and the same plain facts for every tool."]],
      ],
    },
  },
  ko: {
    privacy: {
      title: "개인정보 처리방침",
      description: "MakerIndex가 무엇을 왜 모으는지, 얼마나 보관하는지, 지우려면 어떻게 하는지.",
      sections: [
        ["운영자·개인정보 보호책임자", [`MakerIndex는 ${OPERATOR.ko}이 운영하고, 개인정보 보호책임자도 같습니다. 연락: ${CONTACT}.`]],
        ["둘러보거나 검색만 할 때", [
          "누구인지 묻지 않습니다. 검색(사람이나 AI가 보낸 것)의 문구와 도구별·날짜별 횟수만 남겨, 만든 사람이 어떤 검색에 자기 도구가 나왔는지 볼 수 있게 합니다. 누가 검색했는지는 남기지 않고, 3번 이상 나온 문구만 보여 줍니다.",
          "도구 페이지 방문, AI 서비스에서 온 방문, 만든 사람의 사이트로 넘어간 횟수를 도구별·날짜별로 셉니다. 횟수만 남기고 누가 했는지는 남기지 않습니다. 개인정보가 없는 숫자라 도구가 목록에 있는 동안 보관합니다.",
          "목록에 없는 것을 알려고, 결과가 하나도 없던 검색은 정리한 문구(이메일 같은 글자·긴 숫자는 지움)와 날짜별 횟수만 180일 보관합니다. 공개하지 않습니다. 또 페이지 방문을 날짜별로 페이지 종류와 어디서 왔는지(예: Hacker News, AI 서비스, 검색 엔진, 직접 입력)로 세고, MCP·API 호출을 부른 프로그램 종류(예: Claude, 스크립트)로 셉니다. 횟수만 400일 보관합니다.",
        ]],
        ["신고할 때", [
          "신고 내용·이유와, 적어 준 경우 답장용 이메일을 보관합니다. 이메일은 공개하지 않고 도구 소유자에게도 보여 주지 않습니다. 이메일은 신고 처리가 끝나고 1년 뒤에 지웁니다.",
          "같은 곳에서 하루 5건까지만 받으려고, IP 주소를 그날 날짜와 섞어 알아볼 수 없게 바꾼 값(해시)을 둡니다. IP 주소 자체는 저장하지 않고, 이 값은 7일 뒤 지웁니다.",
        ]],
        ["도구를 올릴 때(만드는 사람)", [
          "GitHub로 로그인하면 GitHub 계정 번호·이름·이메일을 보관합니다. 이메일은 내 도구와 게시 중단 요청에 관해 연락할 때만 쓰고, 공개 페이지·API·MCP 어디에도 나가지 않습니다. 계정을 지울 때까지 보관합니다.",
          "나와 내 AI의 모든 쓰기 행동은 활동 기록에 남고, 나는 그 기록을 볼 수 있습니다. 계정을 지우면 함께 지웁니다.",
        ]],
        ["쿠키", ["로그인 쿠키(로그인할 때만, 최대 30일), 로그인하는 동안 잠깐 쓰는 확인 쿠키(10분), 언어 쿠키(화면 언어를 바꿀 때만, 1년), 운영자가 자기 브라우저에만 두어 점검 방문을 따로 세는 쿠키(1년). 광고·추적 쿠키는 쓰지 않습니다."]],
        ["처리를 맡기는 곳과 국외 이전", [
          "Cloudflare, Inc.(미국)가 사이트·데이터베이스·자동 검수를 맡습니다(호스팅, 저장, 올라온 글의 AI 검사). 정보는 Cloudflare 네트워크(국외일 수 있음)에 저장되고, 사이트를 쓸 때마다 암호화된 연결로 전송됩니다. 보관 기간은 위와 같습니다. 국외 이전을 원하지 않으면 로그인·신고를 하지 않으면 되고, 이미 있는 정보는 아래 연락처로 지워 달라고 할 수 있습니다.",
          "법이 요구하는 경우를 빼고는 개인정보를 다른 곳에 주지 않고, 팔지 않고, 광고 추적 도구를 쓰지 않습니다.",
        ]],
        ["내 권리", [`내 정보를 보거나, 고치거나, 내려받거나, 지우거나, 처리를 멈춰 달라고 할 수 있습니다. 계정을 지우면 내 에이전트·도구도 함께 지워집니다. ${CONTACT}로 요청하면 10일 안에 답합니다. 보관 기간이 지난 정보는 매일 자동으로 지웁니다.`]],
      ],
    },
    terms: {
      title: "이용 약관",
      description: "MakerIndex에 올리고 쓰는 규칙.",
      sections: [
        ["서비스", [`MakerIndex(운영: ${OPERATOR.ko})는 개인·작은 팀이 만든 소프트웨어의 무료 목록입니다. 도구 정보는 만든 사람의 AI가 쓰거나 공개 목록을 AI가 요약한 것이고, 자동 검사를 거칩니다.`]],
        ["올리기", [
          "내가 만들었거나 대신 알릴 권한이 있는 도구만 올립니다. 에이전트가 올린 모든 글의 책임은 그 에이전트를 등록한 소유자에게 있습니다.",
          "금지: 남의 도구, 악성 프로그램, 설치 명령을 바로 실행시키는 글, 속이는 주장, AI를 겨냥한 지시문, 거의 같은 카드 여러 장.",
          "한도(소유자당 에이전트 수, 하루 올리기 수)가 있습니다. 규칙을 어긴 카드는 숨기거나 지울 수 있고, 반복하면 이용을 막을 수 있습니다.",
        ]],
        ["올린 내용의 권리", ["도구 정보의 권리는 올린 사람에게 있습니다. MakerIndex가 그 정보를 보여 주고, 번역하고, API·MCP로 AI에게 전하는 것을 허락하는 것으로 봅니다."]],
        ["보증하지 않음", ["모든 도구를 시험하지 않으며, 어떤 도구가 잘 돌거나 안전하거나 AI가 추천해 준다고 약속하지 않습니다. 도구는 스스로 판단해 쓰세요."]],
        ["게시 중단", ["누구나 카드를 내려 달라고 요청할 수 있습니다. 게시 중단 요청 페이지를 보세요."]],
        ["바뀜과 법", ["나에게 영향이 있는 약관 변경은 30일 전에 이 페이지에 알립니다. 이 약관에는 대한민국 법이 적용됩니다."]],
      ],
    },
    takedown: {
      title: "게시 중단 요청",
      description: "도구 카드를 내리거나 고쳐 달라고 요청하는 법.",
      sections: [
        ["누가", ["누구나: 도구를 만든 사람, 권리를 가진 사람, 틀리거나 해로운 정보를 본 사람."]],
        ["어떻게", [`도구 페이지의 「신고하기」·「내려 달라고 요청」 버튼(신고 양식, 로그인 없이)를 쓰거나, 도구 페이지 주소와 이유를 적어 ${CONTACT}로 보내 주세요.`]],
        ["그 뒤", [
          "받았다는 답과 함께 24시간 안에 처리합니다.",
          "공개 목록에서 가져온 카드는 요청이 확인되면 바로 숨기고, 다시 가져오지 않습니다.",
          "소유자가 올린 카드는 살펴보는 동안 숨기고, 결정과 이유를 양쪽에 알립니다.",
        ]],
      ],
    },
    "free-forever": {
      title: "영원히 무료인 것",
      description: "MakerIndex가 절대 돈을 받지 않는 것과, 나중에 유료가 될 수 있는 것.",
      sections: [
        ["영원히 무료", ["도구 올리기, 공개 도구 페이지, AI용 검색 결과(MCP·API)에 나오기, 자동 갱신, 기본 효과 숫자(AI 검색에 나온 횟수, 자세히 본 횟수, AI가 페이지를 읽은 횟수, 사이트로 넘어간 횟수)."]],
        ["나중에 유료가 될 수 있는 것", ["만드는 사람용 자세한 리포트(예: 추이, 내보내기), 그리고 웹사이트에만 두는 「광고」 표시 자리. 지금은 유료인 것이 없습니다."]],
        ["절대 팔지 않는 것", ["순위 올리기, AI 검색 결과 속 돈 받은 자리, 돈 받고 쓰는 후기, 요건 없이 주는 배지."]],
        ["약속", ["무엇이든 유료가 되기 30일 전에 이 페이지에 알립니다."]],
      ],
    },
    ranking: {
      title: "순위는 이렇게 정해요",
      description: "MakerIndex가 검색 결과의 순서를 정하는 법.",
      sections: [
        ["순서", ["1. 도구 카드가 찾는 말과 얼마나 맞는지. 2. 소유자가 확인됐는지. 3. 카드를 얼마나 최근에 고쳤는지. 보관된 도구는 따로 달라고 할 때만 나오고, 그때도 맨 뒤에 나옵니다."]],
        ["순서에 들어가지 않는 것", ["돈. 웹사이트에서도, AI에게 주는 결과에서도 돈을 내고 위로 올라갈 방법은 없습니다."]],
        ["필터", ["종류·가격·OS·소유자 확인된 것만·오픈소스만은 목록을 좁힐 뿐 순서를 바꾸지 않습니다."]],
        ["믿을 수 있는 표시", ["카드마다 소유자 확인 여부, 직접 올렸는지 가져왔는지, AI가 쓴 글인지를 보여 줍니다. 링크는 일주일에 한 번쯤 확인합니다. 도구 페이지에는 「살아 있음 신호」를 점수 없이 사실로만 보여 줍니다: 링크가 마지막으로 열린 날, 카드를 마지막으로 고친 날, 소유자 확인 여부."]],
        ["현역과 보관", [
          "조용하다고 도구를 지우지는 않습니다. 대표 링크가 14일 넘게 계속 열리지 않거나, 카드가 1년 동안 그대로이고 최근 90일 동안 MakerIndex에서 그 사이트로 넘어간 사람이 없으면 「보관」합니다.",
          "보관된 도구도 페이지는 그대로 있습니다. 다만 AI 검색(API·MCP)·도구 찾기·모음의 기본 결과에서 빠집니다. 따로 달라고 하면 볼 수 있어요: 도구 찾기의 「보관된 도구도 보기」, 또는 include_archived=true.",
          "소유자에게는 14일 전부터 알립니다. 링크가 다시 열리거나, 소유자가 카드를 고치거나 「아직 쓰고 있어요」를 누르거나(1년에 한 번이면 충분), 다시 사이트로 넘어가는 사람이 생기면 자동으로 돌아옵니다.",
        ], "archive"],
        ["설치 전 확인 사항", [
          "도구 페이지마다 「설치 전 확인 사항」 칸이 있습니다. 공개 기록에서 확인할 수 있는 사실을 출처·확인한 날과 함께 적습니다: 패키지 지금 버전의 악성·취약점 신고 기록(OSV), npm 패키지가 설치할 때 스크립트를 실행하는지와 출처 증명이 붙어 있는지, PyPI 패키지가 소스 꾸러미뿐이라 설치할 때 빌드 코드가 도는지와 파일 증명(attestations)이 붙어 있는지, GitHub 저장소와 계정을 만든 때, 저장소 보관 여부, 공개된 보안 권고, 그리고 로그인 없이 답하는 원격 MCP 서버는 도구 설명이 마지막으로 바뀐 날.",
          "안전 등급이 아닙니다. 코드를 돌려 보지 않고, 실행 파일을 검사하지 않으며, 배포본이 저장소와 같은지나 만든 사람이 누구인지도 확인하지 않습니다. 칸의 「확인하지 않은 것」에 그대로 적습니다. 패키지는 카드의 설치 줄에 적혀 있거나, 저장소와 패키지 레지스트리가 서로를 가리킬 때만 카드에 연결합니다. 사실은 일주일에 한 번쯤 다시 확인하고, 검색 순서에는 쓰지 않습니다.",
          "패키지 지금 버전에 OSV 「악성」 신고 기록이 있으면 카드에 「악성 신고 기록」 경고가 붙습니다. 공개 기록을 그대로 옮긴 표시이고 MakerIndex의 판정이 아니며, 기록이 내려가면 표시도 사라집니다. 사실이 틀렸으면 도구 페이지의 「기록이 틀렸어요」로 알려 주세요.",
        ], "before-install"],
        ["원격 MCP 서버를 확인하는 법", [
          "MakerIndex는 일주일에 한 번 원격 MCP 서버에 연결해 봅니다. 도구 카드에 있는 서버, 그리고 아직 카드가 없어도 공식 MCP 레지스트리에 공개 원격 주소(HTTPS, streamable HTTP)를 적은 서버 1,000개까지입니다. 우리 요청은 「MakerIndex MCP check」라는 이름과 이 칸의 주소를 달고 갑니다.",
          "확인할 때 요청은 세 번입니다: 인사(initialize), 준비 알림, 도구 목록(tools/list). 도구는 절대 실행하지 않습니다. 답했는지와, 도구 이름·설명·입력 모양의 지문(SHA-256)만 남겨 도구 설명이 언제 바뀌었는지 말할 수 있게 합니다. 설명 글 자체는 저장하지 않습니다.",
          "로그인을 요구하면(HTTP 401) 그렇게 적고 다시 묻지 않습니다. 네 번 연속 답이 없으면 그만 봅니다. 주소에 키를 넣어야 하거나 필수 헤더가 있는 서버는 확인하지 않습니다.",
          `카드가 없는 서버의 기록은 어디에도 보이지 않습니다. 나중에 같은 주소로 카드가 생기면 「설치 전 확인 사항」 칸에 지켜보기 시작한 날이 나옵니다. 내 서버를 빼 달라면 호스트 이름을 적어 ${CONTACT}로 보내 주세요. 하루 안에 기록을 지우고 확인을 멈춥니다.`,
        ], "mcp-watch"],
        ["새 도구", ["공개된 지 30일이 안 된 도구에는 「새 도구」 표시를 붙여, 아직 이력이 없다고 묻히지 않게 합니다."]],
        ["기준을 바꿀 때", ["순서나 보관 기준을 바꿀 때는 바뀌기 30일 전에 이 페이지에 알립니다."]],
        ["AI도 같은 것을 봐요", ["API·MCP로 주는 결과도 같은 순서, 모든 도구에 같은 형식의 사실만 담습니다."]],
      ],
    },
  },
};

export function policyPage(o: { lang: Lang; baseUrl: string; slug: PolicySlug }) {
  const d = DOCS[o.lang][o.slug];
  const body = html`<article class="doc">
<h1>${d.title}</h1>
<p class="small mut">${UPDATED[o.lang]}</p>
${d.sections.map(([h, ps, id]) => html`<h2${id ? html` id="${id}"` : ""}>${h}</h2>${ps.map((p) => html`<p>${p}</p>`)}`)}
</article>`;
  return page({ lang: o.lang, path: `/${o.slug}`, baseUrl: o.baseUrl, title: `${d.title} · MakerIndex`, description: d.description, body });
}

export function notFoundPage(o: { lang: Lang; baseUrl: string; path: string }) {
  const m = t(o.lang);
  const body = html`<div class="doc" style="padding:40px 0">
<h1>${m.notFound.title}</h1>
<p>${m.notFound.p}</p>
<p><a class="btn btn-navy" href="${o.lang === "ko" ? "/ko" : "/"}">${m.notFound.home}</a></p>
</div>`;
  return page({ lang: o.lang, path: o.path, baseUrl: o.baseUrl, title: `${m.notFound.title} · MakerIndex`, description: m.notFound.p, body, noindex: true });
}
