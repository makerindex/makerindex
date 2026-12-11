// 주인 화면의 보관 안내(PLAN.md 21장, 확정 시안 design/mockup-v1/ManageArchive.dc.html)
// ① 대시보드 「내 도구」 표의 상태 칸 한 줄 ② 도구 관리 화면 맨 위 상자(이유와 할 일)
import { html } from "hono/html";
import type { ArchiveNotice } from "../db/archive";
import { type Lang, formatDate, pathFor } from "../i18n";

const S = {
  en: {
    soonQuietH: (n: number, d: string) => (n > 0 ? `This tool will be archived in ${n} ${n === 1 ? "day" : "days"} (${d})` : `This tool will be archived at the next check`),
    soonLinkH: (n: number, d: string) =>
      n > 0 ? `The main link isn't opening — archived in ${n} ${n === 1 ? "day" : "days"} (${d})` : `The main link isn't opening — archived at the next check`,
    archivedH: (d: string) => `This tool is archived (since ${d})`,
    whyQuiet: "Its card hasn't changed for a year, and nobody went to its site from MakerIndex in the last 90 days.",
    whyLink: (url: string, d: string) => html`<code>${url}</code> hasn't opened since ${d}.`,
    what: "Archived tools keep their page, but are left out of the default results of AI search, Find tools and collections.",
    quietDo: "If you still look after it, one button is enough. We won't ask again for a year.",
    linkDo: "A link that doesn't open for more than 14 days gets the tool archived. If the site moved, fix the link on the card. Once the link opens again, the tool comes back by itself at the next check.",
    archivedDo: "Do one of these and it comes back right away.",
    stillUsing: "Still in use", stillUsingBack: "Still in use — make it public again",
    editCard: "Edit the card", fixLink: "Fix the link", recheck: "Check again now", rules: "Archive rules",
    repoNote: "When you ship a new version from the repository, the card updates itself and this notice goes away.",
    repoFix: "This card comes from makerindex.json in your repository — fix the link there.",
    linkNoSkip: "A link problem can't be skipped with “Still in use”: people have to be able to open it.",
    leaveIt: "If you no longer look after it, you can leave it as is. To take it down, use “Hide” below.",
    cellSoon: (n: number) => (n > 0 ? `archive in ${n}d` : "archive soon"),
    cellArchived: "Archived",
    cellWhy: { link: "link not opening", quiet: "a year unchanged · nobody went to the site in 90 days" },
    cellAct: { quiet: "Still in use", link: "Fix the link", archived: "How to bring it back" },
  },
  ko: {
    soonQuietH: (n: number, d: string) => (n > 0 ? `${n}일 뒤 보관될 예정이에요 (${d})` : "다음 확인 때 보관될 예정이에요"),
    soonLinkH: (n: number, d: string) => (n > 0 ? `대표 링크가 열리지 않아요 — ${n}일 뒤 보관 (${d})` : "대표 링크가 열리지 않아요 — 다음 확인 때 보관"),
    archivedH: (d: string) => `보관된 도구예요 (${d}부터)`,
    whyQuiet: "카드가 1년 동안 그대로이고, 최근 90일 동안 MakerIndex에서 사이트로 넘어간 사람이 없어요.",
    whyLink: (url: string, d: string) => html`<code>${url}</code> 가 ${d}부터 열리지 않아요.`,
    what: "보관되면 페이지는 남지만 AI 검색·도구 찾기·모음의 기본 결과에서 빠져요.",
    quietDo: "아직 관리하고 있다면 아래 단추 하나면 돼요. 1년 동안 다시 묻지 않아요.",
    linkDo: "링크가 14일 넘게 안 열리면 보관돼요. 사이트를 옮겼다면 카드의 링크를 고쳐 주세요. 링크가 다시 열리면 보관되어도 다음 확인 때 저절로 돌아와요.",
    archivedDo: "아래 중 하나를 하면 바로 돌아와요.",
    stillUsing: "아직 쓰고 있어요", stillUsingBack: "아직 쓰고 있어요 — 다시 공개",
    editCard: "카드 고치기", fixLink: "링크 고치기", recheck: "지금 다시 확인", rules: "보관 기준 보기",
    repoNote: "저장소에서 새 버전을 내면 카드가 저절로 갱신돼서 이 안내도 사라져요.",
    repoFix: "이 카드는 저장소의 makerindex.json에서 와요. 링크는 그 파일에서 고쳐 주세요.",
    linkNoSkip: "링크 문제는 「아직 쓰고 있어요」로 넘길 수 없어요. 사람이 실제로 열 수 있어야 하니까요.",
    leaveIt: "더 관리하지 않을 거라면 그대로 둬도 돼요. 내리고 싶으면 아래 「내리기」를 쓰세요.",
    cellSoon: (n: number) => (n > 0 ? `보관 예정 D-${n}` : "곧 보관"),
    cellArchived: "보관됨",
    cellWhy: { link: "링크가 안 열림", quiet: "1년 동안 그대로 · 90일 동안 넘어간 사람 0" },
    cellAct: { quiet: "아직 쓰고 있어요", link: "링크 고치기", archived: "다시 공개하는 법" },
  },
};

/** 대시보드 표 상태 칸에 덧붙이는 줄 */
export function archiveCell(lang: Lang, slug: string, n: ArchiveNotice) {
  if (!n) return "";
  const s = S[lang];
  const href = `${pathFor(lang, `/dashboard/tools/${encodeURIComponent(slug)}`)}#life`;
  const label = n.state === "archived" ? s.cellArchived : s.cellSoon(n.daysLeft);
  const act = n.state === "archived" ? s.cellAct.archived : s.cellAct[n.reason];
  return html`<br><span class="${n.state === "archived" ? "st-gray" : "st-soon"}">${label}</span><br><span class="small mut">${s.cellWhy[n.reason]}</span><br><a class="small" href="${href}"><strong>${act}</strong></a>`;
}

/** 도구 관리 화면 맨 위 상자 */
export function archiveBox(o: { lang: Lang; slug: string; url: string; repo: boolean; notice: ArchiveNotice; failSince: string | null }) {
  const n = o.notice;
  if (!n) return "";
  const s = S[o.lang];
  const d = (iso: string) => formatDate(o.lang, iso);
  const post = (path: string, label: string, primary: boolean) =>
    html`<form method="post" action="/dashboard/tools/${encodeURIComponent(o.slug)}/${path}" class="inline"><input type="hidden" name="hl" value="${o.lang}"><button class="btn${primary ? " btn-navy" : ""}" type="submit">${label}</button></form>`;
  const editLink = (label: string, primary: boolean) =>
    o.repo ? "" : html`<a class="btn${primary ? " btn-navy" : ""}" href="#edit">${label}</a>`;
  const rules = html`<a class="small" href="${pathFor(o.lang, "/ranking")}#archive">${s.rules}</a>`;
  const why = n.reason === "link" ? s.whyLink(o.url, d(n.state === "soon" ? (n.failSince ?? n.at) : (o.failSince ?? n.since))) : s.whyQuiet;

  if (n.state === "soon") {
    const quiet = n.reason === "quiet";
    return html`<section class="card soon-card" id="life" aria-labelledby="h-life">
<h2 id="h-life">${quiet ? s.soonQuietH(n.daysLeft, d(n.at)) : s.soonLinkH(n.daysLeft, d(n.at))}</h2>
<p>${why}</p>
<p class="mut">${s.what} ${quiet ? s.quietDo : s.linkDo}</p>
<div class="acts-row">${quiet ? html`${post("still-using", s.stillUsing, true)}${editLink(s.editCard, false)}` : html`${editLink(s.fixLink, true)}${post("recheck-link", s.recheck, false)}`}${rules}</div>
<p class="small mut">${quiet ? (o.repo ? s.repoNote : "") : o.repo ? html`${s.repoFix} ${s.linkNoSkip}` : s.linkNoSkip}</p>
</section>`;
  }
  return html`<section class="card gray-card" id="life" aria-labelledby="h-life">
<h2 id="h-life">${s.archivedH(d(n.since))}</h2>
<p>${why}</p>
<p class="mut">${s.what} ${s.archivedDo}</p>
<div class="acts-row">${n.reason === "quiet" ? html`${post("still-using", s.stillUsingBack, true)}${editLink(s.editCard, false)}` : html`${editLink(s.fixLink, true)}${post("recheck-link", s.recheck, !!o.repo)}`}${rules}</div>
<p class="small mut">${n.reason === "link" && o.repo ? html`${s.repoFix} ` : ""}${s.leaveIt}</p>
</section>`;
}
