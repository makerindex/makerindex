// 신고·내림 요청(/report?tool={slug}) — 확정 시안 design/mockup-v1/Report.dc.html. 로그인 없이.
import { html, raw } from "hono/html";
import { REPORT_KINDS, type ReportKind } from "../db/reports";
import { type Lang, pathFor } from "../i18n";
import { page } from "./layout";

const C = {
  en: {
    title: "Report or takedown request",
    lead: "No sign-in needed. A person at MakerIndex looks at it within 24 hours.",
    target: "About",
    imported: "imported from a public list",
    unverified: "ownership not verified yet",
    verified: "owner verified",
    kindLegend: "What is wrong?",
    kinds: {
      spam: ["Spam or ads", "Not a tool, or the same thing listed many times"],
      malware: ["Harmful software", "Installing it does harm or takes personal data"],
      wrong_info: ["Wrong information", "Description, price or link is not true"],
      takedown: ["It is mine, take it down (takedown request)", "You made it or hold the rights. Imported cards are hidden as soon as we receive the request"],
      other: ["Something else", ""],
    } as Record<ReportKind, [string, string]>,
    note: "Tell us more",
    noteHint: "Up to 1,000 characters. Do not write passwords or payment details.",
    email: "Email for our reply",
    emailHint2: "(required for takedown requests, optional otherwise)",
    emailHint: "Used only to reply. Never shown publicly, not even to the tool's owner.",
    claimHint: (href: string) => html`If you made it, you can also <a href="${href}">claim it</a> and change or hide it yourself.`,
    send: "Send",
    errors: {
      invalid_kind: "Choose what is wrong.",
      email_required: "A takedown request needs an email so we can reply.",
      invalid_email: "That email address does not look right.",
      too_many_reports: "Too many reports from here today. Please try again tomorrow.",
      not_found: "This tool is not listed.",
    } as Record<string, string>,
    sentH: "Received",
    sentP: (code: string, name: string, hidden: boolean, email: string | null) =>
      `Reference ${code}. ${hidden ? `Because it is a takedown request, ${name} is now hidden from lists, search and AI results. ` : ""}A person looks at it within 24 hours${email ? ` and replies to ${email} once it is handled` : ""}.`,
    back: "Back to tools",
  },
  ko: {
    title: "신고·게시 중단 요청",
    lead: "로그인 없이 보낼 수 있어요. 담당자가 24시간 안에 확인하고 처리해요.",
    target: "대상",
    imported: "공개 목록에서 가져온 소프트웨어",
    unverified: "소유자 확인 전",
    verified: "소유자 확인됨",
    kindLegend: "무엇이 문제인가요?",
    kinds: {
      spam: ["스팸·광고", "소프트웨어가 아니거나, 같은 걸 여러 번 올렸어요"],
      malware: ["위험한 프로그램", "설치하면 해를 끼치거나 개인정보를 빼 가요"],
      wrong_info: ["틀린 정보", "설명·가격·링크가 사실과 달라요"],
      takedown: ["내 서비스인데 내려 주세요 (게시 중단 요청)", "만든 사람이거나 권리자예요. 가져온 소프트웨어는 접수하면 바로 숨겨요"],
      other: ["그 밖의 문제", ""],
    } as Record<ReportKind, [string, string]>,
    note: "자세히 알려 주세요",
    noteHint: "1,000자까지. 비밀번호나 결제 정보는 쓰지 마세요.",
    email: "답장받을 이메일",
    emailHint2: "(게시 중단 요청은 필수, 나머지는 선택)",
    emailHint: "답장할 때만 쓰고, 공개하지 않아요. 소유자에게도 보여 주지 않아요.",
    claimHint: (href: string) => html`만든 사람이라면 내리는 대신 <a href="${href}">넘겨받아서</a> 직접 고치거나 내릴 수도 있어요.`,
    send: "보내기",
    errors: {
      invalid_kind: "무엇이 문제인지 골라 주세요.",
      email_required: "게시 중단 요청은 답장받을 이메일이 꼭 필요해요.",
      invalid_email: "이메일 주소가 올바르지 않아요.",
      too_many_reports: "오늘 여기서 보낸 신고가 너무 많아요. 내일 다시 보내 주세요.",
      not_found: "목록에 없는 소프트웨어예요.",
    } as Record<string, string>,
    sentH: "접수했어요",
    sentP: (code: string, name: string, hidden: boolean, email: string | null) =>
      `접수 번호 ${code}. ${hidden ? `게시 중단 요청이라 ${name} 카드를 지금 목록·검색·AI 결과에서 숨겼어요. ` : ""}24시간 안에 담당자가 확인하고${email ? `, 처리하면 ${email}으로 답장해 드려요` : " 처리해요"}.`,
    back: "소프트웨어 목록으로",
  },
};

export interface ReportPageData {
  lang: Lang;
  baseUrl: string;
  tool: { slug: string; name: string; ownership: string; source: string };
  values?: { kind?: string; note?: string; email?: string };
  error?: string;
  sent?: { code: string; autoHidden: boolean; email: string | null };
  loggedIn?: boolean;
}

export function reportPage(o: ReportPageData) {
  const c = C[o.lang];
  const t = o.tool;
  const v = o.values ?? {};
  const imported = t.source.startsWith("import");
  const state = t.ownership === "verified" ? c.verified : imported ? c.imported : c.unverified;

  const form = html`<form method="post" action="/report" class="card form report-form">
<input type="hidden" name="hl" value="${o.lang}"><input type="hidden" name="tool" value="${t.slug}">
<div class="target"><span class="small mut">${c.target}</span><strong>${t.name}</strong><span class="small mut">· ${state}</span></div>
${o.error ? html`<p class="err" role="alert">${c.errors[o.error] ?? o.error}</p>` : ""}
<fieldset><legend>${c.kindLegend}</legend>
${REPORT_KINDS.map((k) => {
    const [label, desc] = c.kinds[k];
    return html`<label class="opt"><input type="radio" name="kind" value="${k}" required${v.kind === k ? raw(" checked") : ""}><span>${label}${desc ? html`<small>${desc}</small>` : ""}</span></label>`;
  })}
</fieldset>
<div class="f"><label for="r-note">${c.note}</label><textarea id="r-note" name="note" rows="4" maxlength="1000">${v.note ?? ""}</textarea><span class="hint">${c.noteHint}</span></div>
<div class="f"><label for="r-email">${c.email} <span class="hint">${c.emailHint2}</span></label><input id="r-email" name="email" type="email" autocomplete="email" value="${v.email ?? ""}"${o.error === "email_required" || o.error === "invalid_email" ? raw(' aria-invalid="true"') : ""}><span class="hint">${c.emailHint}</span></div>
${t.ownership === "verified" ? "" : html`<p class="hint" style="margin:0">${c.claimHint(`/claim/${t.slug}`)}</p>`}
<div><button class="btn btn-navy" type="submit">${c.send}</button></div>
</form>`;

  const sent = o.sent
    ? html`<section class="card" role="status"><h2>${c.sentH}</h2><p>${c.sentP(o.sent.code, t.name, o.sent.autoHidden, o.sent.email)}</p><p><a href="${pathFor(o.lang, "/tools")}">${c.back}</a></p></section>`
    : "";

  const body = html`<div class="stack stats narrow">
<div>
<p class="crumb-dash">${t.ownership === "verified" || !o.sent?.autoHidden ? html`<a href="${pathFor(o.lang, `/tools/${t.slug}`)}">${t.name}</a>` : t.name} / ${c.title}</p>
<h1 class="page-h1">${c.title}</h1>
<p class="lead-p">${c.lead}</p>
</div>
${o.sent ? sent : form}
</div>`;

  return page({
    lang: o.lang,
    loggedIn: Boolean(o.loggedIn),
    // 언어를 바꿔도 어느 도구를 신고하던 중인지 잃지 않게
    path: `/report?tool=${encodeURIComponent(o.tool.slug)}`,
    baseUrl: o.baseUrl,
    title: `${c.title} · MakerIndex`,
    description: c.lead,
    noindex: true,
    body,
  });
}
