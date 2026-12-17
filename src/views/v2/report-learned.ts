// 고객 리포트 「AI별 결과」의 학습 마감 장(할 일 52·75). 모양은 샘플 리포트(learned-part.ts의 sampleLearned)와 같다.
// 고객이 처음 연 때를 알려 줬으면(ReportData.launched) 모델마다 학습할 시간이 있었는지까지, 아니면 회사가 밝힌 학습 마감만 적는다.
// 최근에 연 것은 잘못이 아니라서 「고칠 것」에 넣지 않는다.
import { AI_MAKERS, type AiModel } from "../../data/ai-cutoffs";
import { type Month, launchSpan, learnedIn, monthIndex, parseMonth } from "../../lib/learned";
import { MODELS } from "../../lib/plans";
import type { ReportData } from "../../lib/report";
import { withJosa } from "./ask-parts";
import { esc, ico, type L, pick, urlFor } from "./layout";
import { knowsText, LEARNED_PATH, monthText } from "./learned";

const CUTOFF = new Map<string, AiModel>(AI_MAKERS.flatMap((x) => x.models.flatMap((m) => (m.api ? [[m.api, m] as const] : []))));
const modelName = (id: string) => esc(MODELS.find((m) => m.id === id)?.full ?? id);
const KST = 9 * 36e5;

type State = ReturnType<typeof learnedIn>;
const TAG: Record<State, [icon: string, ko: string, en: string]> = {
  yes: ["check", "시간이 있었어요", "Had time"],
  short: ["clock", "시간이 짧았어요", "Had little time"],
  no: ["clock", "시간이 없었어요", "Had no time"],
  maybe: ["info", "달에 따라 달라요", "Month needed"],
};
export const timeTag = (l: L, s: State) => `<span class="ltag ${s}">${ico(TAG[s][0])}${l(TAG[s][1], TAG[s][2])}</span>`;

export function learnedPanel(d: ReportData): string {
  const lang = d.lang, l = pick(lang), u = urlFor(lang), name = d.service.name, N = esc(name), j = (b: string, w: string) => esc(withJosa(name, b, w));
  const times = (n: number) => l(`${n}번`, n === 1 ? "once" : `${n} times`);
  const all = d.models.filter((m) => m.memory).map((m) => ({ m, c: CUTOFF.get(m.id), hit: m.mem?.hit ?? 0 }));
  const span = launchSpan(d.launched, parseMonth(new Date(Date.parse(d.from) + KST).toISOString()));
  // 연 때를 알면 샘플처럼 회사마다 묶는다
  const ais = AI_MAKERS.map((x) => x.app), rows = span ? all.sort((a, b) => ais.indexOf(a.m.ai) - ais.indexOf(b.m.ai)) : all;
  const last = rows.flatMap((r) => (r.c ? [parseMonth(r.c.knows)] : [])).reduce<Month | null>((a, b) => (!a || monthIndex(b) > monthIndex(a) ? b : a), null);
  if (!last) return "";
  const counted = rows.some((r) => r.m.mem), hits = rows.reduce((n, r) => n + r.hit, 0);
  const state = (r: (typeof rows)[number]) => (span && r.c ? learnedIn(span, r.c) : null);
  const of = (s: State) => rows.filter((r) => state(r) === s);

  const again = (n: number) => l(`검색하지 않아도 ${times(n)} 나왔어요. 이미 ${j("을", "를")} 학습한 모델이 있다는 뜻이에요.`, `It came up ${times(n)} without search, so at least one of these models has already learned about ${N}.`);
  const source = l("학습 마감은 각 회사가 공개한 날짜예요. 모델 이름을 누르면 회사의 안내를 볼 수 있어요.", "These are the dates each company published. Select a model's name to see its page.");
  let title: string, desc: string, why = "", note = source, link: [href: string, text: string];
  if (span) {
    const [a, b] = span, whole = monthIndex(a) !== monthIndex(b) && d.launched !== "old", when = whole ? l(`${a.y}년`, String(a.y)) : monthText(lang, a);
    const yes = of("yes"), short = of("short"), no = of("no"), maybe = of("maybe");
    const late = !yes.length && !maybe.length, only = hits > 0 && hits === no.reduce((n, r) => n + r.hit, 0);
    title = counted && hits
      ? l(`검색하지 않아도 ${j("을", "를")} 말한 모델이 있어요`, `Some models mentioned ${N} without searching`)
      : yes.length
        ? counted ? l(`학습할 시간이 있었던 모델도 ${j("을", "를")} 말하지 않았어요`, `Even models that had time to learn didn't mention ${N}`) : l(`${j("을", "를")} 학습할 시간이 있었던 모델이 있어요`, `Some models had time to learn about ${N}`)
        : maybe.length
          ? l("연 달에 따라 학습할 시간이 달라져요", "Whether these models had time depends on the month")
          : !short.length
            ? l(`이 모델들은 ${j("을", "를")} 학습할 시간이 없었어요`, `These models had no time to learn about ${N}`)
            : l(`이 모델들은 ${j("을", "를")} 학습할 시간이 ${no.length ? "거의 없었어요" : "짧았어요"}`, `These models had ${no.length ? "little or no" : "little"} time to learn about ${N}`);
    desc = l(`검색하지 않으면 AI는 학습한 지식으로만 답해요. 알려 주신 대로 ${j("을", "를")} ${when}에 연 것으로 보고, 각 모델이 학습을 마칠 때까지 시간이 있었는지 확인했어요.`, `Without web search, AI answers only from what it has learned. You told us ${N} launched ${d.launched === "old" ? when : `in ${when}`}, so we checked whether each model had time to learn about it before its training ended.`);
    const say = only
      ? l(`학습할 시간이 없었던 모델이 ${j("을", "를")} ${times(hits)} 말했어요. 서비스를 열기 전에 나온 글을 학습했거나, 이름이 같은 다른 서비스를 말했을 수 있으니 답을 직접 읽어 보세요.`, `Models that had no time to learn about ${N} still mentioned it ${times(hits)}. They may have learned from something written before you launched, or meant another product with the same name, so read those answers yourself.`)
      : hits
        ? again(hits)
        : yes.length && counted
          ? l(`시간이 있었는데도 말하지 않은 것은 ${j("을", "를")} 다룬 글이 적어서일 수 있어요. 다른 사이트의 소개 글이나 비교 글에 실리면 다음에 나올 AI가 ${j("을", "를")} 학습할 가능성이 커져요. 검색하지 않은 답은 새 모델이 나와야 바뀌어요.`, `The models that had time may not have mentioned ${N} because few pages write about it. Getting into articles and comparison posts on other sites makes it more likely that future models will learn about it. Answers without search won't change until new models come out.`)
          : late
            ? l("최근에 연 것은 잘못이 아니라서 「고칠 것」에 넣지 않았어요. 검색하지 않은 답은 더 최근 글까지 학습한 새 모델이 나와야 바뀌어요. 지금은 웹을 검색한 답에 나오는 것부터 챙기는 편이 빨라요.", "Launching recently isn't a problem, so it isn't on your to-do list. Answers without search won't change until new models trained on more recent text come out. For now, it's quicker to work on showing up in answers that search the web.")
            : "";
    const ask = maybe.length ? l(`${a.y}년 몇 월에 열었는지 몰라서 판단하지 못한 모델이 있어요. 달까지 고르면 알 수 있어요.`, `We only know the year, so we can't tell for some models. Pick the month to find out.`) : "";
    why = [say, ask].filter(Boolean).join(" ");
    if (short.length) note += ` ${l("시간이 두 달이 안 되면 「짧았어요」로 적었어요.", "“Had little time” means less than two months.")}`;
    link = whole ? [u(LEARNED_PATH), l("연 달을 골라 확인하기", "Pick your launch month")] : [`${u(LEARNED_PATH)}?y=${a.y}&amp;m=${a.m}`, l("다른 AI까지 그림으로 보기", "See it on a chart with other AI models")];
  } else {
    title = l(`검색하지 않고 답한 AI는 ${monthText(lang, last)}까지의 글로만 학습했어요`, `Without search, these models only know what was written up to ${monthText(lang, last)}`);
    desc = l("검색하지 않으면 AI는 학습한 것만으로 답해요. 각 회사가 밝힌 학습 마감 뒤에 나온 서비스는 모르고, 그 전에 나왔어도 다룬 글이 적으면 기억하지 못할 수 있어요.", "Without search, AI answers only from what it learned. It doesn't know products launched after the training cutoff its maker published, and may not remember earlier ones that few pages wrote about.");
    const say = !counted ? "" : hits
      ? again(hits)
      : l(`${j("이", "가")} ${monthText(lang, last)} 뒤에 나왔다면 이 모델들은 아직 학습할 수 없었어요. 사이트를 고쳐도 검색하지 않은 답은 더 최근 글까지 학습한 새 모델이 나와야 바뀌어요.`, `If ${N} launched after ${monthText(lang, last)}, these models couldn't have learned it yet. Fixing your site won't change answers without search until newer models trained on more recent text come out.`);
    note = `${say ? `${say} ` : ""}${source}`;
    link = [u(LEARNED_PATH), l("서비스를 연 달을 넣어 확인하기", "Check with your launch month")];
  }

  const body = rows.map((r, i) => {
    const s = state(r), sep = span && i && rows[i - 1]!.m.ai !== r.m.ai ? ' class="ll-sep"' : "";
    return `<tr${sep}><th scope="row">${r.c ? `<a class="inline-link" href="${r.c.src}" target="_blank" rel="noopener">${modelName(r.m.id)}</a>` : modelName(r.m.id)}</th><td>${r.c ? knowsText(lang, r.c) : l("밝히지 않음", "Not published")}${r.c?.caveat ? `<small>${l(r.c.caveat[0], r.c.caveat[1])}</small>` : s ? "<br>" : ""}${s ? timeTag(l, s) : ""}</td>${counted ? `<td>${r.m.mem ? `${span && r.hit ? `<b>${r.hit}</b>` : r.hit} / ${r.m.mem.n}` : "–"}</td>` : ""}</tr>`;
  }).join("");
  const table = `<table class="name-table learned-table${span ? " ll-table" : ""}"><caption class="sr">${l("모델마다 학습을 마친 때와 검색 없이 나온 횟수", "Training cutoff and mentions without search, by model")}</caption><thead><tr><th scope="col">${l("모델", "Model")}</th><th scope="col">${l("학습 마감", "Learned up to")}</th>${counted ? `<th scope="col">${l("검색 없이 나온 답", "Mentioned without search")}</th>` : ""}</tr></thead><tbody>${body}</tbody></table>`;
  return `<article class="panel pad" id="learned"><h3 class="panel-title">${title}</h3><p class="panel-desc">${desc}</p>${table}${why ? `<p class="ll-why">${why}</p>` : ""}<div class="chart-note">${ico("info")}<p>${note}</p></div><a class="text-link" href="${link[0]}">${link[1]}${ico("right")}</a></article>`;
}
