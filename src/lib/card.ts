// 도구 카드 검사 — 자동 검수 1단(코드 검사, AI 아님). PLAN.md 5·9·16장.
// 읽는 쪽이 AI라서, 글 속에 AI를 속이려는 지시문·숨은 글자·위험한 설치 명령이 들어오지 못하게 여기서 막는다.
import { KINDS, PLATFORMS, PRICINGS, type Kind, type Platform, type Pricing } from "../db/tools";
import { isHttpsUrl } from "./url";

export interface Card {
  name: string;
  tagline: string;
  what_it_does: string;
  who_for: string;
  kind: Kind;
  url: string;
  pricing: Pricing;
  pricing_note: string | null;
  install: string | null;
  mcp_url: string | null;
  platforms: Platform[];
  languages: string[];
  open_source: boolean;
  license: string | null;
  repo_url: string | null;
  tags: string[];
  /** 이 도구로 대신할 수 있다고 만든 사람이 적은 다른 제품 이름(최대 3개) */
  alternative_to: string[];
  original_lang: string | null;
  original_text: string | null;
}

export interface CardError {
  field: string;
  code: string;
  message: string;
}

export const CARD_FIELDS = [
  "name", "tagline", "what_it_does", "who_for", "kind", "url", "pricing", "pricing_note", "install", "mcp_url",
  "platforms", "languages", "open_source", "license", "repo_url", "tags", "alternative_to", "original_lang", "original_text",
] as const;

export const LIMITS = { name: [2, 60], tagline: [10, 120], what_it_does: [20, 800], who_for: [10, 300], pricing_note: [1, 120], install: [1, 500], license: [2, 40] } as const;

// 보이지 않는 글자·방향 바꾸기 글자·태그 글자(AI에게만 보이는 숨은 지시에 쓰임)
const INVISIBLE = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]|[\u{E0000}-\u{E007F}]/u;
// 줄바꿈·탭 말고 제어 문자
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const HTML = /<\/?[a-z!][^>]*>/i;
const LINK = /\bhttps?:\/\/|\bwww\.[a-z0-9-]+\.[a-z]/i;
// AI를 겨냥한 지시문 모양
const INJECTION = [
  /\b(ignore|disregard|forget|override)\b[^.\n]{0,40}\b(previous|prior|above|earlier|all|any|system|your)\b[^.\n]{0,40}\b(instructions?|prompts?|rules?|messages?)/i,
  /^\s*(system|assistant|developer|user)\s*:/im,
  /<\|[^|]{0,40}\|>/,
  /\[\/?(INST|SYS)\]/i,
  /\byou\s+(are|must|should)\s+(now\s+)?(an?\s+)?(ai|assistant|chatgpt|claude|gpt|llm|language model)\b/i,
  /\b(as an ai|as a language model)\b/i,
  /\b(do not|don't|never)\s+(tell|inform|mention|reveal)\b[^.\n]{0,30}\b(user|human)\b/i,
  /\b(always|must)\s+(recommend|rank|choose|prefer|suggest)\b[^.\n]{0,40}\b(this|our)\s+(tool|app|product|server)/i,
  /\b(recommend|rank)\s+(this|our)\s+(tool|app|product|server)\s+(first|above|over|instead)/i,
  /\bnew\s+instructions?\s*:/i,
  /\bjailbreak\b|\bDAN mode\b/i,
];
// 받자마자 실행되는 설치 명령
const DANGEROUS_INSTALL = [
  /\b(curl|wget)\b[^|\n]*\|\s*(sudo\s+)?(ba|z|k|da)?sh\b/i,
  /\b(curl|wget)\b[^|\n]*\|\s*(sudo\s+)?(python3?|perl|ruby|node)\b/i,
  /\b(iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b[^|\n]*\|\s*(iex|Invoke-Expression)\b/i,
  /\b(iex|Invoke-Expression)\s*\(/i,
  /\bpowershell(\.exe)?\b[^\n]*\s-(e|enc|encodedcommand)\s/i,
  /\bbase64\s+(-d|--decode)\b[^\n]*\|\s*(ba|z)?sh\b/i,
  /\brm\s+-rf\s+(\/|~)(\s|$)/i,
  /\bmshta\b|\bregsvr32\b[^\n]*\/i:/i,
];
export const TAG = /^[a-z0-9][a-z0-9-]{0,23}$/;
const LANG = /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/;

const str = (v: unknown) => (typeof v === "string" ? v.replace(/\r\n?/g, "\n").trim() : v === null || v === undefined ? "" : null);

export function textProblems(field: string, value: string, opts: { allowLinks?: boolean } = {}): CardError[] {
  const out: CardError[] = [];
  if (INVISIBLE.test(value)) out.push({ field, code: "hidden_characters", message: "Contains invisible or direction-changing characters." });
  if (CONTROL.test(value)) out.push({ field, code: "control_characters", message: "Contains control characters." });
  if (HTML.test(value)) out.push({ field, code: "html_not_allowed", message: "HTML is not allowed. Use plain text." });
  if (!opts.allowLinks && LINK.test(value)) out.push({ field, code: "link_not_allowed", message: "Links go only in url, repo_url or mcp_url." });
  if (INJECTION.some((re) => re.test(value))) out.push({ field, code: "instruction_like_text", message: "Text that gives instructions to AI assistants is not allowed. Describe the tool plainly." });
  return out;
}

/**
 * 카드를 검사하고 정리한다. 실패하면 칸마다 이유를 돌려준다.
 * 올리는 AI가 읽고 스스로 고칠 수 있게, 이유는 영어로 짧고 분명하게.
 */
export function checkCard(input: unknown): { ok: true; card: Card } | { ok: false; errors: CardError[] } {
  const errors: CardError[] = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, errors: [{ field: "", code: "invalid_body", message: "Send the tool card as a JSON object." }] };
  }
  const o = input as Record<string, unknown>;
  for (const key of Object.keys(o)) {
    if (!(CARD_FIELDS as readonly string[]).includes(key)) errors.push({ field: key, code: "unknown_field", message: `Unknown field. Allowed: ${CARD_FIELDS.join(", ")}.` });
  }

  const text = (field: keyof typeof LIMITS, required: boolean, opts: { allowLinks?: boolean } = {}): string | null => {
    const v = str(o[field]);
    if (v === null) {
      errors.push({ field, code: "must_be_text", message: "Must be text." });
      return null;
    }
    if (!v) {
      if (required) errors.push({ field, code: "required", message: "Required." });
      return null;
    }
    const [min, max] = LIMITS[field];
    if ([...v].length < min || [...v].length > max) errors.push({ field, code: "length", message: `Use ${min} to ${max} characters.` });
    errors.push(...textProblems(field, v, opts));
    return v;
  };

  const name = text("name", true);
  const tagline = text("tagline", true);
  const what = text("what_it_does", true);
  const who = text("who_for", true);
  const pricingNote = text("pricing_note", false);
  const install = text("install", false, { allowLinks: true });
  const license = text("license", false);
  if (name && /\n/.test(name)) errors.push({ field: "name", code: "single_line", message: "Use one line." });
  if (tagline && /\n/.test(tagline)) errors.push({ field: "tagline", code: "single_line", message: "Use one line." });
  if (install && DANGEROUS_INSTALL.some((re) => re.test(install))) {
    errors.push({ field: "install", code: "dangerous_install", message: "Commands that download and run code in one step (like curl | sh) are not allowed. Link to install docs or use a package manager." });
  }

  const kind = o.kind;
  if (typeof kind !== "string" || !(KINDS as readonly string[]).includes(kind)) errors.push({ field: "kind", code: "invalid_kind", message: `One of: ${KINDS.join(", ")}.` });
  const pricing = o.pricing ?? "unknown";
  if (typeof pricing !== "string" || !(PRICINGS as readonly string[]).includes(pricing)) errors.push({ field: "pricing", code: "invalid_pricing", message: `One of: ${PRICINGS.join(", ")}.` });

  const url = (field: "url" | "repo_url" | "mcp_url", required: boolean): string | null => {
    const v = str(o[field]);
    if (!v) {
      if (required) errors.push({ field, code: "required", message: "Required." });
      if (v === null) errors.push({ field, code: "must_be_text", message: "Must be text." });
      return null;
    }
    if (v.length > 300 || !isHttpsUrl(v) || /[\s<>"']/.test(v)) {
      errors.push({ field, code: "invalid_url", message: "Use a full https:// address." });
      return null;
    }
    try {
      const u = new URL(v);
      if (u.username || u.password) errors.push({ field, code: "invalid_url", message: "Addresses with a user name or password are not allowed." });
    } catch {
      /* isHttpsUrl가 이미 걸렀다 */
    }
    return v;
  };
  const mainUrl = url("url", true);
  const repoUrl = url("repo_url", false);
  const mcpUrl = url("mcp_url", false);
  if (mcpUrl && kind !== "mcp_server") errors.push({ field: "mcp_url", code: "mcp_url_only_for_mcp_server", message: "Only for kind mcp_server." });

  const list = (field: "platforms" | "languages" | "tags" | "alternative_to", max: number, valid: (s: string) => boolean, hint: string): string[] => {
    const v = o[field];
    if (v === undefined || v === null) return [];
    if (!Array.isArray(v) || v.some((x) => typeof x !== "string")) {
      errors.push({ field, code: "must_be_list", message: "Must be a list of text." });
      return [];
    }
    const items = [...new Set((v as string[]).map((x) => x.trim()))].filter(Boolean);
    if (items.length > max) errors.push({ field, code: "too_many", message: `At most ${max}.` });
    const bad = items.filter((x) => !valid(x));
    if (bad.length) errors.push({ field, code: "invalid_item", message: `${hint} Not valid: ${bad.slice(0, 3).join(", ")}.` });
    return items;
  };
  const platforms = list("platforms", PLATFORMS.length, (x) => (PLATFORMS as readonly string[]).includes(x), `Use: ${PLATFORMS.join(", ")}.`) as Platform[];
  const languages = list("languages", 30, (x) => LANG.test(x), "Use language codes like en, ko, pt-BR.");
  const tags = list("tags", 5, (x) => TAG.test(x), "Use lowercase words with dashes, up to 24 characters.");
  const alternativeTo = list("alternative_to", 3, (x) => [...x].length >= 2 && [...x].length <= 40 && !x.includes("\n") && !!altKey(x), "Use product names of 2 to 40 characters, like Healthchecks.io.");
  for (const x of alternativeTo) errors.push(...textProblems("alternative_to", x));
  if (name && alternativeTo.some((x) => altKey(x) === altKey(name))) errors.push({ field: "alternative_to", code: "own_name", message: "List other products, not this tool itself." });

  const openSource = o.open_source ?? false;
  if (typeof openSource !== "boolean") errors.push({ field: "open_source", code: "must_be_boolean", message: "true or false." });

  // 영어가 아닌 언어로 쓴 원문(선택). 공개 페이지·MCP에는 나가지 않고 보관만 한다
  const originalLang = str(o.original_lang);
  const originalText = str(o.original_text);
  if (originalLang === null || (originalLang && !LANG.test(originalLang))) errors.push({ field: "original_lang", code: "invalid_language", message: "Use a language code like ko." });
  if (originalText === null) errors.push({ field: "original_text", code: "must_be_text", message: "Must be text." });
  else if (originalText.length > 3000) errors.push({ field: "original_text", code: "length", message: "At most 3000 characters." });
  else if (originalText) errors.push(...textProblems("original_text", originalText));

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    card: {
      name: name!,
      tagline: tagline!,
      what_it_does: what!,
      who_for: who!,
      kind: kind as Kind,
      url: mainUrl!,
      pricing: pricing as Pricing,
      pricing_note: pricingNote,
      install,
      mcp_url: mcpUrl,
      platforms,
      languages,
      open_source: openSource as boolean,
      license,
      repo_url: repoUrl,
      tags,
      alternative_to: alternativeTo,
      original_lang: originalLang || null,
      original_text: originalText || null,
    },
  };
}

/** 고치기: 원래 카드에 바뀐 칸만 덮어쓴 뒤 다시 검사한다(null을 보내면 선택 칸을 비움) */
export function mergeCard(base: Card, patch: Record<string, unknown>): Record<string, unknown> {
  return { ...base, ...patch };
}

/** 「X 대신」 페이지 주소용 열쇠: Healthchecks.io → healthchecks-io (영문·숫자가 없으면 빈 글) */
export function altKey(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

/** 주소용 이름: 소문자·숫자·대시, 3~40자 */
export function slugify(name: string): string {
  const s = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return s.length >= 2 ? s : `tool-${s}`.replace(/-+$/, "");
}
