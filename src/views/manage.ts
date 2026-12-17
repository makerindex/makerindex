// 도구 관리(/dashboard/tools/{slug}) — 확정 시안 design/mockup-v1/Manage.dc.html
// 카드 고치기 · 판 이력(되돌리기) · 내리기. 저장소 방식 도구는 고치기 칸 대신 안내를 보여 준다.
import { html, raw } from "hono/html";
import type { ManageTool, RevisionRow } from "../db/manage";
import type { Owner } from "../db/owners";
import { KINDS, PLATFORMS, PRICINGS } from "../db/tools";
import type { Card } from "../lib/card";
import { type Lang, pathFor, t } from "../i18n";
import { FIELD_EN, FIELD_KO, ownerBarFor } from "./dashboard";
import { page } from "./layout";
import { archiveBox } from "./archive-box";
import type { ArchiveNotice } from "../db/archive";
import { badgeByOf, badgeCodes, badgeSvg } from "./badge";
import { emptyFields, fillGuide } from "./guide";

export type ManageNotice = "saved" | "unchanged" | "held" | "reverted" | "hidden" | "unhidden" | "failed" | "verified" | "claimed" | "still_using" | "link_ok" | "link_bad";

const C = {
  en: {
    title: (n: string) => `Manage ${n}`,
    crumbTools: "My tools",
    crumb: "Manage",
    stats: "See results",
    publicPage: "Public page",
    checkSite: "Check my site for free",
    status: { pending: "Waiting for approval", published: "Public", hidden: "Hidden" } as Record<string, string>,
    hiddenBy: { owner: "you hid it", report: "hidden after a report", admin: "hidden by MakerIndex" } as Record<string, string>,
    verified: (m: string) => `Owner verified (${m})`,
    methods: { github_repo: "GitHub", well_known_file: "site", dns: "DNS" } as Record<string, string>,
    notVerified: "Owner not verified",
    verifyLink: "Verify ownership",
    rev: (n: number) => `current version ${n}`,
    notice: {
      saved: "Saved. The card is updated.",
      unchanged: "Nothing changed.",
      held: "Saved, but automatic review was unsure. A person at MakerIndex looks at it before it goes live. The current card stays until then.",
      reverted: "Reverted. That version is now the current one.",
      hidden: "Hidden. It no longer shows in lists, search, AI results or its page.",
      unhidden: "It is public again.",
      failed: "That did not work. Reload the page and try again.",
      verified: "Owner verified.",
      claimed: "This tool is now yours.",
      still_using: "Thanks. We won't ask again for a year.",
      link_ok: "The link opened. The link problem is cleared.",
      link_bad: "The link still doesn't open. Check the address, or fix the link on the card.",
    } as Record<ManageNotice, string>,
    repoH: "This tool comes from a GitHub repository",
    repoP: (repo: string) => html`The card comes from <code>makerindex.json</code> in <code>${repo}</code>. A change here would be overwritten the next time the repository changes, so ask your AI to change that file. You can hide and revert here.`,
    editH: "Edit the card",
    editNote: "Usually your AI does this. Use it only to change things yourself.",
    errorsH: "Fix these and save again:",
    hint: { tagline: "(English, 10–120 characters)", what_it_does: "(20–800)", who_for: "(10–300)", platforms: "(comma separated)", tags: "(up to 5)", languages: "(codes like en, ko)", alternative_to: "(other products, comma separated, up to 3; shown only when owner verified)" } as Record<string, string>,
    more: "More fields (install, MCP address, license, repository, languages, can replace)",
    reviewNote: "Saving runs the same automatic review as AI posts. Links in text, HTML and text that looks like instructions to an AI are refused.",
    save: "Save",
    cancel: "Cancel",
    histH: "Version history",
    histP: "Each change adds a version. Reverting puts that version's content in as a new version (history is never deleted).",
    cols: ["Version", "When", "By", "What changed", ""],
    by: (r: RevisionRow) =>
      ({ agent: `${r.by.name} (agent)`, owner: `${r.by.name} (you)`, repo: `GitHub repository ${r.by.name}`, revert: `Reverted to version ${r.revertedFrom}`, admin: "MakerIndex", import: "Imported from a public list" })[r.by.kind],
    first: "First version",
    current: "current",
    waiting: "waiting",
    rejected: "rejected",
    revert: "Revert to this version",
    hideH: "Hide",
    hideP: "Hiding takes it out of lists, search, AI results and its public page at once. The card and its history stay, so you can make it public again any time.",
    hide: "Hide this tool",
    unhide: "Make it public again",
    hiddenP: "It is hidden. Make it public again whenever you like.",
    reportHiddenP: "It was hidden after a report. A person at MakerIndex looks at it within 24 hours.",
    adminHiddenP: "MakerIndex hid it. Write to us from the takedown page if you think this is a mistake.",
    pendingP: "It goes public when you approve it on the dashboard.",
    pendingLink: "Waiting for approval",
    badgeH: "Add a badge",
    badgeP: "Put it on your site or README, and visitors can see right away that the maker verified this listing. Clicking it opens your page on MakerIndex.",
    badgeHtml: "On a website (HTML)",
    badgeMd: "In a repository README (Markdown)",
    badgeDark: "For a dark background",
    copy: "Copy",
    copied: "Copied",
    badgeClicks: (n: number) => html`<strong>${n}</strong> ${n === 1 ? "person" : "people"} came in through the badge in the last 30 days`,
    badgeStats: "See results",
    badgeArchived: "The tool is archived, so the badge shows \"Listed\" without the check mark until it comes back.",
    badgeNotes: [
      "A badge does not change the order on MakerIndex. Paying does not either.",
      "Loading the badge picture stores nothing about visitors (no cookies). Only clicks through the badge are counted.",
      "You can also ask your AI: \"Add the MakerIndex badge to the README.\" The AI guide has the same code.",
    ],
    badgeNeedVerify: "Verify ownership and your badge is ready right away. It shows visitors that the maker verified this listing.",
    badgeVerify: "Verify ownership",
  },
  ko: {
    title: (n: string) => `${n} 관리`,
    crumbTools: "내 서비스",
    crumb: "관리",
    stats: "통계 보기",
    publicPage: "공개 페이지 보기",
    checkSite: "내 사이트 무료 점검",
    status: { pending: "승인 대기", published: "공개", hidden: "숨김" } as Record<string, string>,
    hiddenBy: { owner: "내가 게시 중단", report: "신고로 잠깐 숨김", admin: "MakerIndex가 숨김" } as Record<string, string>,
    verified: (m: string) => `소유자 확인됨(${m})`,
    methods: { github_repo: "GitHub", well_known_file: "사이트", dns: "DNS" } as Record<string, string>,
    notVerified: "소유자 미확인",
    verifyLink: "소유자 확인하기",
    rev: (n: number) => `현재 버전 ${n}`,
    notice: {
      saved: "저장했어요. 카드가 바뀌었어요.",
      unchanged: "바뀐 곳이 없어요.",
      held: "저장했지만 자동 검사만으로 판단하기 어려웠어요. 담당자가 확인한 뒤에 바뀌고, 그때까지는 지금 카드가 그대로 보여요.",
      reverted: "되돌렸어요. 그 버전이 현재 버전이 됐어요.",
      hidden: "내렸어요. 목록·검색·AI 결과와 공개 페이지에서 빠졌어요.",
      unhidden: "다시 공개했어요.",
      failed: "처리하지 못했어요. 페이지를 새로 고친 뒤 다시 해 주세요.",
      verified: "소유자 확인됐어요.",
      claimed: "이제 내 서비스예요.",
      still_using: "고마워요. 1년 동안 다시 묻지 않아요.",
      link_ok: "링크가 열렸어요. 링크 문제를 지웠어요.",
      link_bad: "아직 링크가 열리지 않아요. 주소를 확인하거나 카드의 링크를 고쳐 주세요.",
    } as Record<ManageNotice, string>,
    repoH: "이 서비스는 GitHub 저장소에서 올라와요",
    repoP: (repo: string) => html`카드는 저장소 <code>${repo}</code>의 <code>makerindex.json</code>에서 와요. 여기서 고치면 다음에 저장소가 바뀔 때 덮어써지니, 내 AI에게 그 파일을 고쳐 달라고 하세요. 내리기와 되돌리기는 여기서 할 수 있어요.`,
    editH: "카드 고치기",
    editNote: "보통은 내 AI가 고쳐요. 직접 고칠 때만 쓰세요.",
    errorsH: "아래를 고친 뒤 다시 저장해 주세요:",
    hint: { tagline: "(영어, 10~120자)", what_it_does: "(20~800자)", who_for: "(10~300자)", platforms: "(쉼표로)", tags: "(5개까지)", languages: "(en, ko 같은 코드)", alternative_to: "(다른 제품 이름, 쉼표로, 3개까지 · 소유자 확인된 서비스만 보여요)" } as Record<string, string>,
    more: "항목 더 보기 (설치 방법·MCP 주소·라이선스·저장소·언어·대체 제품)",
    reviewNote: "저장하면 AI가 쓴 글과 똑같이 자동 검사를 거쳐요. 링크·HTML·AI에게 하는 지시처럼 보이는 글은 막혀요.",
    save: "저장하기",
    cancel: "취소",
    histH: "버전 기록",
    histP: "고칠 때마다 버전이 하나씩 쌓여요. 이전 버전으로 되돌리면 그 내용이 새 버전으로 올라가요(이력은 지워지지 않아요).",
    cols: ["버전", "언제", "누가", "바뀐 칸", ""],
    by: (r: RevisionRow) =>
      ({ agent: `${r.by.name} (에이전트)`, owner: `${r.by.name} (나)`, repo: `GitHub 저장소 ${r.by.name}`, revert: `버전 ${r.revertedFrom}(으)로 되돌림`, admin: "MakerIndex", import: "공개 목록에서 가져옴" })[r.by.kind],
    first: "처음 올림",
    current: "현재 버전",
    waiting: "승인 대기",
    rejected: "거절함",
    revert: "이 버전으로 되돌리기",
    hideH: "내리기",
    hideP: "내리면 목록·검색·AI 결과와 공개 페이지에서 바로 빠져요. 카드와 이력은 남아 있어서 언제든 다시 올릴 수 있어요.",
    hide: "이 서비스 내리기",
    unhide: "다시 공개하기",
    hiddenP: "지금 내려 둔 서비스예요. 언제든 다시 공개할 수 있어요.",
    reportHiddenP: "신고가 들어와 잠깐 숨겼어요. 담당자가 24시간 안에 확인해요.",
    adminHiddenP: "MakerIndex가 숨긴 서비스예요. 잘못됐다면 게시 중단 요청 페이지로 알려 주세요.",
    pendingP: "대시보드에서 승인하면 공개돼요.",
    pendingLink: "승인 대기 보기",
    badgeH: "배지 달기",
    badgeP: "내 사이트나 README에 붙이면 만든 사람이 직접 확인한 서비스라는 것을 방문자가 바로 알 수 있어요. 배지를 누르면 MakerIndex에 있는 내 서비스 페이지가 열려요.",
    badgeHtml: "웹사이트에 (HTML)",
    badgeMd: "저장소 README에 (Markdown)",
    badgeDark: "어두운 배경용",
    copy: "복사",
    copied: "복사됨",
    badgeClicks: (n: number) => html`<strong>${n}</strong>명 · 지난 30일 배지를 눌러 들어온 사람`,
    badgeStats: "통계 화면 보기",
    badgeArchived: "지금은 보관된 서비스라, 다시 돌아올 때까지 배지가 체크 없이 「Listed」로 보여요.",
    badgeNotes: [
      "배지를 달아도 MakerIndex 안의 순서는 바뀌지 않아요. 돈을 내도 마찬가지예요.",
      "배지 그림을 불러올 때 방문자 정보는 저장하지 않아요(쿠키 없음). 세는 것은 배지를 눌러 들어온 수뿐이에요.",
      "내 AI에게 「MakerIndex 배지를 README에 달아 줘」라고 해도 돼요. AI 안내서에 같은 코드가 있어요.",
    ],
    badgeNeedVerify: "소유자 확인을 마치면 배지가 바로 생겨요. 만든 사람이 직접 확인한 서비스라는 것을 방문자에게 보여 줄 수 있어요.",
    badgeVerify: "소유자 확인하기",
  },
};

export interface ManagePageData {
  lang: Lang;
  baseUrl: string;
  owner: Owner & { provider: string };
  tool: ManageTool;
  revisions: RevisionRow[];
  notice?: ManageNotice;
  /** 보관됨·보관 예정 안내(PLAN.md 21장) */
  archive?: ArchiveNotice;
  /** 지난 30일 배지를 눌러 들어온 사람 수 */
  badgeClicks?: number;
  /** 저장 실패 때: 보낸 값과 고칠 칸 */
  form?: Record<string, unknown>;
  errors?: { field: string; code: string; message: string }[];
}

const listText = (v: unknown) => (Array.isArray(v) ? v.join(", ") : typeof v === "string" ? v : "");

export function managePage(o: ManagePageData) {
  const c = C[o.lang];
  const m = t(o.lang);
  const F = o.lang === "ko" ? FIELD_KO : FIELD_EN;
  const tool = o.tool;
  const base = `/dashboard/tools/${tool.slug}`;
  const dash = pathFor(o.lang, "/dashboard");
  const fmt = new Intl.DateTimeFormat(o.lang === "ko" ? "ko-KR" : "en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" });
  const hl = html`<input type="hidden" name="hl" value="${o.lang}">`;
  const current = o.revisions.find((r) => r.current);

  // 저장 실패면 보낸 값을, 아니면 지금 카드를 칸에 넣는다
  const v: Record<string, unknown> = o.form ?? (tool.card as unknown as Record<string, unknown>);
  const bad = new Set((o.errors ?? []).map((e) => e.field));
  const input = (name: keyof Card, type = "text") =>
    html`<div class="f"><label for="f-${name}">${F[name] ?? name}${c.hint[name] ? html` <span class="hint">${c.hint[name]}</span>` : ""}</label><input id="f-${name}" name="${name}" type="${type}" value="${listText(v[name]) || ""}"${bad.has(name) ? raw(' aria-invalid="true"') : ""}></div>`;
  const area = (name: keyof Card, rows = 4) =>
    html`<div class="f"><label for="f-${name}">${F[name] ?? name}${c.hint[name] ? html` <span class="hint">${c.hint[name]}</span>` : ""}</label><textarea id="f-${name}" name="${name}" rows="${rows}"${bad.has(name) ? raw(' aria-invalid="true"') : ""}>${String(v[name] ?? "")}</textarea></div>`;
  const select = (name: "kind" | "pricing", options: readonly string[], labels: Record<string, string>) =>
    html`<div class="f"><label for="f-${name}">${F[name]}</label><select id="f-${name}" name="${name}">${options.map((x) => html`<option value="${x}"${v[name] === x ? raw(" selected") : ""}>${labels[x] ?? x}</option>`)}</select></div>`;

  const statusLine = html`<p class="small" style="margin:0"><span class="${tool.status === "published" ? "st-ok" : "st-warn"}">${c.status[tool.status]}</span>${tool.status === "hidden" && tool.hidden_by ? ` (${c.hiddenBy[tool.hidden_by]})` : ""}
· ${tool.ownership === "verified" ? c.verified(c.methods[tool.verify_method ?? ""] ?? "") : html`${c.notVerified} · <a href="${pathFor(o.lang, `${base}/verify`)}">${c.verifyLink}</a>`}${current ? ` · ${c.rev(current.rev)}` : ""}</p>`;

  const notice = o.notice
    ? html`<div class="${o.notice === "failed" ? "err" : "note"}" role="status">${c.notice[o.notice]}</div>`
    : "";

  const missing = tool.status === "hidden" ? [] : emptyFields(tool.card, tool.ownership === "verified");
  const editBox =
    tool.publish_method === "repo"
      ? html`<section class="card note-card" id="edit"><h2>${c.repoH}</h2><p>${c.repoP(tool.github_repo ?? "")}</p></section>`
      : html`<section class="card" id="edit">
<div class="sec-row"><h2>${c.editH}</h2><span class="small mut">${c.editNote}</span></div>
${o.errors?.length
    ? html`<div class="err" role="alert"><strong>${c.errorsH}</strong><ul>${o.errors.map((e) => html`<li>${e.field ? html`${F[e.field] ?? e.field}: ` : ""}${e.message}</li>`)}</ul></div>`
    : ""}
<form method="post" action="${base}/edit" class="form">${hl}
<div class="grid2">${input("name")}${input("url", "url")}</div>
${input("tagline")}
${area("what_it_does", 5)}
${area("who_for", 3)}
<div class="grid2">${select("kind", KINDS, m.kind as Record<string, string>)}${select("pricing", PRICINGS, m.pricing as Record<string, string>)}${input("platforms")}${input("tags")}</div>
<p class="tiny mut" style="margin:0">${o.lang === "ko" ? "OS" : "Platforms"}: ${PLATFORMS.join(", ")}</p>
<details id="more"${missing.length || ["install", "mcp_url", "license", "repo_url", "languages", "pricing_note", "alternative_to"].some((k) => bad.has(k)) ? raw(" open") : ""}><summary>${c.more}</summary>
<div class="grid2" style="margin-top:12px">${input("pricing_note")}${input("license")}${input("repo_url", "url")}${input("mcp_url", "url")}${input("languages")}${input("alternative_to")}
<div class="f"><label class="check"><input type="checkbox" name="open_source" value="1"${v.open_source === true || v.open_source === "1" ? raw(" checked") : ""}> ${F.open_source}</label></div></div>
${area("install", 3)}
</details>
<p class="small mut" style="margin:0">${c.reviewNote}</p>
<div class="acts-row"><button class="btn btn-navy" type="submit">${c.save}</button><a class="btn" href="${pathFor(o.lang, base)}">${c.cancel}</a></div>
</form>
</section>`;

  const history = html`<section class="card" id="history">
<h2>${c.histH}</h2>
<p class="small mut">${c.histP}</p>
<div class="tbl-wrap"><table class="tbl">
<thead><tr>${c.cols.map((h) => html`<th>${h}</th>`)}</tr></thead>
<tbody>${o.revisions.map((r) => {
    const dim = r.state === "rejected" ? raw(' class="mut"') : "";
    const changed = r.changed.length ? r.changed.map((f) => F[f] ?? f).join(" · ") : r.rev === 1 ? c.first : "–";
    const tag = r.current
      ? html` <span class="tag tag-ok">${c.current}</span>`
      : r.state === "pending"
        ? html` <span class="tag tag-edit">${c.waiting}</span>`
        : r.state === "rejected"
          ? html` <span class="tag">${c.rejected}</span>`
          : "";
    return html`<tr${dim}><td>${r.current ? html`<strong>${r.rev}</strong>` : r.state === "rejected" ? "–" : r.rev}</td><td class="nowrap">${fmt.format(new Date(r.created_at))}</td><td>${c.by(r)}</td><td>${changed}${tag}</td>
<td class="nowrap">${r.revertible ? html`<form method="post" action="${base}/revert/${r.rev}" class="inline">${hl}<button class="btn btn-sm" type="submit">${c.revert}</button></form>` : ""}</td></tr>`;
  })}</tbody></table></div>
</section>`;

  const hideBox =
    tool.status === "published"
      ? html`<section class="card warn-card" id="hide"><h2>${c.hideH}</h2><p class="small">${c.hideP}</p><form method="post" action="${base}/hide" class="inline">${hl}<button class="btn btn-warn" type="submit">${c.hide}</button></form></section>`
      : tool.status === "hidden"
        ? html`<section class="card warn-card" id="hide"><h2>${c.hideH}</h2>${tool.hidden_by === "owner" || tool.hidden_by === null
            ? html`<p class="small">${c.hiddenP}</p><form method="post" action="${base}/unhide" class="inline">${hl}<button class="btn btn-navy" type="submit">${c.unhide}</button></form>`
            : html`<p class="small">${tool.hidden_by === "report" ? c.reportHiddenP : c.adminHiddenP}</p>`}</section>`
        : html`<section class="card" id="hide"><p class="small" style="margin:0">${c.pendingP} <a href="${dash}#pending">${c.pendingLink}</a></p></section>`;

  // 주인 확인 배지(시안 design/mockup-v1/Badge.dc.html). 공개된 도구에만
  const by = badgeByOf(tool.verify_method);
  const codes = badgeCodes(o.baseUrl, tool.slug, by);
  const badgeBox =
    tool.status !== "published"
      ? ""
      : tool.ownership !== "verified"
        ? html`<section class="card" id="badge"><h2>${c.badgeH}</h2><div class="acts-row" style="align-items:center"><p style="margin:0;flex:1 1 420px">${c.badgeNeedVerify}</p><a class="btn btn-navy" href="${pathFor(o.lang, `${base}/verify`)}">${c.badgeVerify}</a></div></section>`
        : html`<section class="card" id="badge"><h2>${c.badgeH}</h2>
<p>${c.badgeP}</p>
<div class="badge-prev">${raw(badgeSvg(tool.life.archived_at ? "listed" : "verified", "card", "light", by))}<span class="dark">${raw(badgeSvg(tool.life.archived_at ? "listed" : "verified", "card", "dark", by))}</span>${raw(badgeSvg(tool.life.archived_at ? "listed" : "verified", "flat", "light", by))}</div>
${tool.life.archived_at ? html`<p class="small">${c.badgeArchived}</p>` : ""}
<div class="badge-codes">
<div><label for="badge-html"><strong>${c.badgeHtml}</strong></label><textarea id="badge-html" class="code" readonly rows="3" data-main="${codes.html}" data-alt="${codes.htmlDark}">${codes.html}</textarea>
<div class="acts-row" style="align-items:center"><button class="btn btn-navy" type="button" data-copy-from="badge-html" data-copied="${c.copied}">${c.copy}</button><label class="check"><input type="checkbox" data-swap="badge-html"> ${c.badgeDark}</label></div></div>
<div><label for="badge-md"><strong>${c.badgeMd}</strong></label><textarea id="badge-md" class="code" readonly rows="3">${codes.markdown}</textarea>
<div class="acts-row"><button class="btn btn-navy" type="button" data-copy-from="badge-md" data-copied="${c.copied}">${c.copy}</button></div></div>
</div>
<p class="small" style="margin:0">${c.badgeClicks(o.badgeClicks ?? 0)} · <a href="${pathFor(o.lang, `${base}/stats`)}">${c.badgeStats}</a></p>
<ul class="small mut" style="margin:0;padding-left:20px">${c.badgeNotes.map((x) => html`<li>${x}</li>`)}</ul>
</section>`;

  const body = html`<div class="stack dash stats">
<div>
<p class="crumb-dash"><a href="${dash}#tools">${c.crumbTools}</a> / ${tool.status === "published" ? html`<a href="${pathFor(o.lang, `/tools/${tool.slug}`)}">${tool.name}</a>` : tool.name} / ${c.crumb}</p>
<div class="stats-head"><h1>${c.title(tool.name)}</h1><div class="acts-row"><a class="btn" href="${pathFor(o.lang, `${base}/stats`)}">${c.stats}</a>${tool.status === "published" ? html`<a class="btn" href="${pathFor(o.lang, `/tools/${tool.slug}`)}">${c.publicPage}</a>` : ""}<a class="btn" href="${pathFor(o.lang, "/makers/check")}?url=${encodeURIComponent(tool.card.url)}">${c.checkSite}</a></div></div>
${statusLine}
</div>
${notice}
${archiveBox({ lang: o.lang, slug: tool.slug, url: tool.card.url, repo: tool.publish_method === "repo", notice: o.archive ?? null, failSince: tool.life.link_fail_since })}
${fillGuide(o.lang, missing, F, tool.publish_method === "repo")}
${editBox}
${badgeBox}
${history}
${hideBox}
</div>`;

  return page({
    lang: o.lang,
    path: base,
    baseUrl: o.baseUrl,
    title: `${c.title(tool.name)} · MakerIndex`,
    description: c.title(tool.name),
    noindex: true,
    body,
    ownerBar: ownerBarFor(o.lang, o.owner, 1),
  });
}
