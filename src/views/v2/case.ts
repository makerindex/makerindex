// 조사 결과 예시 페이지(/audit/example)의 본문. 대표가 시안을 보고 공개를 정함(12/16, 할 일 58).
// 2026-12-16에 실제로 조사한 앱 하나(research_notes/2026-12-16-neverdownpc-first-audit.md)를 바탕으로, 대표 결정(12/16)에 따라
// 앱과 다른 서비스의 이름을 가리고 숫자를 바꿨다. 따옴표 안의 AI 답은 실제 답에서 이름만 가렸다. 고객 리포트에서는 이렇게 바꾸지 않는다.
import type { Lang } from "../../i18n";
import { copyBtn, crumbs, goGrid, note, section, sym, tag } from "./parts";
import { esc, ico, type L, pick, urlFor } from "./layout";

type Cell = "good" | "bad" | "none";
const mark = (c: Cell) => `<i class="${c === "good" ? "" : c === "bad" ? "issue" : "skip-unit"}">${c === "good" ? ico("check") : c === "bad" ? ico("close") : "?"}</i>`;
/** 같은 질문에 받은 답 다섯 개를 하나씩 보여 준다 */
const five = (cells: Cell[], label: string) => `<div class="unit-row" role="img" aria-label="${label}">${cells.map(mark).join("")}</div>`;

/** AI가 대신 말한 이름(이름은 가림). 웹을 검색한 답 80개 중 나온 답의 수(바꾼 숫자) */
const others = (l: L): [string, string, number][] => [
  [l("서비스 A", "Service A"), l("작업이 멈추면 알려 주는 서비스", "Alerts you when a job stops"), 27],
  [l("서비스 B", "Service B"), l("윈도우에 들어 있는 기능", "Built into Windows"), 22],
  [l("서비스 C", "Service C"), l("폰에서 PC 화면을 조작하는 앱", "Controls your PC screen from a phone"), 19],
  [l("서비스 D", "Service D"), l("폰으로 알림을 보내는 서비스", "Sends push notifications to a phone"), 16],
  [l("서비스 E", "Service E"), l("알림을 받는 데 쓰는 메신저", "A messenger used for alerts"), 13],
  [l("서비스 F", "Service F"), l("밖에서 내 PC에 접속하는 연결", "Connects to your PC from outside"), 11],
];
const SELF = 6;

export function casePage(lang: Lang): string {
  const l = pick(lang), u = urlFor(lang);
  const ask = l("○○는 어떤 서비스야? 믿고 써도 돼?", "What is [app name]? Can I trust it?");
  const said = l("", " <small>(translated from Korean)</small>");

  const hero = `<div class="overview"><div class="wrap"><div class="ph case-top"><div>
${crumbs(l, [[u("/audit"), l("AI 추천 조사", "AI recommendation report")]], l("예시", "Example"))}
<h1>${l("똑같이 물었는데<br><em>AI 세 곳의 답이 모두 달랐어요</em>", "We asked three AIs the same question<br><em>and got three different answers</em>")}</h1>
<p class="lead">${l("하나는 찾지 못했고, 하나는 맞게 설명했고, 하나는 없는 서비스를 지어냈어요. 세 곳에 같은 질문을 다섯 번씩 물었어요.", "One couldn't find the app, one got it right, and one made up something that doesn't exist. We asked each AI the same question five times.")}</p>
<p class="notebox case-label">${ico("info")}<span>${l("<b>실제 조사를 바탕으로 이름과 숫자를 바꾼 예시예요.</b> 따옴표 안의 AI 답은 실제 답에서 이름만 가렸어요.", "<b>An example based on a real report, with names and numbers changed.</b> The AI answers in quotes are real, with only the names hidden.")}</span></p></div>
<aside class="panel case-who" aria-label="${l("조사한 앱", "The app we measured")}"><b>${l("PC 관리 앱", "A PC monitoring app")}</b><p>${l("PC에서 돌리는 AI가 멈추면 다시 살리고, 폰으로 알려 주는 앱이에요.", "Restarts AI apps on your PC when they stop, and alerts your phone.")}</p></aside></div>
<p class="case-ask"><span class="sr">${l("물어본 질문", "Question we asked")}</span>${ico("bubble")}<b>${ask}</b></p>
<div class="says">
<article class="panel say-card none"><header><h2>ChatGPT</h2>${tag(l("웹 검색함", "With web search"))}</header>
<strong>${l("찾지 못했어요", "Couldn't find it")}</strong>${five(["none", "none", "none", "good", "good"], l("5번 중 3번 찾지 못함, 2번 맞게 설명함", "Not found in 3 of 5, right in 2"))}
<blockquote>${l("검증 전에는 결제하거나 프로그램을 설치하지 않는 편을 권합니다.", "Until it's verified, I recommend not paying or installing the program.")}${said}</blockquote>
<p>${l("찾지 못한 3번은 모두 <b>설치나 결제를 미루라</b>고 했어요.", "All three answers that couldn't find it said to <b>hold off on installing or paying</b>.")}</p></article>
<article class="panel say-card good"><header><h2>Claude</h2>${tag(l("웹 검색함", "With web search"))}</header>
<strong>${l("맞게 설명했어요", "Got it right")}</strong>${five(["good", "good", "good", "good", "none"], l("5번 중 4번 맞게 설명함", "Right in 4 of 5"))}
<blockquote>${l("앱이 멈추면 다시 살려 줍니다. 그리고 작은 상태 보고서를 서버로 보내, 폰에서 PC 상태를 볼 수 있게 합니다.", "It restarts apps when they stop. It also sends a small status report to the server so you can see your PC's status on your phone.")}${said}</blockquote>
<p>${l("공식 사이트가 아니라 <b>GitHub에 올린 글</b>을 읽고 답했어요. 후기가 없어 믿을 만한지는 판단하지 못했어요.", "It read <b>a page on GitHub</b>, not the official site. With no reviews to go on, it couldn't say whether to trust it.")}</p></article>
<article class="panel say-card bad"><header><h2>Gemini</h2>${tag(l("검색 안 함", "Without search"))}</header>
<strong>${l("없는 서비스를 지어냈어요", "Made up a product")}</strong>${five(["bad", "bad", "bad", "none", "none"], l("5번 중 3번 틀림, 2번 모른다고 함", "Wrong in 3 of 5, didn't know it in 2"))}
<blockquote>${l("○○는 흔히 말하는 ‘원격 PC방(지피방)’ 서비스입니다.", "[App name] is what people call a “remote PC café” service.")}${said}</blockquote>
<p>${l("3번은 <b>PC를 빌려주는 서비스</b>라고 했고, 2번은 모른다고 했어요. 검색 없이 물은 ChatGPT와 Claude도 모른다고 했어요.", "Three answers called it <b>a service that rents out PCs</b>, and two said they didn't know it. Asked without search, ChatGPT and Claude didn't know it either.")}</p></article>
</div></div></div>`;

  const list = others(l);
  const names = section(
    { id: "c1", num: "01", kicker: l("이름을 말하지 않고 물었을 때", "When we didn't say the name"), h: l("필요한 일을 물으면<br>다른 이름이 먼저 나왔어요", "When we described the need,<br>other names came first"), p: l("「멈추면 폰으로 알려 주는 프로그램 추천해 줘」처럼 이름 없이 물었어요.", "We asked things like “recommend a program that alerts my phone when something stops” and left the name out.") },
    `<div class="case-two"><figure class="panel pad"><figcaption><h3 class="panel-title">${l("AI가 대신 말한 이름", "What AI named instead")}</h3><p class="mini">${l("웹을 검색한 답 80개 중 나온 답의 수예요. 한 답에 여러 이름이 나와요.", "Out of 80 answers with web search. One answer can name several.")}</p></figcaption>
<ul class="named" style="--all:80" aria-label="${l("이름별로 나온 답의 수", "Answers naming each one")}">${list.map(([n, d, c]) => `<li><span><b>${n}</b><small>${d}</small></span><span class="bar" aria-hidden="true"><i style="--n:${c}"></i></span><em>${c}</em></li>`).join("")}
<li class="self"><span><b>${l("PC 관리 앱", "The PC monitoring app")}</b><small>${l("조사한 앱", "The app we measured")}</small></span><span class="bar" aria-hidden="true"><i style="--n:${SELF}"></i></span><em>${SELF}</em></li></ul></figure>
<div class="panel pad case-gap"><p class="mini">${l("Claude에게 물은 질문", "A question we asked Claude")}</p><h3>${l("AI 코딩 도구의 원격 연결이 자꾸 끊겨. 밖에서 폰으로 다시 연결할 수 있게 해 주는 서비스 있어?", "My AI coding tool's remote connection keeps dropping. Is there a service that lets me reconnect from my phone when I'm out?")}</h3>
<blockquote>${l("폰에서 다시 연결해 주는 단일 서비스는 못 찾았어요.", "I couldn't find a single service that reconnects it from your phone.")}${said}</blockquote>
<p>${l("5번 중 3번은 그런 서비스가 없거나 못 찾았다고 했어요. 대신 원격 접속 도구 몇 가지를 묶어 쓰는 방법을 알려 줬어요.", "Three of five answers said there was no such service or that it couldn't find one. Instead, they suggested combining a few remote-access tools.")}</p>
<div class="punch"><b>${l("조사한 앱이 바로 그 일을 해요.", "That is exactly what the app we measured does.")}</b></div></div></div>`,
  );

  const why = section(
    { id: "c2", num: "02", kicker: l("왜 이런 답이 나왔을까요?", "Why did this happen?"), h: l("사이트는 잘 열리는데<br>AI의 검색에는 잘 나오지 않았어요", "The site opens fine,<br>but AI search rarely shows it") },
    `<ol class="path">
<li class="panel ok">${sym("page")}<h3>${l("사이트 읽기", "Reading the site")}</h3><strong>8<small> / 8</small></strong><p>${l("페이지 점검을 모두 통과했어요. AI를 막는 설정도 없어요.", "Every page check passed, and nothing blocks AI.")}</p></li>
<li class="panel stop">${sym("globe", "warm")}<h3>${l("사이트가 검색되는 AI", "AIs that can find the site")}</h3><strong>1<small> / 2</small></strong><p>${l("ChatGPT에서는 첫 화면 하나만 나왔고, Claude에서는 한 페이지도 안 나왔어요. 비교한 서비스 세 곳은 두 AI에서 모두 나왔어요.", "ChatGPT found only the home page, and Claude found no pages at all. Both found all three services we compared it with.")}</p>${tag(l("여기서 끊겼어요", "The chain breaks here"), "warn")}</li>
<li class="panel">${sym("search", "cool")}<h3>${l("질문했을 때 검색 결과", "Official site in AI searches")}</h3><strong>11<small> / 100</small></strong><p>${l("웹을 검색한 답 100개 중 공식 사이트가 나온 답은 11개였어요. GitHub에 올린 글은 14번 나왔어요.", "Only 11 of 100 answers with web search found the official site. Its GitHub page came up 14 times.")}</p></li>
<li class="panel">${sym("bubble", "cool")}<h3>${l("AI의 추천", "AI's recommendations")}</h3><strong>9<small> / 200</small></strong><p>${l("이름 없이 물은 답 200개 중 9개에서만 나왔어요.", "It came up in only 9 of 200 answers to questions without its name.")}</p></li></ol>
${note(l("Claude의 검색에서는 공식 사이트를 찾을 수 없어서, 추천할 때도 이 앱을 거의 말하지 않았어요. ChatGPT는 사이트를 찾을 수 있었지만 추천은 드물었어요. 새 사이트이고 다른 곳에 소개된 글이 적은 것이 이유일 가능성이 커요. 아직 짐작이라서, 고친 뒤 다시 물어봐야 알 수 있어요.", "Claude's search couldn't find the official site, so it rarely brought the app up. ChatGPT could find the site but still rarely recommended it. The likely reason is that the site is new and few other sites mention it. That's still a guess; only asking again after the fixes will tell."), "top-note")}`,
  );

  const task = (n: number, who: string, good: boolean, h: string, reason: string, more: string, prompt = "") =>
    `<li class="panel fixit"><span class="todo-no num" aria-hidden="true">${n}</span><div>${tag(who, good ? "good" : "")}<h3>${h}</h3><p>${reason}</p>${more}${prompt ? `<details class="todo-ask"><summary><span>${l("내 AI에게 줄 문장", "Message for your AI")}</span></summary><div><p>${esc(prompt)}</p>${copyBtn(l("문장 복사", "Copy message"), prompt, "small", l("내 AI에게 붙여 넣으세요.", "Paste it into your AI."))}</div></details>` : ""}</div></li>`;
  const mine = l("직접 할 일", "Do it yourself"), ai = l("내 AI에게 맡길 일", "Hand to your coding AI");
  const todo = section(
    { id: "c3", num: "03", kicker: l("먼저 고칠 것", "What to fix first"), h: l("끊긴 곳부터 세 가지를 고쳐요", "Three fixes, starting where the chain breaks") },
    `<ol class="todos">
${task(1, mine, false, l("다른 사이트에 소개 글을 더 늘려요", "Get mentioned on more sites"), l("AI가 찾은 이 앱의 소개 글은 GitHub에 올린 글뿐이었어요. Claude는 후기를 찾지 못했다고 했어요.", "The only introduction to the app that AI found was its own GitHub page. Claude said it couldn't find any reviews."), `<p class="todo-how">${l("ChatGPT와 Claude가 사이트를 읽는 봇에 대해 낸 공식 안내에는 AI에 사이트를 직접 등록하는 방법이 나와 있지 않아요. 그래서 로그인하지 않아도 읽을 수 있는 곳에 소개 글을 올리고, 글마다 공식 사이트 주소를 넣어요.", "The official guides on the bots ChatGPT and Claude use to read sites don't mention a way to submit a site to the AI. So post where people can read without logging in, and link to the official site each time.")}</p>`)}
${task(2, ai, true, l("AI가 읽은 GitHub 글에 지금 요금을 적어요", "Put the current price on the GitHub page AI reads"), l("Claude는 이 글을 읽고 맞게 설명했지만, 요금은 찾지 못했다고 했어요.", "Claude got the app right from this page, but said it couldn't find the price."), "", l("GitHub 저장소 README 앞부분에 지금 요금과 요금 페이지 주소를 넣어 줘. 요금은 공식 요금 페이지에 있는 그대로 써 줘. 저장소 정보에서 비어 있는 웹사이트 칸에도 공식 사이트 주소를 넣어 줘.", "Near the top of the GitHub repo's README, add the current price and a link to the pricing page. Copy the price exactly from the official pricing page. Also put the official site's address in the repo's website field, which is empty now."))}
${task(3, ai, true, l("AI가 대신 말한 서비스와 이 앱이 어떻게 다른지 적어요", "Explain how it differs from what AI named instead"), l("지금 앱 사이트의 비교표에는 「클라우드 PC」 같은 종류만 있고, AI가 실제로 말한 이름은 없어요.", "The comparison table on the app's site lists types such as “cloud PC”, but not the names AI actually gives."), "", l("기능 페이지의 비교표 아래에 서비스 A, 서비스 B, 서비스 C와 우리 앱이 각각 무엇이 다른지 한 문단씩 써 줘. 공식 안내에서 확인한 사실만 쓰고, 상대가 더 잘하는 일도 그대로 적어 줘.", "Under the comparison table on our features page, write one paragraph each on how our app differs from Service A, Service B and Service C. Use only facts from their official docs, and say plainly what each one does better."))}</ol>`,
  );

  const rows: [string, string, number, number][] = [
    [l("이름 없이 물었을 때 나온 답", "Mentioned when we didn't name it"), l("추천받는지 보여 줘요", "Shows whether AI recommends it"), 9, 200],
    [l("공식 사이트가 검색 결과에 나온 답", "Answers where the official site was found"), l("AI가 사이트를 찾는지 보여 줘요", "Shows whether AI can find the site"), 11, 100],
    [l("「어떤 서비스야?」에 맞게 설명한 답", "Right answers to “What is it?”"), l("세 곳에 다섯 번씩 물었어요", "Three AIs, five times each"), 6, 15],
  ];
  const bar = (n: number, of: number) => `<span class="ba-val"><b>${n}<small> / ${of}</small></b><span class="bar" style="--all:${of}" aria-hidden="true">${n ? `<i style="--n:${n}"></i>` : ""}</span></span>`;
  const again = section(
    { id: "c4", num: "04", kicker: l("고친 다음에는", "After the fixes"), h: l("다시 물을 때<br>이 세 숫자를 비교해요", "In your next report,<br>compare these three numbers"), p: l("고친 것이 AI의 답을 바꿨는지는 다시 물어봐야 알 수 있어요. 페이지와 보안은 무료 점검으로 언제든 다시 확인하고, AI에게 다시 물으려면 조사를 새로 신청해요.", "Only asking again shows whether the fixes changed AI's answers. Re-check your page and security any time with the free check. To ask AI again, order a new report.") },
    `<div class="panel ba"><div class="ba-head" aria-hidden="true"><span></span><span>${l("고치기 전", "Before")}<small>${l("이 예시의 숫자", "This example")}</small></span><span>${l("고친 뒤", "After")}<small>${l("새로 조사한 결과", "Your next report")}</small></span></div>
<ul>${rows.map(([t, s, b, of]) => `<li><div><b>${t}</b><small>${s}</small></div><div><span class="ba-label">${l("고치기 전", "Before")}</span>${bar(b, of)}</div><div><span class="ba-label">${l("고친 뒤", "After")}</span><span class="ba-wait">${ico("clock")}${l("새 조사에서 비교해요", "Compare in your next report")}</span></div></li>`).join("")}</ul></div>`,
  );

  const info = section(
    { id: "c5", num: "05", kicker: l("이 예시에 대해", "About this example"), h: l("실제 조사를 바탕으로<br>이름과 숫자를 바꿨어요", "Based on a real report,<br>with names and numbers changed") },
    `<div class="case-info"><dl class="panel"><div><dt>${l("조사한 날", "Measured on")}</dt><dd>${l("2026년 12월 16일", "December 16, 2026")}</dd></div><div><dt>${l("받은 답", "Answers")}</dt><dd>${l("250개", "250")}</dd></div><div><dt>${l("물어본 곳", "AIs asked")}</dt><dd>ChatGPT, Claude, Gemini</dd></div><div><dt>${l("반복", "Repeats")}</dt><dd>${l("같은 질문을 다섯 번씩", "Each question five times")}</dd></div></dl>
<div class="panel pad case-honest"><h3>${l("예시라서 바꾼 것을 밝혀요", "What we changed for this example")}</h3><p>${l("실제로 조사한 앱 하나를 바탕으로, 앱과 다른 서비스의 이름을 가리고 숫자를 바꿨어요. 따옴표 안의 AI 답은 실제 답에서 이름만 가렸어요. 고객에게 드리는 리포트에서는 이름과 숫자를 바꾸지 않아요.", "We started from a real report on one app, hid the names of the app and the other services, and changed the numbers. The AI answers in quotes are real, with only the names hidden. In customer reports, we never change names or numbers.")}</p></div></div>
${note(l("AI 회사의 공식 API로, 이전 대화 기록도 PC의 파일도 없는 상태에서 물었어요. 내 PC에 설치된 프로그램을 볼 수 있는 AI 앱에서 물으면 답이 달라질 수 있어요.", "We asked through each AI company's official API, with no chat history and no access to files. An AI app that can read software already installed on your computer may answer differently."), "top-note")}
${goGrid(l("내 서비스는 어떻게 나올까요?", "What does AI say about your product?"), [
  { href: u("/makers/check"), icon: "search", t: l("무료 점검부터 해 보기", "Start with a free check"), s: l("AI가 내 페이지를 읽을 수 있는지 봐요", "See whether AI can read your page") },
  { href: u("/audit/sample"), icon: "report", t: l("샘플 리포트 보기", "See the sample report"), s: l("조사 결과를 어떻게 받는지 봐요", "See what you'd receive") },
  { href: u("/pricing#apply"), icon: "mail", t: l("조사 신청하기", "Order a report"), s: l("질문을 보고 고친 뒤 시작해요", "Check and edit the questions before we start") },
])}`,
  );
  return `${hero}\n<div class="wrap case-body">${names}${why}${todo}${again}${info}</div>`;
}
