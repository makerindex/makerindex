// AI 학습 시점 확인 /makers/learned: 서비스를 연 달을 고르면 어느 AI부터 학습할 수 있었는지 보여 준다(대표 12/16, 개편안 2장 「아」).
// AI에게 묻지 않고 날짜만 비교한다. 자료는 src/data/ai-cutoffs.ts, 계산은 src/lib/learned.ts
import { AI_MAKERS, type AiModel, CUTOFFS_CHECKED, OPENAI_CHANGELOG } from "../../data/ai-cutoffs";
import type { Lang } from "../../i18n";
import { compare, expected, FIRST_YEAR, latest, type Learned, learned, type Month, monthIndex, parseMonth } from "../../lib/learned";
import { CHECK_PATH } from "../find-check";
import { ico, type L, pick, urlFor, v2page } from "./layout";
import { faq, goGrid, overview, section, sym } from "./parts";

export const LEARNED_PATH = "/makers/learned";

const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const month = (lang: Lang, x: Month) => (x.y <= FIRST_YEAR ? (lang === "ko" ? `${FIRST_YEAR}년 이전` : `before ${FIRST_YEAR + 1}`) : lang === "ko" ? `${x.y}년 ${x.m}월` : `${EN_MONTHS[x.m - 1]} ${x.y}`);
const day = (lang: Lang, iso: string) => {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return lang === "ko" ? `${y}년 ${m}월 ${d}일` : `${EN_MONTHS[m - 1]} ${d}, ${y}`;
};
const knows = (lang: Lang, x: AiModel) => (x.monthOnly ? month(lang, parseMonth(x.knows)) : day(lang, x.knows));
const range = (lang: Lang, [a, b]: [Month, Month]) => {
  if (monthIndex(a) === monthIndex(b)) return month(lang, a);
  if (lang === "ko") return a.y === b.y ? `${a.y}년 ${a.m}~${b.m}월` : `${month(lang, a)}~${month(lang, b)}`;
  return a.y === b.y ? `${EN_MONTHS[a.m - 1]} ${b.m - a.m === 1 ? "or" : "to"} ${month(lang, b)}` : `${month(lang, a)} to ${month(lang, b)}`;
};
/** 「ChatGPT와 Claude」. 세 이름 모두 모음으로 끝나 조사가 같다 */
const names = (lang: Lang, xs: string[]) => (lang === "ko" ? xs.join("와 ") : xs.join(" and "));

const STATE: Record<Learned, { icon: string; ko: string; en: string }> = {
  yes: { icon: "check", ko: "학습할 수 있었어요", en: "Could have learned it" },
  short: { icon: "clock", ko: "학습할 시간이 짧았어요", en: "Had little time" },
  no: { icon: "close", ko: "학습할 수 없었어요", en: "Stopped too early" },
};
const stateTag = (l: L, s: Learned) => `<span class="ltag ${s}">${ico(STATE[s].icon)}${l(STATE[s].ko, STATE[s].en)}</span>`;

const CHART_FROM: Month = { y: 2025, m: 1 };
const at = (iso: string, now: string) => {
  const a = Date.parse(`${CHART_FROM.y}-01-01T00:00:00Z`), b = Date.parse(`${now}T00:00:00Z`), x = Date.parse(`${iso}T00:00:00Z`);
  return Math.round(Math.min(100, Math.max(0, ((x - a) / (b - a)) * 100)) * 10) / 10;
};

function chart(lang: Lang, launch: Month | null, today: string): string {
  const l = pick(lang), now = parseMonth(today);
  const ticks: [string, string][] = [];
  for (let y = CHART_FROM.y; y <= now.y; y++) for (const m of [1, 7]) if (monthIndex({ y, m }) <= monthIndex(now) - 3) ticks.push([`${y}-0${m}-01`, lang === "ko" ? (m === 1 ? `${y}년` : "7월") : m === 1 ? String(y) : "July"]);
  const iso = launch && `${launch.y}-${String(launch.m).padStart(2, "0")}-15`;
  const early = !!launch && monthIndex(launch) < monthIndex(CHART_FROM);
  const x = iso ? at(iso, today) : 0;
  const side = x < 22 ? "start" : x > 78 ? "end" : "mid";
  const flag = launch ? `<div class="lflag-row" aria-hidden="true"><span class="lflag ${side}" style="left:${x}%">${early ? "← " : ""}${l(`${month(lang, launch)}에 열었어요`, `Launched ${month(lang, launch)}`)}</span></div>` : "";
  const rows = (launch ? compare(launch) : AI_MAKERS.map((maker) => ({ maker, now: latest(maker), state: null, first: null, firstIsOldest: false }))).map(({ maker, now: top, state, first, firstIsOldest }) => {
    const end = at(top.knows, today);
    const bars = `<i class="knew" style="width:${end}%"></i>${launch && end > x ? `<i class="mine" style="left:${x}%;width:${Math.round((end - x) * 10) / 10}%"></i>` : ""}`;
    const firstName = first && (firstIsOldest ? l(`<b class="nowrap">${first.name}</b> 또는 그 전 AI`, `<b class="nowrap">${first.name}</b> or earlier`) : l(`<b class="nowrap">${first.name}</b> <span class="nowrap">(${month(lang, parseMonth(first.out))}에 나옴)</span>`, `<b class="nowrap">${first.name}</b>, <span class="nowrap">released ${month(lang, parseMonth(first.out))}</span>`));
    return `<li><span class="lname">${maker.app}</span><div class="lcol"><span class="lbar" aria-hidden="true">${bars}</span><div class="ltext">${state ? `${stateTag(l, state)}<p>${first ? l(`처음 학습할 수 있었던 AI: ${firstName}`, `First model that could: ${firstName}`) : l(`${knows(lang, top)}까지 학습했어요`, `Learned up to ${knows(lang, top)}`)}</p>` : `<p>${l(`<b>${knows(lang, top)}</b>까지 학습했어요`, `Learned up to <b>${knows(lang, top)}</b>`)}</p>`}</div></div></li>`;
  });
  const mine = rows.some((r) => r.includes('class="mine"'));
  return `<div class="lchart"${launch ? ` data-line style="--x:${x / 100}"` : ""}>${flag}<ul class="lanes">${rows.join("")}</ul>
<div class="lticks" aria-hidden="true">${ticks.map(([d, t]) => `<span style="left:${at(d, today)}%">${t}</span>`).join("")}<span class="end">${l("지금", "Now")}</span></div></div>
<p class="llegend" aria-hidden="true">${mine ? `<span><i class="mine"></i>${l("내 서비스를 학습할 수 있었던 기간", "Time it had to learn about you")}</span>` : ""}<span><i class="knew"></i>${launch ? l("내 서비스를 열기 전", "Before you launched") : l("학습한 기간", "Learned")}</span><span><i class="gap"></i>${l("아직 모르는 기간", "Not learned yet")}</span></p>`;
}

function verdict(lang: Lang, launch: Month, now: Month): { h: string; p: string; tone: "good" | "wait" } {
  const l = pick(lang), all = compare(launch), by = (s: Learned) => all.filter((x) => x.state === s).map((x) => x.maker.app);
  const yes = by("yes"), short = by("short"), no = by("no");
  if (yes.length === all.length)
    return { tone: "good", h: l("세 AI 모두<br>학습할 수 있었어요", "All three had time<br>to learn about you"), p: l("학습할 수 있었어도 모를 수 있어요. 이제 실제로 아는지 확인할 때예요.", "That doesn't mean they did. The next step is to find out what they actually know.") };
  if (yes.length) {
    const rest = [
      short.length ? l(`${names(lang, short)}는 학습할 시간이 두 달도 안 됐어요.`, `${names(lang, short)} had less than two months.`) : "",
      no.length ? l(`${names(lang, no)}는 새 AI가 나올 때까지 기다려야 해요.`, `${names(lang, no)} will have to wait for a newer model.`) : "",
      l(`${names(lang, yes)}가 실제로 아는지는 물어봐야 알 수 있어요.`, yes.length > 1 ? `To find out what ${names(lang, yes)} actually know, you have to ask them.` : `To find out what ${names(lang, yes)} actually knows, you have to ask it.`),
    ];
    return { tone: "good", h: l(`${names(lang, yes)}는<br>학습할 수 있었어요`, `${names(lang, yes)} had time<br>to learn about you`), p: rest.filter(Boolean).join(" ") };
  }
  const when = expected(launch, now);
  const next = when ? l(`지금까지의 흐름으로 어림하면, 학습할 시간이 충분한 AI는 ${range(lang, when)}쯤 나와요. `, `Going by past releases, models with enough time to learn about you should arrive around ${range(lang, when)}. `) : l("학습할 시간이 충분한 AI가 곧 나올 때예요. ", "Models with enough time to learn about you should arrive soon. ");
  return {
    tone: "wait",
    h: short.length ? l("지금 나온 AI는<br>학습할 시간이 짧았어요", "Today's AI had little time<br>to learn about you") : l("지금 나온 AI가 학습을 마친 뒤에<br>서비스를 열었어요", "You launched after<br>today's AI stopped learning"),
    p: next + l("그때까지는 AI가 검색해서 찾을 수 있게 해 두세요.", "Until then, make sure AI can find you through web search."),
  };
}

/** 서비스를 연 연도와 달을 고르는 칸. 무료 점검 결과도 같이 쓴다 */
export function launchFields(lang: Lang, on: Month, now: Month): string {
  const l = pick(lang), opt = (v: number, t: string, sel: boolean) => `<option value="${v}"${sel ? " selected" : ""}>${t}</option>`;
  const years = Array.from({ length: now.y - FIRST_YEAR + 1 }, (_, i) => now.y - i), name = (y: number) => (y === FIRST_YEAR ? l(`${y}년 이전`, `Before ${y + 1}`) : l(`${y}년`, String(y)));
  const pickY = `<label class="sr" for="launch-y">${l("연도", "Year")}</label><select id="launch-y" name="y">${years.map((y) => opt(y, name(y), y === on.y)).join("")}</select>`;
  const pickM = `<label class="sr" for="launch-m">${l("월", "Month")}</label><select id="launch-m" name="m">${EN_MONTHS.map((n, i) => opt(i + 1, l(`${i + 1}월`, n), i + 1 === on.m)).join("")}</select>`;
  return lang === "ko" ? pickY + pickM : pickM + pickY;
}

export interface LearnedView { lang: Lang; launch: Month | "future" | null; today: string }

export function learnedMain(o: LearnedView): string {
  const { lang, today } = o, l = pick(lang), u = urlFor(lang), now = parseMonth(today);
  const launch = o.launch === "future" ? null : o.launch;
  const examples: Month[] = [{ y: 2025, m: 3 }, { y: 2026, m: 3 }, { y: 2026, m: 10 }];
  const left = `<h1 id="page-title">${l("AI가 내 서비스를<br><em>학습했을까요?</em>", "Has AI learned about<br><em>your product yet?</em>")}</h1>
<p class="lead">${l("AI는 세상에 나오기 전, 정해진 날짜까지의 글만 학습해요. 서비스를 연 달을 고르면 어느 AI부터 내 서비스를 학습할 수 있었는지 알려 드려요.", "Every AI model stops learning at some point before it's released. Pick the month you launched, and we'll show you which ones kept learning long enough to know about you.")}</p>
<form class="lform" action="${u(LEARNED_PATH)}" method="get"><fieldset><legend>${l("서비스를 처음 연 때", "When did you launch?")}</legend><div class="lfields">${launchFields(lang, launch ?? now, now)}<button class="btn primary" type="submit">${l("확인하기", "Check")}${ico("right")}</button></div></fieldset></form>${o.launch === "future" ? `<p class="form-error" role="alert">${ico("alert")}${l("오늘보다 나중인 달이에요. 다시 골라 주세요.", "That month hasn't come yet. Please pick another.")}</p>` : ""}
<div class="under-form"><span>${ico("check")}${l("로그인 없이 바로", "No login")}</span><span>${ico("lock")}${l("고른 달은 저장하지 않아요", "We don't store your date")}</span></div>
<p class="lexamples"><span>${l("예시로 보기", "Try an example")}</span>${examples.map((x) => `<a class="btn quiet small" href="${u(LEARNED_PATH)}?y=${x.y}&amp;m=${x.m}"${launch && monthIndex(launch) === monthIndex(x) ? ' aria-current="true"' : ""}>${month(lang, x)}</a>`).join("")}</p>`;
  const v = launch && verdict(lang, launch, now);
  const right = `<figure class="panel learned${v ? ` ${v.tone}` : ""}" id="result" aria-labelledby="result-title"><figcaption id="result-title" tabindex="-1">${v ? v.h : l("지금 쓸 수 있는 AI는<br>여기까지 학습했어요", "How recent is<br>today's AI?")}</figcaption>
${chart(lang, launch, today)}
${v ? `<p class="test-insight">${ico(v.tone === "good" ? "info" : "clock")}<span>${v.p}</span></p>` : ""}</figure>`;

  const here = !launch ? 0 : v!.tone === "good" ? 2 : 1;
  const step = (n: number, when: string, h: string, p: string, href: string, btn: string) =>
    `<li class="lstep${here === n ? " here" : ""}"${here === n ? ' aria-current="step"' : ""}><p class="lwhen">${when}${here === n ? `<span class="tag good">${l("내 서비스는 지금 여기", "You are here")}</span>` : ""}</p><h3>${h}</h3><p>${p}</p><a class="btn ${here === n ? "primary" : "quiet"} small" href="${href}">${btn}${ico(href.startsWith("#") ? "down" : "right")}</a></li>`;
  const reason = (icon: string, h: string, p: string, href: string, t: string) =>
    `<div>${sym(icon)}<h3>${h}</h3><p class="lreason">${p}</p><a class="text-link" href="${href}"${href.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${t}${ico(href.startsWith("http") ? "external" : "right")}</a></div>`;
  const tables = AI_MAKERS.map((mk, i) => {
    const top = latest(mk);
    const rows = [...mk.models].reverse().map((x) => `<tr><th scope="row"><a class="inline-link" href="${x.src}" target="_blank" rel="noopener">${x.name}</a></th><td data-label="${l("여기까지 학습했어요", "Learned up to")}">${knows(lang, x)}${x.caveat ? `<small>${l(...x.caveat)}</small>` : ""}</td><td data-label="${l("나온 때", "Released")}">${month(lang, parseMonth(x.out))}</td>${launch ? `<td>${stateTag(l, learned(launch, x))}</td>` : ""}</tr>`).join("");
    return `<details class="panel lmaker"${i ? "" : " open"}><summary><span><b>${mk.app}</b><small>${l(`${knows(lang, top)}까지 학습한 AI가 있어요`, `Newest knowledge: ${knows(lang, top)}`)}</small></span></summary><div class="scrollx"><table class="ltable"><thead><tr><th scope="col">${l("AI 이름", "Model")}</th><th scope="col">${l("여기까지 학습했어요", "Learned up to")}</th><th scope="col">${l("나온 때", "Released")}</th>${launch ? `<th scope="col">${l("내 서비스", "Your product")}</th>` : ""}</tr></thead><tbody>${rows}</tbody></table></div></details>`;
  }).join("");

  return `${overview(left, right, "ltop")}
<div class="wrap">
${section({ id: "t1", num: "01", kicker: l("지금 할 일", "What to do now"), h: l("서비스를 연 지 얼마나 됐는지에 따라<br>할 일이 달라요", "What to do depends on<br>how long you've been live"), p: l("서비스를 연 지 1~2개월쯤이면 AI가 검색해서 추천하는지, 6개월이 지나면 학습해서 아는지 확인해 보세요.", "A month or two after launch, check whether AI recommends you when it searches. After six months, check whether it knows you without searching.") }, `<ol class="lsteps">
${step(1, l("학습할 수 있었던 AI가 없다면", "If no model could know you yet"), l("AI가 검색으로 찾게 해 두세요", "Get found through search"), l("학습하지 않은 서비스도 AI가 검색해서 소개할 수 있어요. 먼저 AI가 내 페이지를 읽을 수 있는지 점검하세요.", "AI can search the web and recommend products it never learned about. Start by checking that it can read your page."), u(CHECK_PATH), l("무료 점검하기", "Run the free check"))}
${step(2, l("학습할 수 있었던 AI가 있다면", "If a model could know you"), l("AI가 정말 아는지 확인하세요", "Check what it really knows"), l("검색 없이 물어도 내 서비스가 나오는지 봐요. AI 추천 조사에서는 ChatGPT, Claude, Gemini 모두에 검색 없이도 물어봐요.", "Ask without web search and see whether you come up. Our AI recommendation report asks ChatGPT, Claude and Gemini this way too."), u("/audit"), l("AI 추천 조사 보기", "See the report"))}
${step(3, l("새 AI가 나올 때마다", "Whenever a new model comes out"), l("AI가 내 서비스를 아는지 다시 보세요", "Check again"), l("새로 나온 AI가 늘 더 최근 글까지 학습한 것은 아니에요. 언제까지 학습했는지 먼저 확인하세요.", "A newer model doesn't always have newer knowledge. Look up its date below first."), "#models", l("AI별 날짜 보기", "See the dates"))}
</ol>`)}
${section({ id: "t2", num: "02", kicker: l("꼭 알아 두세요", "Good to know"), h: l("학습할 수 있었다고<br>꼭 학습한 건 아니에요", "A model that could have learned about you<br>may not have") }, `<div class="panel trio plain">
${reason("file", l("다른 사이트에도 내 서비스를 다룬 글이 있나요?", "Do other sites mention you?"), l("여러 글에 나온 내용일수록 AI가 더 잘 맞혀요. 내 사이트에만 있는 내용은 놓치기 쉬워요.", "The more pages mention something, the more often AI gets it right. What appears only on your own site is easy to miss."), "https://arxiv.org/abs/2211.08411", l("연구 보기", "Read the study"))}
${reason("robot", l("AI 로봇을 막지 않았나요?", "Are you blocking AI crawlers?"), l("학습에 쓸 글을 모으는 로봇을 막아 두면, 앞으로 나올 AI가 내 사이트의 글을 학습하지 못해요. 웹을 검색해서 하는 답에는 영향이 없어요. 알려지는 것이 중요하면 열어 두는 편이 좋아요.", "If you block the crawlers that collect training data, future models won't learn from your site. Answers that use web search aren't affected. If being known matters to you, it's better to let them in."), u(CHECK_PATH), l("무료 점검에서 확인", "Check for free"))}
${reason("clock", l("글이 쌓일 시간이 있었나요?", "Was there enough time?"), l("회사가 밝힌 날짜보다 실제로 학습한 내용이 더 예전 것일 수 있어요. 그래서 서비스를 연 달부터 AI가 학습을 마친 날짜까지 두 달이 안 되면, 학습할 시간이 짧았다고 알려 드려요.", "What a model really knows can be older than its stated date. If you launched less than two months before that date, we tell you the model had little time to learn about you."), "https://arxiv.org/abs/2403.12958", l("연구 보기", "Read the study"))}
</div>`)}
${section({ id: "t3", num: "03", anchor: "models", kicker: l("AI별 날짜", "Model dates"), h: l("AI마다 언제까지 학습했을까요?", "How recent is each model's knowledge?"), p: l("각 회사가 밝힌 날짜예요. AI 이름을 누르면 출처가 열려요.", "These are the dates each company publishes. Select a model's name to see the source.") }, `<div class="lmakers">${tables}</div>
<p class="lnote">${l(`${day(lang, CUTOFFS_CHECKED)}에 확인했어요. 언제까지 학습했는지 밝히지 않은 AI는 뺐어요. ChatGPT의 AI가 나온 때는 <a class="inline-link" href="${OPENAI_CHANGELOG}" target="_blank" rel="noopener">OpenAI의 변경 기록</a>을 따랐어요. 앱에서 쓰는 AI는 요금제에 따라 다를 수 있어요.`, `Checked on ${day(lang, CUTOFFS_CHECKED)}. Models without a published date are left out. Release dates for ChatGPT models come from <a class="inline-link" href="${OPENAI_CHANGELOG}" target="_blank" rel="noopener">OpenAI's changelog</a>. The model you get in each app can depend on your plan.`)}</p>
<p class="lnote">${l("ChatGPT, Claude, Gemini는 각 회사의 상표이고, 이 회사들은 MakerIndex와 관계가 없어요.", "ChatGPT, Claude and Gemini are trademarks of their owners, who are not affiliated with MakerIndex.")}</p>`)}
${faq(l, "04", [
    [l("AI가 내 사이트를 학습했는지 확실히 알 수 있나요?", "Can I find out for sure whether AI learned from my site?"), `<p>${l("AI 회사들은 어떤 사이트의 글로 학습했는지 알려 주지 않아요. 그래서 검색을 끄고 물어서 AI가 내 서비스를 아는지 보는 방법이 현실적이에요.", "AI companies don't say which sites they learned from. The practical test is to turn off web search and see whether the AI knows you.")}</p><p>${l("질문에 서비스 이름을 먼저 넣으면 AI가 모르면서 아는 척할 때가 있어요. 이름을 말하지 않는 질문도 함께 해 보세요.", "If your question names your product first, the AI sometimes pretends to know it when it doesn't. Also try questions that don't mention the name.")}</p>`],
    [l("새 AI가 나오면 내 서비스도 저절로 알게 되나요?", "Will the next model know me automatically?"), `<p>${l("그렇지 않아요. GPT-6.3 Astra는 GPT-6.2 Sol보다 늦게 나왔지만, 오히려 2주쯤 더 이른 날짜까지만 학습했어요. 더 최근까지 학습한 AI도 내 서비스를 소개한 글이 적으면 모를 수 있어요.", "Not necessarily. GPT-6.3 Astra came out after GPT-6.2 Sol, but its knowledge ends about two weeks earlier. And even a model with newer knowledge can miss you if few pages mention you.")}</p>`],
    [l("아직 학습하지 않았으면 AI가 나를 추천할 수 없나요?", "If AI hasn't learned about me, can it still recommend me?"), `<p>${l("추천할 수 있어요. AI는 필요하면 웹을 검색해서 답해요. 이때는 내 페이지가 검색되고 잘 읽히는지가 중요해요.", "Yes. AI searches the web when it needs to. What matters then is whether your page shows up in search and can be read.")}</p><a class="text-link" href="${u(CHECK_PATH)}">${l("내 페이지 무료 점검하기", "Check your page for free")}${ico("right")}</a>`],
    [l("언제 열었는지 헷갈리면 어떤 달을 고르나요?", "Which month should I pick if I'm not sure?"), `<p>${l("서비스 이름과 주소가 인터넷에 처음 나온 달을 고르세요. 이름을 바꿨다면 새 이름을 쓰기 시작한 달이 맞아요.", "Pick the month your product's name and address first appeared online. If you renamed it, use the month the new name went live.")}</p>`],
  ])}
${goGrid(l("이어서 보기", "Keep going"), [
    { href: u(CHECK_PATH), icon: "robot", t: l("무료 점검", "Free check"), s: l("AI가 내 페이지를 읽을 수 있는지 10초 만에 봐요", "See in 10 seconds whether AI can read your page") },
    { href: u("/audit"), icon: "chart", t: l("AI 추천 조사", "AI recommendation report"), s: l("AI에게 여러 번 물어 내 서비스가 몇 번 나오는지 봐요", "We ask AI many times and count how often you come up") },
    { href: u("/audit/sample"), icon: "report", t: l("샘플 리포트", "Sample report"), s: l("AI가 검색할 때와 안 할 때 답이 어떻게 다른지 예시로 봐요", "See how answers differ with and without search") },
  ])}
</div>`;
}

export function learnedPage(o: LearnedView & { baseUrl: string; loggedIn?: boolean }) {
  const l = pick(o.lang);
  return v2page({
    lang: o.lang,
    path: LEARNED_PATH,
    baseUrl: o.baseUrl,
    sheet: "learned",
    loggedIn: o.loggedIn,
    title: l("AI가 내 서비스를 학습했을까요? · MakerIndex", "Has AI learned about your product yet? · MakerIndex"),
    description: l("서비스를 연 달을 고르면 ChatGPT, Claude, Gemini 가운데 어느 AI부터 내 서비스를 학습할 수 있었는지 알려 드려요. 로그인 없이 무료예요.", "Pick the month you launched and see which ChatGPT, Claude and Gemini models could have learned about your product. Free, no login."),
    main: learnedMain(o),
  });
}

/** 고객 리포트의 「AI 학습 마감」 장도 같은 모양으로 쓴다 */
export { knows as knowsText, month as monthText };
