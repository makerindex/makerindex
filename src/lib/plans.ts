// AI 추천 조사의 가격과 분량. 요금을 보이는 곳은 모두 여기서 읽는다(개편안 5-3: 두 페이지가 같은 값을 쓰게).
// 근거: reports/조사 등급별 실행 설계안.md(2026-12-16 대표 확정). 30일 안 할인 다시 조사는 없앰(2026-12-16 대표 결정): 다시 물으려면 새로 신청한다. 바꿀 때는 옛 요금 글(src/views/policy.ts)과 조사 프로그램(scripts/measure/audit/plans.mjs)도 함께 본다.
import type { Lang } from "../i18n";

export const PLANS = {
  /** runs: 모델 등급마다 묻는 횟수. 다섯 가지 방식(ChatGPT·Claude는 웹 검색할 때와 안 할 때, Gemini는 안 할 때)마다 따로 센다 */
  basic: { won: 29_000, usd: 19, questions: 10, runs: { light: 2, mid: 2, top: 0 }, answers: 200, rivals: 3 },
  standard: { won: 69_000, usd: 49, questions: 20, runs: { light: 2, mid: 2, top: 1 }, answers: 500, rivals: 5 },
  /** 물어볼 AI 한 곳의 이용 조건을 확인한 뒤에 연다 */
  deep: { won: 139_000, usd: 99, questions: 30, answers: 960, rivals: 10 },
} as const;

/** 추천 질문을 묻는 모델과 상품마다 받는 답의 수. tier: 가벼운·중간·상위 모델을 상품이 커질수록 쌓는다(2026-12-16 대표 확정).
 *  2026-12-16 대표 지시로 화면에 이름을 적는다. 조사 프로그램(scripts/measure/audit)과 같은지는 audit.test.mjs가 확인한다 */
export const MODELS = [
  { id: "gpt-6-luna", ai: "ChatGPT", model: "GPT-6 Luna", full: "GPT-6 Luna", tier: "light", answers: { basic: 40, standard: 80, deep: 120 } },
  { id: "claude-haiku-5-5", ai: "Claude", model: "Haiku 5.5", full: "Claude Haiku 5.5", tier: "light", answers: { basic: 40, standard: 80, deep: 120 } },
  { id: "gemini-3.5-flash-lite", ai: "Gemini", model: "3.5 Flash-Lite", full: "Gemini 3.5 Flash-Lite", tier: "light", answers: { basic: 20, standard: 40, deep: 60 } },
  { id: "gpt-6.1-terra", ai: "ChatGPT", model: "GPT-6.1 Terra", full: "GPT-6.1 Terra", tier: "mid", answers: { basic: 40, standard: 80, deep: 120 } },
  { id: "claude-sonnet-5-5", ai: "Claude", model: "Sonnet 5.5", full: "Claude Sonnet 5.5", tier: "mid", answers: { basic: 40, standard: 80, deep: 120 } },
  { id: "gemini-3.8-flash", ai: "Gemini", model: "3.8 Flash", full: "Gemini 3.8 Flash", tier: "mid", answers: { basic: 20, standard: 40, deep: 60 } },
  { id: "gpt-6.2-sol", ai: "ChatGPT", model: "GPT-6.2 Sol", full: "GPT-6.2 Sol", tier: "top", answers: { basic: 0, standard: 40, deep: 120 } },
  { id: "claude-opus-5-5", ai: "Claude", model: "Opus 5.5", full: "Claude Opus 5.5", tier: "top", answers: { basic: 0, standard: 40, deep: 120 } },
  { id: "gemini-4-hydrogen", ai: "Gemini", model: "4 Hydrogen", full: "Gemini 4 Hydrogen", tier: "top", answers: { basic: 0, standard: 20, deep: 60 } },
] as const;
/** 무료 점검의 AI 답(2026-12-16 대표 결정). 이름 없이 묻는 질문 3개와 이름을 넣은 질문 1개를 가벼운 모델에게 한 번씩 묻는다.
 *  비용의 대부분이 웹 검색 요금이라 검색은 ChatGPT만 한다. open을 true로 바꾸면 화면의 「준비 중」이 사라진다: AI 답을 실제로 연 뒤에만 바꾼다 */
export const FREE_CHECK = {
  open: false as boolean,
  questions: 4,
  answers: 12,
  models: { "gpt-6-luna": 4, "claude-haiku-5-5": 4, "gemini-3.5-flash-lite": 4 } as Record<string, number>,
};
/** Google·Bing에 등록된 페이지 수(고객이 연결할 때만). 2026-12-17 대표가 PC·폰으로 확인한 뒤 공개(true): 화면의 「준비 중」이 사라지고 개인정보 처리방침의 글이 나온다.
 *  false로 되돌리면 다시 「준비 중」으로 보인다(연결 링크 자체는 wrangler.toml의 SEARCH_LINK가 켠다) */
export const SEARCH_CHECK = { open: true as boolean };
/** 사이트에서 바로 신청하고 카드로 결제하기. 실제로 켠 언어만 true로 바꾼다(wrangler.toml의 ORDERS와 같아야 함):
 *  「카드 결제는 준비 중」이 사라지고 신청 버튼이 신청 화면으로 간다 */
export const ORDER_OPEN = { ko: false as boolean, en: false as boolean };
/** 한국어 페이지의 결제를 맡는 곳. 2026-12-16 대표 결정: 처음에는 두 언어 모두 Polar로 받고(한국어는 원화), 토스는 준비만 해 둔다.
 *  "toss"로 바꾸면 결제 화면과 약관·개인정보·환불 안내의 글이 함께 바뀐다 */
export const KO_PAY = "polar" as "polar" | "toss";
/** 정밀에서 이용 조건을 확인하고 있는 AI 한 곳의 답 수. 화면에는 이름을 적지 않는다 */
export const DEEP_PENDING = 60;
const UPGRADE = { won: PLANS.standard.won - PLANS.basic.won, usd: PLANS.standard.usd - PLANS.basic.usd };

type Money = { won: number; usd: number };

/** 글에 넣는 가격 글자. Big은 가격표의 큰 글자(단위는 작게) */
export function prices(lang: Lang) {
  const won = (p: Money) => p.won.toLocaleString("en-US");
  const text = (p: Money) => (lang === "ko" ? `${won(p)}원` : `$${p.usd}`);
  const big = (p: Money) => (lang === "ko" ? `${won(p)}<small>원</small>` : `$${p.usd}<small> + tax</small>`);
  return {
    basic: text(PLANS.basic),
    standard: text(PLANS.standard),
    deep: text(PLANS.deep),
    basicBig: big(PLANS.basic),
    standardBig: big(PLANS.standard),
    deepBig: big(PLANS.deep),
    upgrade: text(UPGRADE),
  };
}
export type Prices = ReturnType<typeof prices>;
