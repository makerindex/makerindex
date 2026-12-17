// AI 모델의 학습 마감(회사가 밝힌 날짜)과 나온 때. 새 모델이 나오면 여기만 고친다.
// knows: 날짜를 밝히면 그날, 달만 밝히면 그 달의 마지막 날(monthOnly). Anthropic은 training data cutoff를 쓴다.
// 학습 마감을 밝히지 않은 모델(Gemini 3.5 Flash 등)은 넣지 않는다. 오래된 것부터 나온 순서대로.
export interface AiModel {
  name: string;
  knows: string;
  monthOnly?: boolean;
  out: string;
  src: string;
  /** 회사가 덧붙인 조건 [한국어, 영어] */
  caveat?: [string, string];
  /** API 모델 이름. 조사에 쓰는 모델만 적는다(리포트의 「AI 학습 마감」 장이 이것으로 찾는다) */
  api?: string;
}
export interface AiMaker {
  id: "chatgpt" | "claude" | "gemini";
  app: string;
  maker: string;
  models: AiModel[];
}

const O = "https://developers.openai.com/api/docs/models";
const A = "https://platform.claude.com/docs/en/models";
const T = "https://www.anthropic.com/transparency";
const G = "https://deepmind.google/models/model-cards";

export const CUTOFFS_CHECKED = "2026-12-16";
export const OPENAI_CHANGELOG = "https://developers.openai.com/api/docs/changelog";

export const AI_MAKERS: AiMaker[] = [
  {
    id: "chatgpt", app: "ChatGPT", maker: "OpenAI",
    models: [
      { name: "GPT-5", knows: "2024-09-30", out: "2025-08", src: `${O}/gpt-5` },
      { name: "GPT-5.2", knows: "2025-08-31", out: "2025-12", src: `${O}/gpt-5.2` },
      { name: "GPT-5.5", knows: "2025-12-01", out: "2026-04", src: `${O}/gpt-5.5` },
      { name: "GPT-5.6 Sol", knows: "2026-02-16", out: "2026-07", src: `${O}/gpt-5.6-sol` },
      { name: "GPT-6 Astra", knows: "2026-04-30", out: "2026-09", src: `${O}/gpt-6-astra` },
      { name: "GPT-6 Luna", knows: "2026-05-18", out: "2026-09", src: `${O}/gpt-6-luna`, api: "gpt-6-luna" },
      { name: "GPT-6.1 Terra", knows: "2026-06-01", out: "2026-10", src: O, api: "gpt-6.1-terra" },
      { name: "GPT-6.2 Sol", knows: "2026-06-01", out: "2026-11", src: `${O}/gpt-6.2-sol`, api: "gpt-6.2-sol" },
      { name: "GPT-6.3 Astra", knows: "2026-05-18", out: "2026-12", src: `${O}/gpt-6.3-astra` },
    ],
  },
  {
    id: "claude", app: "Claude", maker: "Anthropic",
    models: [
      { name: "Claude 3.7 Sonnet", knows: "2024-10-31", monthOnly: true, out: "2025-02", src: T },
      { name: "Claude Opus 4", knows: "2025-03-31", monthOnly: true, out: "2025-05", src: T },
      { name: "Claude Sonnet 4.5", knows: "2025-07-31", monthOnly: true, out: "2025-09", src: T },
      { name: "Claude Opus 4.5", knows: "2025-08-31", monthOnly: true, out: "2025-11", src: `${A}/opus-4-5/overview` },
      { name: "Claude Opus 4.7", knows: "2026-01-31", monthOnly: true, out: "2026-04", src: `${A}/opus-4-7/overview` },
      { name: "Claude Opus 5", knows: "2026-05-31", monthOnly: true, out: "2026-07", src: `${A}/opus-5/overview` },
      { name: "Claude Opus 5.5", knows: "2026-06-30", monthOnly: true, out: "2026-09", src: `${A}/opus-5-5/overview`, api: "claude-opus-5-5" },
      { name: "Claude Sonnet 5.5", knows: "2026-06-30", monthOnly: true, out: "2026-09", src: `${A}/overview`, api: "claude-sonnet-5-5" },
      { name: "Claude Haiku 5.5", knows: "2026-06-30", monthOnly: true, out: "2026-10", src: `${A}/overview`, api: "claude-haiku-5-5" },
      { name: "Claude Fable 5.2", knows: "2026-06-30", monthOnly: true, out: "2026-11", src: `${A}/fable-5-2/overview` },
    ],
  },
  {
    id: "gemini", app: "Gemini", maker: "Google",
    models: [
      { name: "Gemini 2.5 Pro", knows: "2025-01-31", monthOnly: true, out: "2025-03", src: "https://aistudio.google.com/docs/models/gemini-2.5-pro" },
      { name: "Gemini 3.6 Flash", knows: "2026-03-31", monthOnly: true, out: "2026-07", src: `${G}/gemini-3-6-flash/`, caveat: ["일부 분야는 2025년 1월까지", "Some topics only to January 2025"] },
      { name: "Gemini 3.5 Flash-Lite", knows: "2026-03-31", monthOnly: true, out: "2026-07", src: `${G}/gemini-3-5-flash-lite/`, caveat: ["일부 분야는 2025년 1월까지", "Some topics only to January 2025"], api: "gemini-3.5-flash-lite" },
      { name: "Gemini 3.8 Flash", knows: "2026-03-31", monthOnly: true, out: "2026-09", src: `${G}/gemini-3-8-flash/`, caveat: ["일부 분야는 2025년 1월까지", "Some topics only to January 2025"], api: "gemini-3.8-flash" },
      { name: "Gemini 4 Argon", knows: "2026-03-31", monthOnly: true, out: "2026-10", src: `${G}/gemini-4-argon/`, caveat: ["일부 분야는 더 예전까지", "Some topics less up to date"] },
      { name: "Gemini 4 Carbon", knows: "2026-03-31", monthOnly: true, out: "2026-11", src: `${G}/gemini-4-carbon/`, caveat: ["일부 분야는 더 예전까지", "Some topics less up to date"] },
      { name: "Gemini 4 Hydrogen", knows: "2026-03-31", monthOnly: true, out: "2026-11", src: `${G}/gemini-4-hydrogen/`, caveat: ["일부 분야는 더 예전까지", "Some topics less up to date"], api: "gemini-4-hydrogen" },
    ],
  },
];
