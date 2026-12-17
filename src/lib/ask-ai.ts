// 무료 점검에서 AI 세 곳에 한 번씩 묻는 호출. 요청 모양은 조사 프로그램(scripts/measure/audit/providers.mjs)에서 실제로 동작한 것을 따른다.
// 웹 검색은 ChatGPT만 한다(비용, 2026-12-16 대표 결정). Gemini의 구글 검색은 약관 때문에 쓰지 않는다.
// 키는 `wrangler secret put`으로만 넣고, 오류 글에 요청 내용이나 키를 넣지 않는다.
import type { Lang } from "../i18n";
import { FREE_CHECK } from "./plans";

export type AskKeys = { OPENAI_API_KEY?: string; ANTHROPIC_API_KEY?: string; GEMINI_API_KEY?: string };
export type AiReply = { text: string; sources: string[]; searched: boolean; usd: number };
type Get = (url: string, init?: RequestInit) => Promise<Response>;

const TIMEOUT_MS = 90_000;
const MAX_OUT = 4000;
const MAX_SEARCHES = 3;
const SEARCH_FIRST = { ko: "", en: "" }; // 공개 사본에서는 비어 있다(운영 배포에서만 채움)

/** 100만 토큰당 달러와 검색 1번의 값(2026-12-14 공식 가격표). 조사 프로그램의 값과 같은지는 시험이 확인한다 */
export const PRICE: Record<string, { in: number; out: number; cached: number; search: number }> = {
  "gpt-6-luna": { in: 0.1, out: 0.5, cached: 0.01, search: 0.01 },
  "claude-haiku-5-5": { in: 0.1, out: 0.5, cached: 0.01, search: 0.01 },
  "gemini-3.5-flash-lite": { in: 0.3, out: 2.5, cached: 0.03, search: 0 },
};
export const ASK_AIS = Object.keys(FREE_CHECK.models);

const cost = (id: string, u: { in: number; out: number; cached?: number; searches?: number }) => {
  const p = PRICE[id]!;
  return ((u.in - (u.cached ?? 0)) * p.in + (u.cached ?? 0) * p.cached + u.out * p.out) / 1e6 + (u.searches ?? 0) * p.search;
};
/** 답이 오지 않았지만 청구됐을 수 있을 때 적어 둘 값(가장 비싼 경우) */
export const worstUsd = (id: string) => cost(id, id === "gpt-6-luna" ? { in: 40_000, out: MAX_OUT, searches: MAX_SEARCHES } : { in: 500, out: MAX_OUT });

/** billed: 회사가 요청을 거절해서 돈이 들지 않았으면 false */
export class AskError extends Error {
  constructor(message: string, readonly billed: boolean) {
    super(message);
  }
}

async function post(get: Get, url: string, headers: Record<string, string>, body: unknown): Promise<any> {
  let res: Response;
  try {
    res = await get(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (e) {
    throw new AskError(`no reply (${e instanceof Error ? e.name : "error"})`, true);
  }
  if (!res.ok) {
    await res.body?.cancel();
    throw new AskError(`HTTP ${res.status}`, false);
  }
  try {
    return await res.json();
  } catch {
    throw new AskError("unreadable reply", true);
  }
}

const plain = (text: string) =>
  text
    .replace(/^[ \t]*([-*_])(?:[ \t]*\1){2,}[ \t]*$/gm, "")
    .replace(/\s?\(\s*(?:\[[^\]]*\]\([^)\s]*\)[,;\s]*)+\)/g, "")
    .replace(/\[([^\]]*)\]\([^)\s]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, "$2")
    .replace(/^(\s*)[*•]\s+/gm, "$1- ")
    .replace(/(^|[^\p{L}\p{N}*\\])\*(?=[^\s*])([^*\n]*[^\s*])\*(?![A-Za-z0-9*])/gmu, "$1$2")
    .replace(/`([^`\n]+)`/g, "$1");

/** 출처 표시와 꾸밈 기호를 걷어 낸 글. 화면은 글자 그대로 보여 준다. 코드 상자 안의 글은 건드리지 않고 상자 기호만 뺀다 */
export const tidy = (text: string) =>
  text
    .split(/^[ \t]*```[^\n]*$/m)
    .map((part, i) => (i % 2 ? part : plain(part)))
    .join("")
    .replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, "\n\n")
    .trim();

/** 어디로 가는지 보이지 않는 줄인 주소. 출처로 보여 주지 않는다 */
const SHORT_LINKS = new Set(["t.co", "bit.ly", "goo.gl", "tinyurl.com", "ow.ly", "buff.ly", "lnkd.in"]);

/** 회사가 붙인 방문 표시(utm_source)를 떼고 중복을 없앤다 */
function links(urls: unknown[]): string[] {
  const out = new Set<string>();
  for (const raw of urls) {
    try {
      const u = new URL(String(raw));
      if ((u.protocol !== "https:" && u.protocol !== "http:") || SHORT_LINKS.has(u.hostname)) continue;
      u.searchParams.delete("utm_source");
      u.hash = "";
      out.add(u.href);
    } catch {
      // 주소 모양이 아니면 건너뜀
    }
  }
  return [...out].slice(0, 8);
}

async function call(id: string, question: string, lang: Lang, keys: AskKeys, get: Get): Promise<AiReply> {
  if (id.startsWith("gpt-")) {
    const r = await post(get, "https://api.openai.com/v1/responses", { authorization: `Bearer ${keys.OPENAI_API_KEY}` }, {
      model: id, input: question, instructions: SEARCH_FIRST[lang], max_output_tokens: MAX_OUT, store: false,
      tools: [{ type: "web_search" }], tool_choice: "auto", max_tool_calls: MAX_SEARCHES,
    });
    const texts: string[] = [], cited: unknown[] = [];
    let searches = 0;
    for (const o of r.output ?? []) {
      if (o.type === "web_search_call") searches++;
      if (o.type !== "message") continue;
      for (const c of o.content ?? []) {
        if (c.type === "refusal") texts.push(c.refusal ?? "");
        if (c.type !== "output_text") continue;
        texts.push(c.text ?? "");
        for (const a of c.annotations ?? []) if (a.type === "url_citation") cited.push(a.url);
      }
    }
    const u = r.usage ?? {};
    return { text: texts.join(""), sources: links(cited), searched: searches > 0, usd: cost(id, { in: u.input_tokens ?? 0, out: u.output_tokens ?? 0, cached: u.input_tokens_details?.cached_tokens ?? 0, searches }) };
  }
  if (id.startsWith("claude-")) {
    const r = await post(get, "https://api.anthropic.com/v1/messages", { "x-api-key": keys.ANTHROPIC_API_KEY ?? "", "anthropic-version": "2026-10-21" }, {
      model: id, max_tokens: MAX_OUT, output_config: { effort: "medium" }, messages: [{ role: "user", content: question }],
    });
    const text = (r.content ?? []).filter((b: any) => b.type === "text").map((b: any) => b.text ?? "").join("");
    return { text, sources: [], searched: false, usd: cost(id, { in: r.usage?.input_tokens ?? 0, out: r.usage?.output_tokens ?? 0 }) };
  }
  const r = await post(get, `https://generativelanguage.googleapis.com/v1beta/models/${id}:generateContent`, { "x-goog-api-key": keys.GEMINI_API_KEY ?? "" }, {
    contents: [{ role: "user", parts: [{ text: question }] }], generationConfig: { maxOutputTokens: MAX_OUT },
  });
  const text = (r.candidates?.[0]?.content?.parts ?? []).filter((p: any) => !p.thought).map((p: any) => p.text ?? "").join("");
  const u = r.usageMetadata ?? {};
  return { text, sources: [], searched: false, usd: cost(id, { in: u.promptTokenCount ?? 0, out: (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0), cached: u.cachedContentTokenCount ?? 0 }) };
}

/** 모델 하나에 한 번 묻는다. 답이 비어 있으면(거절 포함) 오류로 친다 */
export async function askAi(id: string, question: string, lang: Lang, keys: AskKeys, get: Get = (u, i) => fetch(u, i)): Promise<AiReply> {
  const r = await call(id, question, lang, keys, get);
  const text = tidy(r.text).slice(0, 8000);
  if (!text) throw new AskError("empty reply", true);
  return { ...r, text };
}
