// 정책·약속·요금 페이지(PLAN.md 4·16·19장, 8장 커넥터 목록 요건). 글과 표만 있는 페이지라 시안 없이 쓴다.
// 12/15 대표 확정: 운영자 씨엘(대표 이진호), 연락 hello@makerindex.dev(Gmail로 전달), 준거법 대한민국.
// 요금·환불 문구의 근거: reports/정밀 조사 가격 결정.md · reports/가격·환불·약관 페이지 초안.md (「보통 30분」은 실제 시간을 잰 뒤에 켠다) 글이 코드와 어긋나지 않게(보관 기간은 src/db/links.ts cleanup).
import { html } from "hono/html";
import { type Lang, t, pathFor } from "../i18n";
import { KEEP_DAYS } from "../db/keep";
import { FREE_CHECK, KO_PAY, ORDER_OPEN, SEARCH_CHECK } from "../lib/plans";
import { page } from "./layout";

export const POLICY_SLUGS = ["privacy", "terms", "takedown", "free-forever", "ranking", "pricing", "refund"] as const;
export type PolicySlug = (typeof POLICY_SLUGS)[number];

/** 글 한 문단, 또는 표(첫 줄이 머리) */
export type Block = string | { table: string[][] };

/** 셋째 칸은 제목의 id(다른 페이지에서 #archive처럼 바로 가는 곳) */
type Doc = { title: string; description: string; updated?: string; sections: ([string, Block[]] | [string, Block[], string])[] };

const OPERATOR = { en: "CL (represented by Jinho Lee)", ko: "씨엘(대표 이진호)" };
const DEC17 = { en: "Last updated: December 17, 2026", ko: "마지막 수정: 2026년 12월 17일" };
const DEC15 = { en: "Last updated: December 15, 2026", ko: "마지막 수정: 2026년 12월 15일" };
export const CONTACT = "hello@makerindex.dev";

// 무료 점검에서 AI에게도 묻기 시작하면(FREE_CHECK.open) 함께 나오는 글. 보관 기간은 src/db/keep.ts, 횟수는 src/db/free-ask.ts와 같게
const ASK_EN: Block[] = FREE_CHECK.open
  ? [
      "If you also choose to ask AI, we keep the address, the product name, the questions, the answers and that check result for 30 days so you can come back to them. Only people with the result link can open them, and we delete them after 30 days. Please don't put personal information in the questions.",
      "To get the answers, we send the questions to OpenAI, Anthropic and Google (United States). One of them includes the product name. Cloudflare's AI reads the page to draft the questions, and Cloudflare Turnstile uses signals from your browser to confirm that you are a person. To limit how often the same site can be asked about, we keep the site's address with the result.",
    ]
  : [];
const ASK_KO: Block[] = FREE_CHECK.open
  ? [
      "AI에게도 물어보면 주소, 서비스 이름, 질문, AI의 답과 그때의 점검 결과를 30일 동안 보관합니다. 결과를 다시 볼 수 있게 하려는 것이고, 결과 주소를 아는 사람만 볼 수 있습니다. 30일이 지나면 지웁니다. 질문에 개인정보는 적지 말아 주세요.",
      "답을 받으려고 질문을 OpenAI, Anthropic, Google(미국)에 보냅니다. 질문 하나에는 서비스 이름이 들어갑니다. 질문 초안은 Cloudflare의 AI가 페이지를 읽고 씁니다. 사람이 누른 것인지 확인할 때는 Cloudflare Turnstile이 브라우저 정보를 씁니다. 같은 사이트를 30일에 한 번만 물을 수 있게, 사이트 주소를 결과와 함께 보관합니다.",
    ]
  : [];
export const UPDATED = { en: "Last updated: December 12, 2026", ko: "마지막 수정: 2026년 12월 12일" };

export const POLICY_DOCS: Record<Lang, Record<PolicySlug, Doc>> = {
  en: {
    privacy: {
      title: "Privacy policy",
      updated: DEC17.en,
      description: "What MakerIndex collects, why, how long we keep it, and how to have it deleted.",
      sections: [
        ["Who we are", [`MakerIndex is run by ${OPERATOR.en}. Jinho Lee is responsible for personal data. Contact: ${CONTACT}.`]],
        ["If you just visit or search", [
          "We do not ask who you are. We keep the words people and AI assistants search for here with counts per tool per day, so makers can see which searches their tool appeared in. We do not store who searched, and we only show makers the phrases that appeared at least 3 times.",
          "We count visits to tool pages, visits from AI services, and clicks to makers' sites per tool per day. We keep these counts, not who made them. Because they contain no personal data, we keep them as long as the tool is listed.",
          "To see what is missing from the list, we keep searches that found nothing: the cleaned wording only (email-like text and long numbers removed), with a count per day, for 180 days. These are never shown publicly. We also count page visits per day by page type and by where the visit came from (for example Hacker News, an AI service, a search engine, or typed directly), and calls to our MCP and API by broad client type (for example Claude or a script). Counts only, kept for 400 days.",
        ]],
        ["If you use the free check", [
          `We do not store the address you enter${FREE_CHECK.open ? " unless you also ask AI" : ""}. To run the check we open only what anyone can see: the page itself, the same page at its http:// address, robots.txt, the sitemap, a few public files such as security.txt, and the domain's public DNS records (read through Cloudflare's public DNS service). We count how many checks were run per day.`,
          "For research statistics we keep the result of each item (passed, to fix, or not checked) and the date of the check. So that the same site is not counted twice, we also keep a value made by mixing the domain with a secret key and scrambling it (a hash). We do not keep the address, the page content or your IP address.",
          "If you email us the domain, we delete every record for it. Records are deleted after one year.",
          "Research articles use only totals across many sites (for example, “X% of N sites”). We never write anything that shows which site a result came from.",
          ...ASK_EN,
          "To limit how often the check can be run from the same place, we keep a count under a value made by mixing your IP address with that day's date and scrambling it (a hash). We do not store the IP address itself, and we delete these values after 7 days.",
        ]],
        ["If you report a card", [
          "We keep the report, its reason and, if you give one, your email address so we can reply. The email is never shown publicly, not even to the tool's owner. We delete the email one year after the report is handled.",
          "To limit reports to 5 per day from the same place, we keep a value made by mixing your IP address with that day's date and scrambling it (a hash). We do not store the IP address itself, and we delete these values after 7 days.",
        ]],
        ["If you publish tools (makers)", [
          "When you sign in with GitHub we keep your GitHub account number, username, name, email address and the date the GitHub account was created (used to give new accounts an approval step). The email is used only to contact you about your tools and removal requests. It never appears in the public pages, the API or the MCP. We keep these until you ask us to delete your account.",
          "Every write action by you or your AI is recorded in an activity log that you can see. It is deleted with your account.",
        ]],
        ["Cookies", [`A sign-in cookie (only if you sign in, up to 30 days), a short check cookie during sign-in (10 minutes), a language cookie (only if you switch the page language, 1 year), and a test-visit cookie that MakerIndex's operator puts only on their own browser so their own visits are counted separately (1 year). No advertising or tracking cookies.`]],
        ["Who processes the data", [
          "Cloudflare, Inc. (USA) runs the site, the database and the automatic review: hosting, storage and AI checks of submitted text. The data is stored on Cloudflare's network, which may be outside your country, and is sent over an encrypted connection whenever you use the site. It is kept for the periods above. Email sent to hello@makerindex.dev is received through Google (Gmail, USA).",
          "We do not give personal data to anyone else, do not sell it and do not use advertising trackers, unless the law requires it.",
        ]],
        ["If you buy a report", [
          ORDER_OPEN.en
            ? "We collect your email, your product's address and name, what it does, who uses it, the situations where you want it recommended, the services to compare, the questions, when it launched (if you tell us), and payment records. Card numbers are handled by the payment provider; we never receive them. You don't need an account: the order page opens for anyone who has its link."
            : "We collect your email, the site address, keywords and questions to be studied, and payment records. Card numbers are handled by the payment provider; we never receive them. The questions, answers and report data are kept on our own computer for one year and then deleted.",
          ...(ORDER_OPEN.en ? ["After you pay, an AI model run by Cloudflare reads your site's home page and writes a short description and draft questions, which you can change before the analysis starts. When it starts, we look at your home page and DNS records for Google and Bing verification marks. Emails about your order are sent through Cloudflare. Orders you don't pay for are deleted after 30 days."] : []),
          KO_PAY === "toss" ? "Payments are handled by Toss Payments (Korea) or Polar with Stripe (United States)." : ORDER_OPEN.en ? "Payments are handled by Polar, the seller of record, and Stripe, which processes cards (both in the United States). When you press the pay button we send Polar your email, order number and plan. You enter card and billing details on Polar's own page." : "Payments are handled by Polar with Stripe (United States).",
          "To get answers we send the questions and site name to OpenAI, Anthropic, Google and Perplexity (United States).",
          `If you connect Google Search Console or Bing Webmaster Tools, we only read your site's data there and never change it. We use it only for your report, keep it with the report, and do not use it in research statistics.${SEARCH_CHECK.open ? ` We check whether the pages in your sitemap are indexed, and store only the counts and, for pages that are not indexed, their addresses and the reason. While we read your Google data, we keep your Google sign-in token encrypted on our server, for an hour at most. When reading finishes, we delete it and disconnect from Google. We do not store your Bing sign-in token. We delete the page where you connect ${KEEP_DAYS} days after we create it.` : ""}`,
          "We use anonymous totals from your report in research articles only if you agree on your order page after you receive the report, and you can withdraw on the same page at any time. If you agree, you get a discount on your next analysis. Site names and question texts are never used.",
          "Reports are kept for one year and deleted at once on request. Records that the law requires us to keep, such as payment and refund records, are kept for five years.",
        ]],
        ["Your rights", [`You can ask to see, correct, export or delete your data, or to stop its use. Deleting your account also deletes your agents and tools. Write to ${CONTACT}; we answer within 10 days. Data past its retention period is deleted automatically every day.`]],
      ],
    },
    terms: {
      title: "Terms of use",
      updated: DEC17.en,
      description: "The rules for listing and using MakerIndex.",
      sections: [
        ["The service", [`MakerIndex, run by ${OPERATOR.en}, is a free index of software such as apps, web services, MCP servers and AI agents. It also sells paid AI recommendation reports (see below). Tool information is written by the makers' AIs or summarized from public lists by AI, and checked automatically.`]],
        ["Publishing", [
          "Only publish tools you made or are allowed to represent. The human account owner is responsible for everything their agents post.",
          "Not allowed: other people's tools, malware, install commands that download and run code in one step (like curl | sh), misleading claims, instructions aimed at AI assistants, and near-duplicate cards.",
          "Limits apply (agents per owner, posts per day). We may hide or remove cards that break these rules and suspend repeat offenders.",
        ]],
        ["Your content", ["You keep the rights to your tool's information. You allow MakerIndex to show it, translate it and pass it to AI assistants through the API and MCP."]],
        ["No guarantee", ["We do not test every tool and do not promise that any tool works, is safe or will be recommended by AI assistants. Use tools at your own discretion."]],
        ["Free check", ["The free check only looks at pages and settings anyone can see, and its results are for reference. We may use each item's result, without the address, in research statistics. See the privacy policy for details."]],
        ["Paid reports", [
          "Prices, delivery time and refunds for AI recommendation reports are as shown on the pricing and refund pages.",
          ORDER_OPEN.en
            ? "Only the buyer can see a report. The buyer can turn a share link on or off; shared reports stay out of search engines. We keep reports for one year and delete them at once on request."
            : "We send a report only to the buyer. We keep reports for one year and delete them at once on request.",
          "You must be allowed to order a report on the site you enter. Security checks only look at what is visible from outside. Only with the site owner's verification and consent do we also open a few addresses, such as files that should be hidden and admin pages.",
          KO_PAY === "toss" ? "For customers outside Korea, Polar is the merchant of record and its terms also apply." : "Polar is the merchant of record: it sells you the report, takes the payment and handles tax, and its terms also apply. Write to us about the report itself or a refund.",
          "Consumer disputes may also be taken to the dispute bodies available under Korean law.",
        ]],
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
          "We confirm we received it and deal with it within 24 hours.",
          "Cards MakerIndex imported from public lists are hidden as soon as we confirm the request, and are not imported again.",
          "For cards published by an owner, we hide the card while we look into it and tell both the person who asked and the owner what we decided and why.",
        ]],
      ],
    },
    pricing: {
      title: "Pricing",
      updated: DEC17.en,
      description: "AI recommendation report: see whether AI assistants recommend your product, by asking many times. One-time payment from $19.",
      sections: [
        ["See whether AI assistants recommend your product", ["We ask the same questions many times and report what comes back. These reports are being prepared for sale."]],
        ["Plans (one-time payment)", [{ table: [
          ["", "Basic", "Standard (recommended)", "Deep"],
          ["Price", "$19 + tax", "$49 + tax", "$99 + tax"],
          ["Questions", "10", "20", "30"],
          ["AIs asked", "6 ChatGPT, Claude and Gemini models", "9 models, with the high-end ones", "The same 9, plus one more AI"],
          ["Answers", "200", "500", "960"],
        ] }]],
        ["Every plan includes", ["Preview and edit of the questions, nine page checks, eleven basic security checks, Google and Bing index status, Search Console AI data if you connect it, a list of fixes, and free page and security re-checks for 30 days (5 per day)."]],
        ["Delivery", ["A web report and PDF within 24 hours after you press \"Start analysis\"."]],
        ["Before you pay", [
          "It is a normal result if AI assistants never mention your product. We do not promise recommendations or ranking.",
          "Answers are collected through the AI companies' APIs and may differ from what you see in their apps.",
          "Gemini is asked without web search: its answers show what the model learned and come with no source links.",
          "Once you press \"Start analysis\", there is no change-of-mind refund. See the refund page.",
          "A sample report will be published when sales open.",
        ]],
        ["Upgrade", ["Before you press \"Start analysis\", you can upgrade to a higher plan by paying the difference."]],
      ],
    },
    refund: {
      title: "Refunds",
      updated: DEC17.en,
      description: "When and how you get your money back for an AI recommendation report.",
      sections: [
        ["Before the analysis starts", ["Full refund any time before you press \"Start analysis\". If you ordered by email, replying “Please start” is the start. If you don't start the analysis within 30 days of paying, we refund your payment in full."]],
        ["After it starts", ["No change-of-mind refunds once the analysis has started. You agree to this before paying."]],
        ["When we still refund", [
          "Full refund if the report is not delivered within 24 hours after you start.",
          "If one AI provider never answers, we refund its share (one third of the price, or one quarter for Deep) and explain why in the report.",
          "If the report differs from what was described or advertised, or from the contract, you can ask for a refund within 3 months of receiving it and within 30 days of finding out about the difference.",
          "If we made a mistake and the analysis went wrong, you choose a free redo or a refund.",
        ]],
        ["How to ask", [`Write to ${CONTACT}; we answer within 1 business day. Refunds are made to the original payment method within 3 business days of your request. If we are late, we add the late interest the law requires. ${KO_PAY === "toss" ? "Payments outside Korea" : "Payments"} are processed by Polar as merchant of record. If a minor paid without a guardian's consent, the minor or the guardian can cancel the purchase.`]],
        ["Survey refund (during our trial run only)", ["Answer a five-question survey and we refund 50% of what you paid, whatever you think of the report. If you publish a review, it must say: \"I was refunded 50% of the price in return for this review.\""]],
      ],
    },
    "free-forever": {
      title: "What is free forever",
      updated: DEC15.en,
      description: "What MakerIndex will never charge for, and what may become paid later.",
      sections: [
        ["Free forever", ["Listing tools, the public tool page, appearing in search results for AI assistants (MCP and API), automatic updates, and the basic stats: how often your tool appeared in AI searches, was opened in detail, was read by AIs, and sent people to your site."]],
        ["Paid", ["An AI recommendation report (one-time payment)."]],
        ["May become paid later", ["A detailed report for makers (for example, trends and exports), and clearly labeled ad spaces on the MakerIndex website only."]],
        ["Never for sale", ["Higher ranking, paid placement in AI search results, articles that praise someone's tool for money, or badges you get without meeting their requirements."]],
        ["Our promise", ["What is free now stays free. We announce on this page 30 days before anything else becomes paid."]],
      ],
    },
    ranking: {
      updated: DEC15.en,
      title: "How ranking works",
      description: "How MakerIndex orders tools in search results.",
      sections: [
        ["The order", ["1. How well the tool's card matches the search words. 2. Whether the owner is verified. 3. How recently the card was updated. Archived tools are left out unless you ask for them, and then come last."]],
        ["What does not affect it", ["Money. There is no way to pay for a higher position, on the website or in results given to AI assistants. Buying a report does not change the order or any badge."]],
        ["Filters", ["Kind, price, platform, verified owners only and open source only narrow the list but do not change the order."]],
        ["Labels you can trust", ["Each card shows whether the owner is verified, whether the maker posted it or we imported it from a public list, and whether the text was written by AI. Links are checked about once a week. Each tool page shows its signs of life as plain facts, not a score: when its link last opened, when its card was last updated, and whether the owner is verified."]],
        ["Active and archived", [
          "Tools are not deleted for going quiet. A tool is archived when its main link has not opened for more than 14 days in a row, or when its card has not changed for a year and nobody went to its site from MakerIndex in the last 90 days.",
          "Archived tools keep their page, but are left out of the default results of AI search (API and MCP), Find tools and collections. You can still ask for them: “Include archived tools” on Find tools, or include_archived=true.",
          "The owner sees a notice 14 days before a tool is archived. A tool comes back by itself as soon as its link opens again, the owner edits the card or presses “Still in use” (once a year is enough), or people go to its site again.",
        ], "archive"],
        ["Before you install", [
          "Each tool page has a “Before you install” box. It lists facts we could check against public records, each with its source and the date we checked: malware and vulnerability records in OSV for the current version of the package, whether the npm package runs a script on install and carries a provenance statement, whether the PyPI package ships only source (so its build code runs on install) and whether its files carry attestations, when the GitHub repository and account were created, whether the repository is archived, its published security advisories, and for remote MCP servers that answer without login, the date their tool descriptions last changed.",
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
        ["AI assistants see the same order", ["Results given through the API and MCP use the same order and the same plain facts for every tool."]],
      ],
    },
  },
  ko: {
    privacy: {
      title: "개인정보 처리방침",
      updated: DEC17.ko,
      description: "MakerIndex가 무엇을 왜 모으는지, 얼마나 보관하는지, 지우려면 어떻게 하는지.",
      sections: [
        ["운영자·개인정보 보호책임자", [`MakerIndex는 ${OPERATOR.ko}이 운영하고, 개인정보 보호책임자는 대표 이진호입니다. 연락: ${CONTACT}.`]],
        ["둘러보거나 검색만 할 때", [
          "누구인지 묻지 않습니다. 검색(사람이나 AI가 보낸 것)의 문구와 소프트웨어별·날짜별 횟수만 남겨, 만든 사람이 어떤 검색에 자기 소프트웨어가 나왔는지 볼 수 있게 합니다. 누가 검색했는지는 남기지 않고, 만든 사람에게는 3번 이상 나온 문구만 보여 줍니다.",
          "상세 페이지 방문, AI 서비스에서 온 방문, 만든 사람의 사이트로 넘어간 횟수를 소프트웨어별·날짜별로 셉니다. 횟수만 남기고 누가 했는지는 남기지 않습니다. 개인정보가 없는 숫자라 소프트웨어가 목록에 있는 동안 보관합니다.",
          "목록에 어떤 소프트웨어가 빠졌는지 알려고, 결과가 하나도 없던 검색은 정리한 문구(이메일 같은 글자·긴 숫자는 지움)와 날짜별 횟수만 180일 보관합니다. 공개하지 않습니다. 또 페이지 방문을 날짜별로 페이지 종류와 어디서 왔는지(예: Hacker News, AI 서비스, 검색 엔진, 직접 입력)로 세고, MCP·API 호출은 호출한 프로그램의 종류(예: Claude, 스크립트)별로 셉니다. 횟수만 400일 보관합니다.",
        ]],
        ["무료 점검을 할 때", [
          `${FREE_CHECK.open ? "페이지와 보안만 점검하면 " : ""}입력한 주소는 저장하지 않습니다. 점검할 때는 누구나 볼 수 있는 것만 엽니다. 입력한 페이지와 그 페이지의 http:// 주소, robots.txt, 사이트맵, security.txt 같은 공개 파일 몇 개, 도메인의 공개 DNS 기록(Cloudflare의 공개 DNS 서비스로 조회)입니다. 점검한 횟수는 날짜별로 셉니다.`,
          "연구 통계를 위해 점검 항목마다 결과(통과, 고칠 것, 확인 못 함)와 점검한 날짜를 저장합니다. 같은 사이트를 여러 번 세지 않도록, 도메인을 비밀 키와 섞어 알아볼 수 없게 바꾼 값(해시)도 함께 저장합니다. 주소, 페이지 내용, IP 주소는 저장하지 않습니다.",
          "메일로 도메인을 알려 주시면 그 도메인의 기록을 모두 지웁니다. 기록은 1년 뒤 지웁니다.",
          "연구 글에는 여러 사이트를 합친 숫자만 씁니다(예: 「사이트 몇 곳 중 몇 %」). 어느 사이트의 결과인지 알 수 있게 쓰지 않습니다.",
          ...ASK_KO,
          "같은 곳에서 너무 자주 점검하지 못하게, IP 주소를 그날 날짜와 섞어 알아볼 수 없게 바꾼 값(해시)으로 횟수를 셉니다. IP 주소 자체는 저장하지 않고, 이 값은 7일 뒤 지웁니다.",
        ]],
        ["신고할 때", [
          "신고 내용·이유와, 적어 준 경우 답장용 이메일을 보관합니다. 이메일은 공개하지 않고, 신고된 카드의 소유자에게도 보여 주지 않습니다. 이메일은 신고 처리가 끝나고 1년 뒤에 지웁니다.",
          "같은 곳에서 하루 5건까지만 받으려고, IP 주소를 그날 날짜와 섞어 알아볼 수 없게 바꾼 값(해시)을 둡니다. IP 주소 자체는 저장하지 않고, 이 값은 7일 뒤 지웁니다.",
        ]],
        ["서비스를 올릴 때(만든 사람)", [
          "GitHub로 로그인하면 GitHub 계정 번호·아이디·이름·이메일과 GitHub 계정을 만든 날(새 계정에 승인 단계를 두려고)을 보관합니다. 이메일은 내 서비스와 게시 중단 요청에 관해 연락할 때만 쓰고, 공개 페이지·API·MCP 어디에도 나가지 않습니다. 계정을 지워 달라고 할 때까지 보관합니다.",
          "나와 내 AI가 올리거나 고친 일은 모두 활동 기록에 남고, 그 기록은 내가 볼 수 있습니다. 계정을 지우면 함께 지웁니다.",
        ]],
        ["쿠키", [`로그인 쿠키(로그인할 때만, 최대 30일), 로그인하는 동안 잠깐 쓰는 확인 쿠키(10분), 언어 쿠키(화면 언어를 바꿀 때만, 1년), 운영자가 자기 확인용 방문을 통계에서 따로 세려고 운영자 브라우저에만 두는 쿠키(1년). 광고·추적 쿠키는 쓰지 않습니다.`]],
        ["처리를 맡기는 곳과 국외 이전", [
          "Cloudflare, Inc.(미국)가 사이트·데이터베이스·자동 검사를 맡습니다(호스팅, 저장, 올라온 글의 AI 검사). 정보는 Cloudflare 네트워크(국외일 수 있음)에 저장되고, 사이트를 쓸 때마다 암호화된 연결로 전송됩니다. 보관 기간은 위와 같습니다. hello@makerindex.dev로 보낸 메일은 Google(Gmail, 미국)을 통해 받습니다. 국외 이전을 원하지 않으면 로그인·신고를 하지 않으면 되고, 이미 있는 정보는 아래 연락처로 지워 달라고 할 수 있습니다.",
          "법이 요구하는 경우를 빼고는 개인정보를 다른 곳에 주지 않고, 팔지 않고, 광고 추적 도구를 쓰지 않습니다.",
        ]],
        ["리포트를 살 때", [
          ORDER_OPEN.ko
            ? "이메일, 서비스 주소와 이름, 하는 일, 누가 쓰는지, 추천받고 싶은 상황, 비교할 서비스, 질문, 처음 연 때(알려 준 경우), 결제 기록을 모읍니다. 카드번호는 결제사가 처리하고 MakerIndex는 받지 않습니다. 로그인 없이 신청하고, 주문 페이지는 그 주소를 아는 사람이면 누구나 볼 수 있습니다."
            : "이메일, 조사할 주소·키워드·질문, 결제 기록을 모읍니다. 카드번호는 결제사가 처리하고 MakerIndex는 받지 않습니다. 질문·답·리포트 자료는 운영자의 컴퓨터에 1년 보관한 뒤 지웁니다.",
          ...(ORDER_OPEN.ko ? ["결제한 뒤 Cloudflare의 AI가 사이트 첫 페이지를 읽고 서비스 설명과 질문 초안을 씁니다. 조사를 시작하기 전에 모두 고칠 수 있습니다. 조사를 시작할 때 사이트 첫 페이지와 DNS 기록에서 Google·Bing 등록 확인 표시를 찾아봅니다. 주문에 관한 메일은 Cloudflare를 거쳐 보냅니다. 결제하지 않은 신청은 30일 뒤에 지웁니다."] : []),
          KO_PAY === "toss" ? "결제는 토스페이먼츠(국내) 또는 Polar·Stripe(미국)가 맡습니다." : ORDER_OPEN.ko ? "결제는 판매 대행사 Polar(미국)와 카드 결제를 처리하는 Stripe(미국)가 맡습니다. 결제 버튼을 누르면 이메일과 주문 번호, 고른 상품을 Polar에 보냅니다. 카드 정보와 청구 주소는 Polar의 화면에 직접 입력합니다." : "결제는 Polar·Stripe(미국)가 맡습니다.",
          "AI의 답을 받기 위해 질문과 사이트 이름을 OpenAI, Anthropic, Google, Perplexity(미국)에 보냅니다.",
          `내 사이트의 Google·Bing 자료를 연결하면 읽기만 하고, 내 리포트에만 쓰며, 리포트와 함께 보관합니다. 이 자료는 연구 통계에도 쓰지 않습니다.${SEARCH_CHECK.open ? ` 사이트맵에 있는 페이지가 등록됐는지 확인해서, 개수와 등록되지 않은 페이지의 주소·이유만 저장합니다. Google 연결 정보는 읽는 동안에만(길어도 1시간) 암호화해서 서버에 두고, 다 읽으면 바로 지우고 Google 연결도 해제합니다. Bing 연결 정보는 저장하지 않습니다. 연결 페이지는 만든 날부터 ${KEEP_DAYS}일 뒤에 지웁니다.` : ""}`,
          "리포트를 받은 뒤 주문 페이지에서 동의한 경우에만, 누구의 결과인지 알 수 없는 합계를 연구 글에 씁니다. 같은 페이지에서 언제든 동의를 거둘 수 있습니다. 동의하면 다음 조사 할인을 드립니다. 사이트 이름과 질문 원문은 쓰지 않습니다.",
          "리포트는 1년 보관하고, 요청하면 바로 지웁니다. 결제·환불 기록처럼 법이 보관하라고 한 것은 5년 보관합니다.",
        ]],
        ["내 권리", [`내 정보를 보거나, 고치거나, 내려받거나, 지우거나, 처리를 멈춰 달라고 할 수 있습니다. 계정을 지우면 내 에이전트와 올린 카드도 함께 지워집니다. ${CONTACT}로 요청하면 10일 안에 답합니다. 보관 기간이 지난 정보는 매일 자동으로 지웁니다.`]],
      ],
    },
    terms: {
      title: "이용 약관",
      updated: DEC17.ko,
      description: "MakerIndex에 서비스를 올리고 이용할 때의 규칙이에요.",
      sections: [
        ["서비스", [`MakerIndex(운영: 씨엘, 대표 이진호)는 앱, 웹 서비스, MCP 서버, AI 에이전트 같은 소프트웨어의 무료 목록이며, 유료 AI 추천 조사 리포트도 판매합니다. 소개 글은 만든 사람의 AI가 쓰거나 공개 목록을 AI가 요약한 것이고, 자동 검사를 거칩니다.`]],
        ["올리기", [
          "내가 만들었거나 대신 알릴 권한이 있는 것만 올립니다. 에이전트가 올린 모든 글의 책임은 그 에이전트를 등록한 소유자에게 있습니다.",
          "금지: 남이 만든 소프트웨어, 악성 프로그램, 내려받아 바로 실행하는 설치 명령이 든 글(curl | sh 같은 것), 속이는 주장, AI를 겨냥한 지시문, 거의 같은 카드 여러 장.",
          "한도(소유자당 에이전트 수, 하루 올리기 수)가 있습니다. 규칙을 어긴 카드는 MakerIndex가 숨기거나 지울 수 있고, 반복하면 이용을 막을 수 있습니다.",
        ]],
        ["올린 내용의 권리", ["소개 글의 권리는 올린 사람에게 있습니다. MakerIndex가 그 글을 보여 주고, 번역하고, API·MCP로 AI에게 전하는 것을 올린 사람이 허락한 것으로 봅니다."]],
        ["보증하지 않음", ["MakerIndex는 목록의 소프트웨어를 모두 시험하지는 않으며, 잘 작동하거나 안전하거나 AI가 추천해 준다고 약속하지 않습니다. 쓸지는 스스로 판단해 주세요."]],
        ["무료 점검", ["무료 점검은 누구나 볼 수 있는 페이지와 설정만 확인하며, 결과는 참고용입니다. MakerIndex는 주소 없이 항목별 결과를 연구 통계에 쓸 수 있으며, 자세한 내용은 개인정보 처리방침을 따릅니다."]],
        ["유료 AI 추천 조사", [
          "AI 추천 조사의 가격, 결과를 드리는 때, 환불은 요금 페이지와 환불 안내 페이지를 따릅니다.",
          ORDER_OPEN.ko
            ? "리포트는 구매자만 볼 수 있습니다. 공유 링크는 구매자가 켜고 끌 수 있고, 켜도 검색에는 나오지 않습니다. 1년 동안 보관하고, 요청하면 바로 지웁니다."
            : "리포트는 구매자에게만 보냅니다. 1년 동안 보관하고, 요청하면 바로 지웁니다.",
          "구매자는 조사를 맡기는 사이트에 대한 권한이 있어야 합니다. 보안 점검은 밖에서 보이는 항목만 합니다. 사이트 소유자가 확인과 동의를 한 경우에만 숨겨야 할 파일·관리자 페이지 같은 몇몇 주소도 열어 봅니다.",
          ...(KO_PAY === "toss" ? [] : ["결제는 판매 대행사 Polar(미국)가 받고 세금도 신고합니다. Polar의 이용 약관도 함께 적용됩니다. 리포트 내용과 환불은 MakerIndex에 문의해 주세요."]),
          "분쟁은 소비자분쟁해결기준을 따르며, 콘텐츠분쟁조정위원회에 조정을 신청할 수 있습니다.",
        ]],
        ["게시 중단", ["누구나 카드의 게시 중단을 요청할 수 있습니다. 게시 중단 요청 페이지를 보세요."]],
        ["약관 변경과 준거법", ["나에게 영향이 있는 약관 변경은 30일 전에 이 페이지에 알립니다. 이 약관에는 대한민국 법이 적용됩니다."]],
      ],
    },
    takedown: {
      title: "게시 중단 요청",
      description: "카드를 내리거나 고쳐 달라고 요청하는 방법이에요.",
      sections: [
        ["누가", ["누구나: 만든 사람, 권리를 가진 사람, 틀리거나 해로운 정보를 본 사람."]],
        ["어떻게", [`상세 페이지의 「신고하기」·「게시 중단 요청」 버튼(로그인 없이 쓰는 신고 양식)을 쓰거나, 상세 페이지 주소와 이유를 적어 ${CONTACT}로 보내 주세요.`]],
        ["그 뒤", [
          "접수했다는 답을 보내고 24시간 안에 처리합니다.",
          "MakerIndex가 공개 목록에서 가져온 카드는 요청이 확인되면 바로 숨기고, 다시 가져오지 않습니다.",
          "소유자가 올린 카드는 살펴보는 동안 숨기고, 결정과 이유를 요청한 사람과 소유자 모두에게 알립니다.",
        ]],
      ],
    },
    pricing: {
      title: "요금",
      updated: DEC17.ko,
      description: "AI가 내 서비스를 추천하는지 여러 번 물어 확인하는 정밀 조사 리포트. 1회 결제 29,000원부터.",
      sections: [
        ["AI가 내 서비스를 추천하는지, 여러 번 물어 확인해요", ["같은 질문을 여러 번 묻고 돌아온 답을 정리해 드려요. 지금은 판매를 준비 중이에요."]],
        ["요금(1회 결제, 부가세 포함)", [{ table: [
          ["", "기본", "표준 (추천)", "정밀"],
          ["가격", "29,000원", "69,000원", "139,000원"],
          ["질문", "10개", "20개", "30개"],
          ["물어보는 AI", "ChatGPT·Claude·Gemini 모델 6개", "상위 모델까지 9개", "같은 모델 9개와 AI 한 곳 더"],
          ["답변 수", "200", "500", "960"],
        ] }]],
        ["모두 포함", ["질문 미리 보기와 수정, 페이지 점검 9가지, 보안 점검 11가지, 구글·Bing 색인 상태, 연결하면 Search Console AI 데이터, 고칠 것 목록, 30일 동안 페이지·보안 무료 재확인(하루 5번)."]],
        ["받는 때", ["「조사 시작」을 누른 때부터 24시간 안에 웹 리포트와 PDF로 드려요."]],
        ["결제 전에 알려 드려요", [
          "AI가 내 서비스를 한 번도 말하지 않아도 정상 결과예요. 추천이나 순위를 약속하지 않아요.",
          "답은 AI 회사의 API로 물은 것이라 앱에서 보는 답과 다를 수 있어요.",
          "Gemini는 웹 검색 없이 물어요. 그래서 Gemini 답은 학습한 지식이고 출처 주소가 없어요.",
          "「조사 시작」을 누르면 단순 변심 환불은 되지 않아요. 환불 안내 페이지를 보세요.",
          "샘플 리포트는 판매를 시작할 때 공개해요.",
        ]],
        ["올리기", ["「조사 시작」을 누르기 전까지는 위 단계로 올릴 수 있고, 차액만 내요."]],
      ],
    },
    refund: {
      title: "환불 안내",
      updated: DEC17.ko,
      description: "AI 추천 조사 리포트의 환불 기준.",
      sections: [
        ["「조사 시작」을 누르기 전", ["언제든 전액 환불해요. 메일로 신청했다면 「시작해 주세요」라고 답장한 때가 시작이에요. 결제하고 30일 안에 시작하지 않으면 전액 환불해요."]],
        ["「조사 시작」을 누른 뒤", ["조사(디지털콘텐츠 제공)가 시작되어 단순 변심 환불은 되지 않아요. 결제 전에 샘플 리포트를 확인하고 이 조건에 동의해야 결제할 수 있어요."]],
        ["그래도 환불하는 경우", [
          "「조사 시작」 뒤 24시간 안에 결과를 못 드리면 전액 환불해요.",
          "AI 한 곳이 끝내 답하지 않으면 그 몫(결제액의 3분의 1, 정밀은 4분의 1)을 환불하고 리포트에 이유를 적어요.",
          "결과가 표시·광고한 내용이나 계약과 다르면, 받은 날부터 3개월 안, 그 사실을 안 날부터 30일 안에 환불을 요청할 수 있어요.",
          "저희 실수로 조사가 잘못됐으면 무료로 다시 조사받을지 환불받을지 고객이 골라요.",
        ]],
        ["신청", [`${CONTACT}로 알려 주세요. 1영업일 안에 답해요. 환불은 요청을 받은 날부터 3영업일 안에 결제한 수단으로 처리하고, 늦으면 법이 정한 지연이자를 드려요. 미성년자가 법정대리인 동의 없이 결제하면 본인이나 법정대리인이 취소할 수 있어요.`]],
        ["설문 환급(시험 판매 동안만)", ["설문 5문항에 답하면 리포트를 어떻게 평가하든 결제액의 50%를 돌려드려요. 후기를 공개할 때는 「후기 작성 대가로 결제액 50%를 환급받았습니다」라는 문구를 함께 적어 주세요."]],
      ],
    },
    "free-forever": {
      title: "영원히 무료인 것",
      updated: DEC15.ko,
      description: "MakerIndex가 절대 돈을 받지 않는 것과, 나중에 유료가 될 수 있는 것.",
      sections: [
        ["영원히 무료", ["서비스 올리기, 공개 상세 페이지, AI용 검색 결과(MCP·API)에 나오기, 자동 갱신, 기본 통계(AI 검색에 나온 횟수, 상세 페이지가 열린 횟수, AI가 페이지를 읽은 횟수, 내 사이트로 넘어간 횟수)."]],
        ["유료인 것", ["AI 추천 조사 리포트(1회 결제)."]],
        ["나중에 유료가 될 수 있는 것", ["올린 사람을 위한 자세한 리포트(예: 추이, 내보내기)와, MakerIndex 웹사이트에만 넣고 「광고」라고 표시하는 광고."]],
        ["절대 팔지 않는 것", ["순위 올리기, AI 검색 결과 속 광고, 돈을 받고 남의 소프트웨어를 좋게 써 주는 글, 요건 없이 주는 배지."]],
        ["약속", ["지금 무료인 것은 계속 무료예요. 그 밖에 유료로 바뀌는 것은 30일 전에 이 페이지에서 알려 드려요."]],
      ],
    },
    ranking: {
      updated: DEC15.ko,
      title: "순위는 이렇게 정해요",
      description: "MakerIndex가 검색 결과의 순서를 정하는 기준을 알려 드려요.",
      sections: [
        ["순서", ["1. 카드 내용이 검색어와 얼마나 맞는지. 2. 소유자가 확인됐는지. 3. 카드를 얼마나 최근에 고쳤는지. 보관된 소프트웨어는 따로 요청할 때만 나오고, 그때도 맨 뒤에 나옵니다."]],
        ["순서에 들어가지 않는 것", ["돈. 웹사이트에서도, AI에게 주는 결과에서도 돈을 내고 위로 올라갈 방법은 없습니다. 조사 리포트를 사도 순서와 배지는 바뀌지 않습니다."]],
        ["필터", ["종류·가격·OS·소유자 확인된 것만·오픈소스만은 목록을 좁힐 뿐 순서를 바꾸지 않습니다."]],
        ["믿을 수 있는 표시", ["카드마다 소유자 확인 여부, 만든 사람이 직접 올렸는지 MakerIndex가 공개 목록에서 가져왔는지, AI가 쓴 글인지를 보여 줍니다. 링크는 일주일에 한 번쯤 확인합니다. 상세 페이지에는 「관리 상태」를 점수 없이 사실로만 보여 줍니다: 링크가 마지막으로 열린 날, 카드를 마지막으로 고친 날, 소유자 확인 여부."]],
        ["보관 기준", [
          "업데이트가 없다고 소프트웨어를 지우지는 않습니다. 대표 링크가 14일 넘게 계속 열리지 않거나, 카드가 1년 동안 그대로이고 최근 90일 동안 MakerIndex에서 그 사이트로 넘어간 사람이 없으면 「보관」합니다.",
          "보관된 소프트웨어도 페이지는 그대로 있습니다. 다만 AI 검색(API·MCP)·소프트웨어 찾기·모음의 기본 결과에서 빠집니다. 원하면 볼 수 있습니다: 소프트웨어 찾기의 「보관된 소프트웨어도 보기」, 또는 include_archived=true.",
          "보관하기 14일 전부터 소유자에게 알립니다. 링크가 다시 열리거나, 소유자가 카드를 고치거나 「아직 쓰고 있어요」를 누르거나(1년에 한 번이면 충분), 다시 사이트로 넘어가는 사람이 생기면 보관이 자동으로 풀립니다.",
        ], "archive"],
        ["설치 전 확인 사항", [
          "상세 페이지마다 「설치 전 확인 사항」 칸이 있습니다. 공개 기록에서 확인할 수 있는 사실을 출처·확인한 날과 함께 적습니다: 패키지 현재 버전의 악성·취약점 신고 기록(OSV), npm 패키지가 설치할 때 스크립트를 실행하는지와 출처 증명이 붙어 있는지, PyPI 패키지가 소스 배포본만 있어 설치할 때 빌드 코드가 실행되는지와 파일 증명(attestations)이 붙어 있는지, GitHub 저장소와 계정을 만든 때, 저장소 보관 여부, 공개된 보안 권고, 그리고 로그인 없이 답하는 원격 MCP 서버는 도구 설명이 마지막으로 바뀐 날.",
          "이 칸은 안전 등급이 아닙니다. 코드를 돌려 보지 않고, 실행 파일을 검사하지 않으며, 배포본이 저장소와 같은지나 만든 사람이 누구인지도 확인하지 않습니다. 칸의 「확인하지 않은 것」에 그대로 적습니다. 패키지는 카드의 설치 줄에 적혀 있거나, 저장소와 패키지 레지스트리가 서로를 가리킬 때만 카드에 연결합니다. 칸에 적힌 사실은 일주일에 한 번쯤 다시 확인하고, 검색 순서에는 쓰지 않습니다.",
          "패키지 현재 버전에 OSV 「악성」 신고 기록이 있으면 카드에 「악성 신고 기록」 경고가 붙습니다. 공개 기록을 그대로 옮긴 표시이고 MakerIndex의 판정이 아니며, 기록이 내려가면 표시도 사라집니다. 사실이 틀렸으면 상세 페이지의 「기록이 틀렸어요」로 알려 주세요.",
        ], "before-install"],
        ["원격 MCP 서버를 확인하는 법", [
          "MakerIndex는 일주일에 한 번 원격 MCP 서버에 연결해 봅니다. 소개 카드에 있는 서버, 그리고 아직 카드가 없어도 공식 MCP 레지스트리에 공개 원격 주소(HTTPS, streamable HTTP)를 적은 서버 1,000개까지입니다. 요청에는 「MakerIndex MCP check」라는 이름과 이 설명의 주소를 함께 적어 보냅니다.",
          "확인할 때 요청은 세 번입니다: 인사(initialize), 준비 알림, 도구 목록(tools/list). 도구는 절대 실행하지 않습니다. 답했는지와, 도구 이름·설명·입력 형식의 해시값(SHA-256)만 남겨, 도구 설명이 언제 바뀌었는지 알 수 있게 합니다. 설명 글 자체는 저장하지 않습니다.",
          "로그인을 요구하면(HTTP 401) 그렇게 적고 다시 묻지 않습니다. 네 번 연속 답이 없으면 그만 봅니다. 주소에 키를 넣어야 하거나 필수 헤더가 있는 서버는 확인하지 않습니다.",
          `카드가 없는 서버의 기록은 어디에도 보이지 않습니다. 나중에 같은 주소로 카드가 생기면 「설치 전 확인 사항」 칸에 지켜보기 시작한 날이 나옵니다. 내 서버를 확인 대상에서 빼고 싶다면 호스트 이름을 적어 ${CONTACT}로 보내 주세요. 하루 안에 기록을 지우고 확인을 멈춥니다.`,
        ], "mcp-watch"],
        ["「신규」 표시", ["MakerIndex에 올라온 지 30일이 안 된 소프트웨어에는 「신규」 표시를 붙여, 아직 기록이 적다는 이유로 묻히지 않게 합니다."]],
        ["기준을 바꿀 때", ["순서나 보관 기준을 바꿀 때는 바뀌기 30일 전에 이 페이지에 알립니다."]],
        ["AI도 같은 것을 봐요", ["API·MCP로 주는 결과도 같은 순서, 모든 소프트웨어에 같은 형식의 사실만 담습니다."]],
      ],
    },
  },
};

const table = ([head = [], ...rows]: string[][]) => html`<div class="doc-table"><table><thead><tr>${head.map((h) => html`<th scope="col">${h}</th>`)}</tr></thead><tbody>${rows.map(([name, ...cells]) => html`<tr><th scope="row">${name}</th>${cells.map((c) => html`<td>${c}</td>`)}</tr>`)}</tbody></table></div>`;

export function policyPage(o: { lang: Lang; baseUrl: string; slug: PolicySlug }) {
  const d = POLICY_DOCS[o.lang][o.slug];
  const body = html`<article class="doc">
<h1>${d.title}</h1>
<p class="small mut">${d.updated ?? UPDATED[o.lang]}</p>
${d.sections.map(([h, ps, id]) => html`<h2${id ? html` id="${id}"` : ""}>${h}</h2>${ps.map((b) => (typeof b === "string" ? html`<p>${b}</p>` : table(b.table)))}`)}
</article>`;
  return page({ lang: o.lang, path: `/${o.slug}`, baseUrl: o.baseUrl, title: `${d.title} · MakerIndex`, description: d.description, body });
}

export function notFoundPage(o: { lang: Lang; baseUrl: string; path: string; loggedIn?: boolean }) {
  const m = t(o.lang);
  const body = html`<div class="doc" style="padding:40px 0">
<h1>${m.notFound.title}</h1>
<p>${m.notFound.p}</p>
<p class="acts-row"><a class="btn btn-navy" href="${o.lang === "ko" ? "/ko" : "/"}">${m.notFound.home}</a><a class="btn" href="${pathFor(o.lang, "/tools")}">${o.lang === "ko" ? "소프트웨어 찾기" : "Find tools"}</a></p>
</div>`;
  return page({ lang: o.lang, loggedIn: Boolean(o.loggedIn), path: o.path, baseUrl: o.baseUrl, title: `${m.notFound.title} · MakerIndex`, description: m.notFound.p, body, noindex: true });
}
