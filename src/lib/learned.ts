// 서비스를 연 달과 AI의 학습 마감을 비교한다(AI에게 묻지 않는 날짜 계산). 자료는 src/data/ai-cutoffs.ts
import { AI_MAKERS, type AiMaker, type AiModel } from "../data/ai-cutoffs";

/** 2026년 4월 = { y: 2026, m: 4 } */
export interface Month { y: number; m: number }
/** yes: 학습할 시간이 두 달 이상 · short: 두 달이 안 됨 · no: 연 달보다 먼저 학습을 마침 */
export type Learned = "yes" | "short" | "no";

/** 고르는 칸의 마지막 해. 「2017년 이전」으로 묶는다(지금 나온 AI는 모두 그 뒤까지 학습해서 결과가 같다. 신청·결제 시안과 같은 해) */
export const FIRST_YEAR = 2017;
/** 이만큼은 글이 쌓여야 「학습할 수 있었다」고 본다(마감 바로 전에 나온 글은 적게 들어갈 수 있어서) */
export const ENOUGH_MONTHS = 2;
/** 연 달부터, 글이 두 달 쌓인 뒤를 학습한 AI가 나올 때까지(2025-09~2026-03을 하루씩 계산한 회사별 가운데 값이 5.8~8.1개월) */
export const WAIT_MONTHS = [6, 8] as const;

export const monthIndex = (x: Month) => x.y * 12 + x.m - 1;
export const addMonths = (x: Month, n: number): Month => {
  const i = monthIndex(x) + n;
  return { y: Math.floor(i / 12), m: (i % 12) + 1 };
};
export const parseMonth = (s: string): Month => ({ y: Number(s.slice(0, 4)), m: Number(s.slice(5, 7)) });

/** 주소의 ?y=2026&m=4. 없거나 이상하면 null, 오늘보다 나중이면 "future" */
export function readLaunch(y: string | undefined, m: string | undefined, now: Month): Month | "future" | null {
  if (!/^\d{4}$/.test(y ?? "") || !/^\d{1,2}$/.test(m ?? "")) return null;
  const year = Number(y), x = { y: Math.max(year, FIRST_YEAR), m: Number(m) };
  if (year < 1990 || x.m < 1 || x.m > 12) return null;
  return monthIndex(x) > monthIndex(now) ? "future" : x;
}

const days = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 864e5;
/** 연 달의 15일로 보고, 학습을 마칠 때까지 몇 달이 있었나 */
export const monthsToLearn = (launch: Month, knows: string) =>
  (days(knows) - days(`${launch.y}-${String(launch.m).padStart(2, "0")}-15`)) / 30.44;
export function learned(launch: Month, model: AiModel): Learned {
  const n = monthsToLearn(launch, model.knows);
  return n >= ENOUGH_MONTHS ? "yes" : n >= 0 ? "short" : "no";
}

/** 주문에 적은 「처음 연 때」를 가장 이른 달과 늦은 달로: "2024-05" · "2024"(달을 모름) · "old"(2017년 이전). 없거나 모양이 다르면 null.
 *  until: 조사한 달. 그보다 늦게 열었을 수는 없다. parseMonth를 바로 쓰면 뒤의 두 모양이 「학습할 수 없었다」로 나온다 */
export function launchSpan(s: string | null | undefined, until: Month): [Month, Month] | null {
  if (s === "old") return [{ y: FIRST_YEAR, m: 1 }, { y: FIRST_YEAR, m: 12 }];
  const x = /^(20\d{2})(?:-(0[1-9]|1[0-2]))?$/.exec(s ?? "");
  if (!x) return null;
  const y = Number(x[1]), from = { y, m: Number(x[2] ?? 1) }, to = { y, m: Number(x[2] ?? 12) };
  return monthIndex(from) > monthIndex(until) ? null : [from, monthIndex(to) > monthIndex(until) ? until : to];
}
/** 그 사이 어느 달에 열었어도 같은 결과면 그 결과, 달에 따라 다르면 maybe */
export function learnedIn([from, to]: [Month, Month], model: AiModel): Learned | "maybe" {
  const x = learned(from, model);
  return x === learned(to, model) ? x : "maybe";
}

/** 그 회사에서 가장 최근까지 학습한 AI. 같으면 나중에 나온 쪽 */
export const latest = (maker: AiMaker): AiModel => maker.models.reduce((a, b) => (b.knows >= a.knows ? b : a));
/** 이 서비스를 학습할 수 있었던 첫 AI(먼저 나온 순서) */
export const firstToLearn = (maker: AiMaker, launch: Month) => maker.models.find((x) => learned(launch, x) === "yes") ?? null;

export const compare = (launch: Month) =>
  AI_MAKERS.map((maker) => {
    const now = latest(maker), first = firstToLearn(maker, launch);
    return { maker, now, state: learned(launch, now), first, firstIsOldest: first === maker.models[0] };
  });

/** 아직 아무 AI도 못 학습했을 때, 학습한 AI를 만날 것으로 어림하는 때. 지난 달은 잘라 낸다 */
export function expected(launch: Month, now: Month): [Month, Month] | null {
  const from = addMonths(launch, WAIT_MONTHS[0]), to = addMonths(launch, WAIT_MONTHS[1]), next = addMonths(now, 1);
  if (monthIndex(to) < monthIndex(next)) return null;
  return [monthIndex(from) < monthIndex(next) ? next : from, to];
}
