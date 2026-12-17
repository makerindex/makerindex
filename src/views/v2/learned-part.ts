// 「AI가 내 서비스를 학습했을까요?」를 다른 화면에 넣는 부분(시안 design/mockup-learned, 대표 「네, 시안대로 만들어서 배포해 줘」 12/17).
// 무료 점검 결과의 요약 칸과 세 줄, 샘플 리포트의 모델별 표. 날짜 계산은 src/lib/learned.ts, 연 달을 고르는 칸과 그림은 learned.ts에 있다.
// 늦게 연 것은 잘못이 아니라서 「고칠 것」에도 통과한 수에도 넣지 않는다. 고른 달은 서버에 저장하지 않고 그 창의 브라우저에만 남겨, 같은 사이트의 조사 주문에서 미리 골라 둔다(layout.ts V2_JS → order.ts PAY_JS).
import { AI_MAKERS } from "../../data/ai-cutoffs";
import { type CheckFacts, GEMINI_TOKEN, TRAINING_SIGNAL } from "../../db/find-check";
import type { Lang } from "../../i18n";
import { learned, type Month, parseMonth } from "../../lib/learned";
import { trainingShut } from "../find-check";
import type { FreeItem } from "./free-say";
import { esc, ico, type L, pick, urlFor } from "./layout";
import { knowsText, LEARNED_PATH, launchFields, monthText } from "./learned";
import { andList, noteJump } from "./notes";
import { section, sym } from "./parts";
import { timeTag } from "./report-learned";

export const learnedAsk = (l: L) => l("AI가 내 서비스를 학습했을까요?", "Has AI learned about your product?");
/** 샘플 서비스 두레셈이 문을 연 달. 검색 없이 나온 1번이 GPT-6.2 Sol이라서 그 모델이 학습할 시간이 있었던 달로 정했다 */
export const SAMPLE_LAUNCH: Month = { y: 2026, m: 3 };

const AI_OF: Record<string, string> = { GPTBot: "ChatGPT", ClaudeBot: "Claude", [GEMINI_TOKEN]: "Gemini" };
const ALL = ["ChatGPT", "Claude", "Gemini"];

type First = { mark: "" | " info" | " off"; icon: string; say: string; big: string };

/** 첫 줄: robots.txt에서 학습을 막았나. opened: 페이지가 열렸나, thin: AI 로봇이 글을 거의 읽지 못했나 */
function openToLearn(l: L, robots: FreeItem, f: CheckFacts["robots"], o: { opened: boolean; thin: boolean }): First {
  if (robots.state === "na")
    return f.error
      ? { mark: " off", icon: "?", say: l("robots.txt를 읽지 못해서 확인하지 못했어요.", "We couldn't read your robots.txt, so we didn't check this."), big: l("열려 있는지 확인하지 못했어요", "We couldn't check if it's open to AI training") }
      : { mark: " off", icon: "?", say: esc(robots.saw), big: l("robots.txt는 확인하지 않았어요", "robots.txt not checked") };
  const shut = trainingShut(f), names = shut.names.join(", ");
  if (shut.kind === "signal" && shut.names.length)
    return {
      mark: " info", icon: "i",
      say: l(`robots.txt에 AI 학습에 쓰지 말라는 공통 표시(${TRAINING_SIGNAL})가 있어요. 이 표시를 따르는 AI 회사는 앞으로 내 사이트의 글을 학습에 쓰지 않아요.`, `Your robots.txt has the shared “no AI training” signal (${TRAINING_SIGNAL}). AI companies that follow it won't train on your site from now on.`),
      big: `<b class="none">${l("학습 거부 표시가 있어요", "Has a “no AI training” signal")}</b>`,
    };
  if (shut.names.length) {
    // 공통 표시는 Claude가 따르기 시작했다(ClaudeBot을 따로 허용해 둔 사이트는 그 규칙을 먼저 따름)
    const ais = ALL.filter((a) => shut.names.some((n) => AI_OF[n] === a) || (a === "Claude" && f.signal && !f.claudeOwn)), one = ais.length === 1, every = ais.length === ALL.length;
    const ko = ais.join("와 "), en = andList(ais);
    return {
      mark: " info", icon: "i",
      say: every
        ? l(`robots.txt에서 AI 학습을 막고 있어요(${names}). 막아 둔 동안에는 앞으로 나올 AI가 내 사이트의 글을 학습하지 못해요.`, `Your robots.txt blocks AI training (${names}). While it does, future models won't learn from your site.`)
        : l(`robots.txt에서 ${ko}의 학습${one ? "만" : "을"} 막고 있어요(${names}). 막아 둔 동안에는 앞으로 나올 ${ko}가 내 사이트의 글을 학습하지 못해요.`, `Your robots.txt blocks training for ${en}${one ? " only" : ""} (${names}). While it does, future ${en} models won't learn from your site.`),
      big: `<b class="none">${shut.all ? l("AI 학습이 막혀 있어요", "AI training is blocked") : l("AI 학습이 일부 막혀 있어요", "Some AI training is blocked")}</b>`,
    };
  }
  const free = f.missing
    ? l("robots.txt가 없어서 ChatGPT, Claude, Gemini의 학습을 막지 않아요.", "You have no robots.txt, so it doesn't stop ChatGPT, Claude or Gemini from training on your site.")
    : l("robots.txt에서 ChatGPT, Claude, Gemini의 학습을 막지 않았어요.", "Your robots.txt doesn't stop ChatGPT, Claude or Gemini from training on your site.");
  if (!o.opened)
    return { mark: " off", icon: "?", say: `${free} ${l("다만 페이지가 열리지 않아서, 다른 곳에서 막고 있는지는 확인하지 못했어요.", "But the page didn't open for us, so we can't tell whether something else blocks them.")}`, big: l("robots.txt에서는 막지 않았어요", "Not blocked in robots.txt") };
  return {
    mark: "", icon: ico("check"),
    say: o.thin ? `${free} ${l("다만 지금은 AI 로봇이 읽을 수 있는 글이 거의 없어요.", "Right now, though, crawlers can read almost no text on the page.")}` : free,
    big: l("<b>학습할 수 있게</b> 열려 있어요", "<b>Open</b> to AI training"),
  };
}

export type LearnedCheck = { robots: FreeItem; facts: CheckFacts["robots"]; opened: boolean; thin: boolean; asks: boolean; launch: Month; today: string; /** 점검한 사이트(www 뺀 이름). 고른 달을 이 창에 남겨 같은 사이트의 조사 주문에 채운다. 예시는 없음 */ site?: string };

/** 무료 점검 결과의 요약 칸(card)과 세 줄(body) */
export function learnedCheck(lang: Lang, o: LearnedCheck) {
  const l = pick(lang), u = urlFor(lang), first = openToLearn(l, o.robots, o.facts, o), area = l("AI 학습", "What AI has learned");
  const shut = first.mark === " info";
  const jump = !shut ? "" : o.robots.note ? noteJump(l, o.robots.key) : o.robots.fix ? `<a class="nt-jump" href="#fix-${o.robots.key}">${l("고치는 방법 보기", "See how to fix it")}${ico("down")}</a>` : "";
  const row = (mark: string, icon: string, h: string, p: string, rest = "", attr = "") => `<li><span class="mark${mark}"${attr} aria-hidden="true">${icon}</span><div><h3>${h}</h3><p class="say-p">${p}</p>${rest}</div>`;
  const ask = o.asks
    ? l("검색을 끄고 여러 번 물어봐야 알 수 있어요. 무료 점검에서는 질문마다 한 번씩만 물어요. AI 추천 조사에서는 ChatGPT, Claude, Gemini에게 검색 없이도 여러 번 묻고, 내 서비스가 몇 번 나왔는지 알려 드려요.", "The only way to find out is to ask many times with web search turned off. The free check asks each question only once. For the full report, we ask ChatGPT, Claude and Gemini many times without search and tell you how often you came up.")
    : l("검색을 끄고 물어봐야 알 수 있어요. 무료 점검에서는 AI에게 묻지 않아요. AI 추천 조사에서는 ChatGPT, Claude, Gemini에게 검색 없이도 여러 번 묻고, 내 서비스가 몇 번 나왔는지 알려 드려요.", "The only way to find out is to ask with web search turned off. The free check doesn't ask AI. For the full report, we ask ChatGPT, Claude and Gemini many times without search and tell you how often you came up.");
  return {
    card: `<a class="panel trio-card wide" href="#learned"><span class="tc-top">${sym("clock", "small")}<span>${area}</span></span><strong>${learnedAsk(l)}</strong><span class="tc-big">${first.big}</span><span class="tc-foot">${l("서비스를 연 달 고르기", "Pick your launch month")}${ico("down")}</span></a>`,
    section: (num: string) =>
      section(
        {
          id: "learned-title", anchor: "learned", num, kicker: area,
          h: l("AI가 내 서비스를<br>학습했을까요?", "Has AI learned about<br>your product?"),
          p: l("내 서비스를 학습한 AI는 웹을 검색하지 않고도 내 서비스를 말할 수 있어요. 세 가지를 차례로 확인해 보세요.", "An AI that has learned about your product can mention it without searching the web. Here are three things to check, in order."),
        },
        `<ol class="panel lq">
${row(first.mark, first.icon, l("학습할 수 있게 열려 있나요?", "Is AI allowed to learn from your site?"), first.say, jump)}</li>
${row(" off", ico("clock"), l("학습할 시간이 있었나요?", "Did AI have time to learn about you?"), l("AI마다 정해진 날짜까지의 글만 학습해요. 서비스를 처음 연 달을 고르면 학습할 시간이 있었는지 바로 알려 드려요.", "Each model stops learning on a set date. Pick the month you launched to see which ones had time to learn about you."), "", " data-launch-mark")}
<div class="lq-wide"><form class="lform" action="${u(LEARNED_PATH)}" method="get" data-launch${o.site ? ` data-site="${esc(o.site)}"` : ""}><fieldset><legend>${l("서비스를 처음 연 때", "When did you launch?")}</legend><div class="lfields">${launchFields(lang, o.launch, parseMonth(o.today))}<button class="btn primary" type="submit">${l("확인하기", "Check")}</button></div></fieldset></form>
<p class="form-error" id="launch-err" role="alert" hidden>${ico("alert")}${l("오늘보다 나중인 달이에요. 다시 골라 주세요.", "That month hasn't come yet. Please pick another.")}</p>
<div class="under-form"><span>${ico("lock")}${o.site ? l("고른 달은 서버에 저장하지 않아요. 이 창을 닫을 때까지 내 브라우저에만 남아요", "We don't store your date on our servers. It stays in your browser until you close this tab") : l("고른 달은 저장하지 않아요", "We don't store your date")}</span></div><div id="launch-out" data-icons="check clock close info"></div>
<a class="text-link" href="${u(`${LEARNED_PATH}#models`)}">${l("AI마다 언제까지 학습했는지 모두 보기", "See the dates for every model")}${ico("right")}</a></div></li>
${row(" off", "?", l("실제로 알고 있나요?", "Does AI actually know you?"), ask, `<div class="acts"><a class="btn quiet" href="${u("/audit")}">${l("AI 추천 조사 보기", "See the full report")}${ico("right")}</a><a class="text-link" href="${u("/audit/sample#learned")}">${l("샘플 리포트에서 이 부분 보기", "See this part of the sample report")}${ico("right")}</a></div>`)}</li>
</ol>`,
      ),
  };
}

/** 샘플의 모델마다 [검색 없이 나온 수, 물은 수]. 종류별 합계(가벼운 96, 중간 96, 상위 48)는 같은 화면의 다른 표와 같다(시험 learned.test.ts) */
export const SAMPLE_MEMORY: [api: string, hit: number, n: number][] = [
  ["gpt-6-luna", 0, 32], ["gpt-6.1-terra", 0, 32], ["gpt-6.2-sol", 1, 16],
  ["claude-haiku-5-5", 0, 32], ["claude-sonnet-5-5", 0, 32], ["claude-opus-5-5", 0, 16],
  ["gemini-3.5-flash-lite", 0, 32], ["gemini-3.8-flash", 0, 32], ["gemini-4-hydrogen", 0, 16],
];

/** 샘플 리포트 「AI별 결과」의 표 */
export function sampleLearned(l: L) {
  const lang = l("ko", "en") as Lang, models = AI_MAKERS.flatMap((x) => x.models), opened = monthText(lang, SAMPLE_LAUNCH);
  const rows = SAMPLE_MEMORY.map(([api, hit, n], i) => {
    const m = models.find((x) => x.api === api)!;
    return `<tr${i && i % 3 === 0 ? ' class="ll-sep"' : ""}><th scope="row"><a class="inline-link" href="${m.src}" target="_blank" rel="noopener">${m.name}</a></th><td>${knowsText(lang, m)}<br>${timeTag(l, learned(SAMPLE_LAUNCH, m))}</td><td>${hit ? `<b>${hit}</b>` : hit} / ${n}</td></tr>`;
  }).join("");
  return `<article class="panel pad" id="learned"><h3 class="panel-title">${l("학습할 시간이 있었던 모델도 두레셈을 거의 몰라요", "Even models that had time to learn barely know Duresem")}</h3><p class="panel-desc">${l(`검색하지 않으면 AI는 학습한 지식으로만 답해요. 두레셈을 연 ${opened}부터 각 모델이 학습을 마칠 때까지 시간이 있었는지 확인했어요.`, `Without web search, AI answers only from what it has learned. We checked whether each model was still learning long enough after Duresem launched in ${opened}.`)}</p>
<table class="name-table learned-table ll-table"><caption class="sr">${l("모델마다 학습을 마친 때와 검색 없이 나온 횟수", "When each model stopped learning, and mentions without search")}</caption><thead><tr><th scope="col">${l("모델", "Model")}</th><th scope="col">${l("학습 마감", "Learned up to")}</th><th scope="col">${l("검색 없이 나온 답", "Mentioned without search")}</th></tr></thead><tbody>${rows}</tbody></table>
<p class="ll-why">${l("시간이 있었는데도 모르는 것은 두레셈을 다룬 글이 적어서일 수 있어요. 다른 사이트의 소개 글이나 비교 글에 실리면 다음에 나올 AI가 두레셈을 학습할 가능성이 커져요. 검색하지 않은 답은 새 모델이 나와야 바뀌어요.", "These models had time and still don't know Duresem, possibly because few pages mention it. Getting into articles and comparison posts on other sites makes it more likely that future models will learn about it. Answers without search won't change until new models come out.")}</p><a class="text-link" href="#sources">${l("두레셈이 빠진 비교 글 보기", "See the comparison post that leaves out Duresem")}${ico("right")}</a>
<div class="chart-note">${ico("info")}<p>${l("학습 마감은 각 회사가 공개한 날짜예요. 모델 이름을 누르면 출처가 열려요. 시간이 두 달이 안 되면 「짧았어요」로 적었어요.", "These are the dates each company publishes. Select a model's name to see the source. “Had little time” means less than two months.")}</p></div></article>`;
}
