// 도구 페이지 맨 위 「X는 어떤 도구인가요?」 한 문단(12/10 대표 확정, 시안 design/mockup-v1/ToolAnswer.dc.html)
// AI 검색이 인용하기 좋게 질문에 바로 답하는 문단. 카드에 적힌 사실로만 자동으로 쓴다(AI가 쓰지 않음, 평가하지 않음).
import { html } from "hono/html";
import type { AltSummary } from "../db/alternatives";
import type { PublicTool } from "../db/tools";
import { type Lang, formatDate, t } from "../i18n";
import { altKey } from "../lib/card";
import { alternativesHref } from "./collections";

/** 한국어 받침이 있는지(조사 고르기). 영어 이름은 흔한 읽기로 어림한다 */
export function hasBatchim(word: string): boolean {
  const s = word.trim();
  const ch = s[s.length - 1] ?? "";
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
  if (/[0-9]/.test(ch)) return "013678".includes(ch);
  const low = s.toLowerCase();
  if (/(ng|ck|ob|ub|ab|eb|ib|ad|ed|od|ud|ag|og|ug|ig)$/.test(low)) return true;
  return /[lmnk]$/.test(low);
}
const josa = (word: string, withB: string, without: string) => (hasBatchim(word) ? withB : without);

export const ANSWER_TEXT = {
  en: {
    q: (n: string) => `What is ${n}?`,
    note: "This paragraph is written automatically from the facts on the card. It is not a rating or a recommendation.",
    chipNote: "A number means 3 or more tools list that name, so it has its own page. A dashed name has no page yet.",
    altLabel: "The maker says it can replace:",
    altChip: (n: string) => `Instead of ${n}`,
  },
  ko: {
    q: (n: string) => `${n}${josa(n, "은", "는")} 어떤 소프트웨어인가요?`,
    note: "이 문단은 카드에 적힌 사실로 자동으로 써요. 평가나 추천이 아니에요.",
    chipNote: "숫자가 붙은 이름을 누르면 그 제품을 대신할 수 있는 소프트웨어를 모아 볼 수 있어요. 점선으로 표시한 이름은 아직 페이지가 없어요.",
    altLabel: "만든 사람이 꼽은 대체 제품:",
    altChip: (n: string) => `${n} 대신`,
  },
};

const enList = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : (xs[0] ?? ""));
const article = (w: string) => (/^([aeiou]|MCP|AI)/i.test(w) ? "an" : "a");

/** 문단 글(글자만). 테스트와 JSON-LD가 같이 쓴다 */
export function toolAnswerText(lang: Lang, tool: PublicTool, verifiedAt: string | null): string {
  const m = t(lang);
  const kind = m.kind[tool.kind];
  const plats = tool.platforms.map((p) => m.platform[p] ?? p);
  const verified = tool.ownership === "verified";
  const how = m.tool.verifyMethod[tool.verify_method ?? ""] ?? "";
  const imported = tool.source === "import_github" || tool.source === "import_mcp_registry";
  const where = tool.source === "import_mcp_registry" ? "MCP Registry" : "GitHub";
  const out: string[] = [];

  if (lang === "ko") {
    out.push(`${tool.name}${josa(tool.name, "은", "는")} ${plats.length ? `${plats.join("·")}에서 쓰는 ` : ""}${kind}${josa(kind, "이에요", "예요")}.`);
    out.push(`${imported ? "카드의" : "만든 사람이 쓴"} 한 줄 소개는 “${tool.tagline}”예요.`);
    const price = { free: "무료예요.", freemium: "무료로 시작할 수 있고 일부 기능은 유료예요.", paid: "유료예요.", unknown: "" }[tool.pricing];
    if (price) out.push(price);
    if (tool.open_source) out.push(`코드가 공개돼 있어요${tool.license ? `(${tool.license})` : ""}.`);
    if (verified) {
      const d = formatDate(lang, verifiedAt);
      out.push(
        tool.verify_method === "github_repo"
          ? `${imported ? "공개 목록에서 가져온 뒤 만든 사람이" : "만든 사람이 직접 올렸고,"} ${d ? `${d}에 ` : ""}GitHub 저장소의 소유자임을 확인했어요.`
          : `${imported ? "공개 목록에서 가져온 뒤 만든 사람이" : "만든 사람이 직접 올렸고,"} ${d ? `${d}에 ` : ""}소유자 확인${how ? `(${how})` : ""}을 마쳤어요.`,
      );
    } else if (imported) {
      out.push(`공개 목록(${where})에서 가져와 AI가 요약한 정보예요.`);
    } else {
      out.push("만든 사람이 올렸고, 소유자 확인은 아직이에요.");
    }
    const parts: string[] = [];
    if (tool.link_fail_since) parts.push(`대표 링크가 ${formatDate(lang, tool.link_fail_since)}부터 열리지 않고`);
    else if (tool.link_ok_at) parts.push(`대표 링크는 ${formatDate(lang, tool.link_ok_at)}에 열렸고`);
    parts.push(`카드는 ${formatDate(lang, tool.updated_at)}에 갱신됐어요.`);
    out.push(parts.join(", "));
    if (tool.archived_at) out.push("지금은 보관된 소프트웨어라 기본 검색에는 나오지 않아요.");
    // 주의·경고 표시는 AI도 전하게 돼 있어서 답 예시에도 넣는다
    for (const c of tool.cautions) out.push(`${m.caution.label[c.topic]}: ${m.caution.text[c.topic]}`);
    return out.join(" ");
  }

  const kindLow = kind.toLowerCase().replace(/^mcp/, "MCP").replace(/^ai/, "AI");
  out.push(`${tool.name} is ${article(kindLow)} ${kindLow}${plats.length ? ` for ${enList(plats)}` : ""}.`);
  out.push(`${imported ? "The card's" : "The maker's"} one-line description: “${/[.!?]$/.test(tool.tagline) ? tool.tagline : `${tool.tagline}.`}”`);
  const price = { free: "It is free.", freemium: "It is free to start, with some paid features.", paid: "It is paid.", unknown: "" }[tool.pricing];
  if (price) out.push(price);
  if (tool.open_source) out.push(`The code is open source${tool.license ? ` (${tool.license})` : ""}.`);
  if (verified) {
    const d = formatDate(lang, verifiedAt);
    out.push(
      tool.verify_method === "github_repo"
        ? `${imported ? "It was imported from a public list, and the maker" : "The maker published it and"} verified ownership of its GitHub repository${d ? ` on ${d}` : ""}.`
        : `${imported ? "It was imported from a public list, and the maker" : "The maker published it and"} verified ownership${d ? ` on ${d}` : ""}${how ? ` (${how})` : ""}.`,
    );
  } else if (imported) {
    out.push(`It was imported from a public list (${where}) and summarized by AI.`);
  } else {
    out.push("The maker published it; ownership is not verified yet.");
  }
  const parts: string[] = [];
  if (tool.link_fail_since) parts.push(`The main link has not opened since ${formatDate(lang, tool.link_fail_since)}`);
  else if (tool.link_ok_at) parts.push(`The main link opened on ${formatDate(lang, tool.link_ok_at)}`);
  parts.push(`${parts.length ? "the card" : "The card"} was updated on ${formatDate(lang, tool.updated_at)}.`);
  out.push(parts.join(", and "));
  if (tool.archived_at) out.push("It is archived for now, so it is left out of default search.");
  for (const c of tool.cautions) out.push(`${m.caution.label[c.topic]}: ${m.caution.text[c.topic]}`);
  return out.join(" ");
}

export function toolAnswerQuestion(lang: Lang, name: string): string {
  return ANSWER_TEXT[lang].q(name);
}

/** 주인 확인된 도구만: 만든 사람이 적은 「대신할 수 있는 제품」. 페이지가 있는 이름은 링크로 */
function altRow(lang: Lang, tool: PublicTool, alts: AltSummary[]) {
  if (tool.ownership !== "verified" || !tool.alternative_to.length) return "";
  const s = ANSWER_TEXT[lang];
  const byKey = new Map(alts.map((a) => [a.key, a]));
  return html`<div class="ans-alts"><span class="mut">${s.altLabel}</span>${tool.alternative_to.map((name) => {
    const a = byKey.get(altKey(name));
    return a
      ? html`<a class="chip" href="${alternativesHref(lang, a.key)}">${s.altChip(name)} ${a.count}</a>`
      : html`<span class="chip chip-dashed">${name}</span>`;
  })}</div>`;
}

export function toolAnswerBox(lang: Lang, tool: PublicTool, verifiedAt: string | null, alts: AltSummary[]) {
  const s = ANSWER_TEXT[lang];
  const row = altRow(lang, tool, alts);
  return html`<section class="card ans" aria-labelledby="h-what-is">
<h2 id="h-what-is">${s.q(tool.name)}</h2>
<p class="ans-p">${toolAnswerText(lang, tool, verifiedAt)}</p>
${row}
<p class="tiny mut" style="margin:0">${s.note}${row ? ` ${s.chipNote}` : ""}</p>
</section>`;
}
