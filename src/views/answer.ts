// AI 검색이 인용하기 좋은 조각들(12/10 대표 확정, 시안 design/mockup-v1/CollectionAnswer.dc.html·Alternatives.dc.html)
// 모음 페이지와 「X 대신」 페이지가 함께 쓴다. 글과 숫자는 모두 카드에 적힌 사실을 세어서 만든다(AI가 쓰지 않음, 평가하지 않음).
import { html } from "hono/html";
import type { ToolChange } from "../db/collections";
import type { Platform, PublicTool } from "../db/tools";
import { type Lang, formatDate, pathFor, t } from "../i18n";
import { ownershipBadge, toolHref } from "./parts";

const A = {
  en: {
    facts: { total: "Tools listed here", verified: "Owner verified", free: "Price listed as free", oss: "Open source", links: "Links opening (checked weekly)" },
    factsNote: "This paragraph and these numbers are produced automatically by counting the facts on the cards. They are not written by AI and are not a rating.",
    link: { ok: (d: string) => `Opened ${d}`, fail: (d: string) => `Not opening since ${d}`, none: "Not checked yet" },
    linkCol: "Link check",
    faqH: "Frequently asked questions",
    faqNote: "The same questions appear on every page like this, answered from the cards. A question with no matching tool is left out.",
    q: {
      free: "Which tools are free?",
      oss: "Which tools are open source?",
      os: (os: string) => `Which tools work on ${os}?`,
      verified: "Which tools are verified by their makers?",
    },
    a: {
      list: (n: number, names: string) => `${n === 1 ? "1 tool" : `${n} tools`}: ${names}.`,
      freemium: (names: string) => ` Free to start, with some paid features: ${names}.`,
      noFree: "None is fully free.",
      allOs: (n: number) => `All ${n} tools here.`,
      verifiedHow: " Owners prove it with their site, a DNS record or their GitHub repository.",
    },
    ev: {
      label: "Evidence",
      link: "Main link:",
      verified: (d: string, how: string, repo = false) => `${repo ? "Repository" : "Owner"} verified${d ? ` ${d}` : ""} (${how})`,
      updated: (d: string) => `Card updated ${d}`,
      byMaker: "Published by the maker",
      imported: "Imported from a public list",
      source: "source",
    },
    changesH: "Recent changes",
    changesNote: "Shows up to the 5 most recent changes.",
    change: {
      added: (n: string) => `${n} added`,
      imported: (n: string) => `${n} added (imported from a public list)`,
      verified: (n: string) => `${n} owner verified`,
      updated: (n: string) => `${n} card updated`,
    } as Record<ToolChange["what"], (n: string) => string>,
    and: " and ",
  },
  ko: {
    facts: { total: "여기 있는 소프트웨어", verified: "소유자 확인됨", free: "무료로 적힌 것", oss: "오픈소스", links: "링크 열림 (주마다 확인)" },
    factsNote: "이 문단과 숫자는 카드에 적힌 사실을 세어서 자동으로 써요. AI가 쓴 글이나 평가가 아니에요.",
    link: { ok: (d: string) => `${d} 열림`, fail: (d: string) => `${d}부터 안 열림`, none: "확인 전" },
    linkCol: "링크 확인",
    faqH: "자주 묻는 질문",
    faqNote: "질문은 이런 페이지마다 같은 틀로 붙고, 답은 카드 사실로 자동으로 채워요. 해당하는 소프트웨어가 없으면 그 질문은 빠져요.",
    q: {
      free: "무료로 쓸 수 있는 소프트웨어는?",
      oss: "코드가 공개된(오픈소스) 소프트웨어는?",
      os: (os: string) => `${os}에서 쓸 수 있는 소프트웨어는?`,
      verified: "만든 사람이 직접 확인한 소프트웨어는?",
    },
    a: {
      list: (n: number, names: string) => `모두 ${n}개예요: ${names}.`,
      freemium: (names: string) => ` 무료로 시작하고 일부 기능이 유료인 소프트웨어: ${names}.`,
      noFree: "완전히 무료인 소프트웨어는 없어요.",
      allOs: (n: number) => `여기 있는 소프트웨어 ${n}개 모두 돼요.`,
      verifiedHow: " 소유자 확인은 공식 사이트(메타 태그·확인 파일), DNS 기록, GitHub 저장소로 증명해요.",
    },
    ev: {
      label: "근거",
      link: "대표 링크:",
      verified: (d: string, how: string, repo = false) => `${repo ? "저장소" : "소유자"} 확인${d ? ` ${d}` : ""} (${how})`,
      updated: (d: string) => `카드 갱신 ${d}`,
      byMaker: "만든 사람이 직접 올림",
      imported: "공개 목록에서 가져옴",
      source: "원본",
    },
    changesH: "최근 바뀐 점",
    changesNote: "최근 5건까지 보여요.",
    change: {
      added: (n: string) => `${n} 추가`,
      imported: (n: string) => `${n} 추가 (공개 목록에서 가져옴)`,
      verified: (n: string) => `${n} 소유자 확인`,
      updated: (n: string) => `${n} 카드 갱신`,
    } as Record<ToolChange["what"], (n: string) => string>,
    and: ", ",
  },
};
export const answerText = (lang: Lang) => A[lang];

export interface Facts {
  total: number;
  verified: number;
  free: number;
  oss: number;
  linksOk: number;
  latest: PublicTool | null;
}

export const linkOpens = (x: PublicTool) => !!x.link_ok_at && !x.link_fail_since;

export function factsFor(tools: PublicTool[]): Facts {
  return {
    total: tools.length,
    verified: tools.filter((x) => x.ownership === "verified").length,
    free: tools.filter((x) => x.pricing === "free").length,
    oss: tools.filter((x) => x.open_source).length,
    linksOk: tools.filter(linkOpens).length,
    latest: tools.reduce<PublicTool | null>((a, x) => (!a || x.updated_at > a.updated_at ? x : a), null),
  };
}

/** 「짧은 답」의 둘째 문장: 무료·주인 확인·오픈소스 개수(0인 것은 뺀다) */
export function countsSentence(lang: Lang, f: Facts, opts: { skipVerified?: boolean } = {}): string {
  const parts: [number, string, string][] = [
    [f.free, "free", "무료가"],
    [opts.skipVerified ? 0 : f.verified, "owner verified", "소유자가 직접 확인한 소프트웨어가"],
    [f.oss, "open source", "코드가 공개된 소프트웨어가"],
  ];
  const used = parts.filter(([n]) => n > 0);
  if (!used.length) return "";
  if (lang === "ko") return ` ${used.map(([n, , ko]) => `${ko} ${n}개`).join(", ")}예요.`;
  const items = used.map(([n, en]) => `${n} ${n === 1 ? "is" : "are"} ${en}`);
  const joined = items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}` : items[0];
  return ` Of these, ${joined}.`;
}

export function latestSentence(lang: Lang, f: Facts): string {
  if (!f.latest) return "";
  const d = formatDate(lang, f.latest.updated_at);
  return lang === "ko" ? ` 가장 최근에 갱신된 소프트웨어는 ${f.latest.name}(${d})예요.` : ` The most recently updated is ${f.latest.name} (${d}).`;
}

export function factsBox(lang: Lang, f: Facts) {
  const a = A[lang];
  const cell = (n: string | number, l: string) => html`<div class="fact"><span class="n">${n}</span><span class="l">${l}</span></div>`;
  return html`<div class="facts">${cell(f.total, a.facts.total)}${cell(f.verified, a.facts.verified)}${cell(f.free, a.facts.free)}${cell(f.oss, a.facts.oss)}${cell(`${f.linksOk}/${f.total}`, a.facts.links)}</div>`;
}

export function linkCell(lang: Lang, x: PublicTool) {
  const a = A[lang];
  if (x.link_fail_since) return html`<span class="bad">${a.link.fail(formatDate(lang, x.link_fail_since))}</span>`;
  if (x.link_ok_at) return html`<span class="okc">${a.link.ok(formatDate(lang, x.link_ok_at))}</span>`;
  return html`<span class="mut">${a.link.none}</span>`;
}

export interface Faq {
  q: string;
  a: string;
}

const FAQ_OS: Platform[] = ["windows", "macos", "linux"];

/** 카드 사실로만 답하는 질문들. 해당하는 도구가 없으면 그 질문은 뺀다 */
export function faqFor(lang: Lang, tools: PublicTool[]): Faq[] {
  const a = A[lang];
  const m = t(lang);
  const names = (xs: PublicTool[]) => xs.map((x) => x.name).join(", ");
  const out: Faq[] = [];
  const free = tools.filter((x) => x.pricing === "free");
  const freemium = tools.filter((x) => x.pricing === "freemium");
  if (free.length || freemium.length) {
    out.push({ q: a.q.free, a: `${free.length ? a.a.list(free.length, names(free)) : a.a.noFree}${freemium.length ? a.a.freemium(names(freemium)) : ""}` });
  }
  const oss = tools.filter((x) => x.open_source);
  if (oss.length) out.push({ q: a.q.oss, a: a.a.list(oss.length, oss.map((x) => (x.license ? `${x.name} (${x.license})` : x.name)).join(", ")) });
  for (const os of FAQ_OS) {
    const on = tools.filter((x) => x.platforms.includes(os));
    if (!on.length) continue;
    out.push({ q: a.q.os(m.platform[os] ?? os), a: on.length === tools.length ? a.a.allOs(tools.length) : a.a.list(on.length, names(on)) });
  }
  const verified = tools.filter((x) => x.ownership === "verified");
  if (verified.length) out.push({ q: a.q.verified, a: `${a.a.list(verified.length, names(verified))}${a.a.verifiedHow}` });
  return out;
}

export function faqSection(lang: Lang, faqs: Faq[]) {
  if (!faqs.length) return "";
  const a = A[lang];
  return html`<section class="card" aria-labelledby="h-faq">
<h2 id="h-faq">${a.faqH}</h2>
${faqs.map((f) => html`<div class="qa"><h3>${f.q}</h3><p>${f.a}</p></div>`)}
<p class="tiny mut" style="margin:0">${a.faqNote}</p>
</section>`;
}

/** schema.org FAQPage(같은 질문·답) */
export function faqJsonLd(faqs: Faq[]) {
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

/** 도구 한 줄 아래 「근거」 줄: 주인 확인(언제·무엇으로), 링크, 카드 갱신, 누가 올렸는지 */
export function evidenceLine(lang: Lang, x: PublicTool, verifiedAt: string | undefined) {
  const a = A[lang];
  const m = t(lang);
  const how = x.verify_method ? ((m.tool.verifyMethod as Record<string, string>)[x.verify_method] ?? x.verify_method) : "";
  const imported = x.source.startsWith("import");
  return html`<div class="ev"><b>${a.ev.label}</b>${x.ownership === "verified" ? html`<span>${a.ev.verified(formatDate(lang, verifiedAt), how, x.verify_method === "github_repo")}</span>` : ""}<span>${a.ev.link} ${linkCell(lang, x)}</span><span>${a.ev.updated(formatDate(lang, x.updated_at))}</span><span>${imported ? html`${a.ev.imported}${x.source_url ? html` · <a href="${x.source_url}" rel="nofollow noopener">${a.ev.source}</a>` : ""}` : a.ev.byMaker}</span></div>`;
}

/** 「하나씩 보기」 목록(근거 줄 포함) */
export function toolListWithEvidence(lang: Lang, tools: PublicTool[], verified: Record<string, string>, opts: { whoFor: string; details: string }) {
  return html`<ol class="rlist">${tools.map(
    (x) => html`<li class="ritem">
<div class="body">
<div class="line"><a class="name" href="${toolHref(lang, x.slug)}">${x.name}</a>${ownershipBadge(lang, x)}</div>
<p lang="en">${x.tagline}</p>
<p class="meta"><strong>${opts.whoFor}</strong> <span lang="en">${x.who_for}</span></p>
${evidenceLine(lang, x, verified[x.slug])}
</div>
<a class="btn" href="${toolHref(lang, x.slug)}" aria-label="${x.name}: ${opts.details}">${opts.details}</a>
</li>`,
  )}</ol>`;
}

export function changesSection(lang: Lang, changes: ToolChange[]) {
  if (!changes.length) return "";
  const a = A[lang];
  return html`<section class="card" style="flex:1 1 380px;min-width:0" aria-labelledby="h-log">
<h2 id="h-log">${a.changesH}</h2>
<ul class="log">${changes.map((c) => html`<li><time datetime="${c.at}">${formatDate(lang, c.at)}</time><a href="${toolHref(lang, c.slug)}">${a.change[c.what](c.name)}</a></li>`)}</ul>
<p class="tiny mut" style="margin:0">${a.changesNote}</p>
</section>`;
}

export const rankingHref = (lang: Lang) => pathFor(lang, "/ranking");
