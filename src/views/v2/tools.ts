// 새 디자인 2단계: 도구 찾기(/tools), 도구 페이지(/tools/{이름}), 주제별 모음(/collections). 시안 design/mockup-v2/pages-tools.mjs
// 글은 예전 화면과 같은 곳(i18n.ts, ../collections.ts, ../tool-answer.ts)에서 가져온다. 도구 정보는 남이 쓴 글이라 반드시 esc()를 거쳐 글자로만 보여 준다.
import type { AltSummary } from "../../db/alternatives";
import { type CollectionSummary, GROUPS, type Group } from "../../db/collections";
import { KINDS, PLATFORMS, PRICINGS, type PublicTool } from "../../db/tools";
import { type Lang, formatDate, pathFor, t } from "../../i18n";
import { altKey } from "../../lib/card";
import type { Fact } from "../../lib/checks";
import { isIndexable } from "../../lib/indexing";
import { COLLECTION_TEXT, alternativesHref, collectionHref, introOf, titleOf } from "../collections";
import { type ListFilters, PAGE_SIZE, filtersToQuery } from "../list";
import { NEW_DAYS, isAiSummary, toolHref } from "../parts";
import { ANSWER_TEXT, toolAnswerQuestion, toolAnswerText } from "../tool-answer";
import { esc, ico, pick, urlFor, v2page } from "./layout";
import { copyBtn, crumbs, goGrid, note, overview, section, sym, tag } from "./parts";

type Page = { lang: Lang; baseUrl: string; loggedIn?: boolean };
const setup = (o: Page) => ({ l: pick(o.lang), u: urlFor(o.lang), m: t(o.lang) });

export const KIND_ICON: Record<string, string> = { app: "download", web: "globe", mcp_server: "link", agent: "robot", script: "code" };
const ok = (text: string) => tag(`${ico("check")}${text}`, "good");
const langName: Record<string, string> = { en: "English", ko: "한국어", ja: "日本語", zh: "中文", es: "Español", de: "Deutsch", fr: "Français", pt: "Português" };

/** 보관됨 · 새 도구 표시 */
function lifeTag(lang: Lang, x: PublicTool): string {
  const m = t(lang);
  if (x.archived_at && x.archive_reason) return tag(m.badge.archived[x.archive_reason], "off");
  if (!x.published_at) return "";
  const days = Math.floor((Date.now() - new Date(x.published_at).getTime()) / 864e5);
  return days >= 0 && days < NEW_DAYS ? tag(m.badge.newTool(days), "new") : "";
}
const cautionTags = (lang: Lang, x: PublicTool) => x.cautions.map((c) => tag(`${ico("alert")}${esc(t(lang).caution.label[c.topic] ?? c.topic)}`, c.level === "warning" ? "bad" : "warn")).join("");

/** 목록의 카드 하나 */
function toolCard(lang: Lang, x: PublicTool): string {
  const m = t(lang), l = pick(lang), href = toolHref(lang, x.slug);
  const facts = [
    tag(m.kind[x.kind]),
    ...x.platforms.map((p) => tag(esc(m.platform[p] ?? p))),
    x.pricing !== "unknown" ? tag(m.pricing[x.pricing]) : "",
    x.open_source ? tag(m.openSource) : "",
  ].join("");
  const marks = [x.ownership === "verified" ? ok(x.verify_method === "github_repo" ? m.badge.repoVerified : m.badge.verified) : "", lifeTag(lang, x), cautionTags(lang, x)].join("");
  return `<li class="card tool-card${x.archived_at ? " archived" : ""}"><h3><a href="${href}">${esc(x.name)}</a></h3>${marks ? `<div class="marks">${marks}</div>` : ""}<p lang="en">${esc(x.tagline)}</p><div class="tags">${facts}</div><p class="by">${[m.source[x.source], isAiSummary(x) ? m.aiSummary : "", m.updated(formatDate(lang, x.updated_at))].filter(Boolean).join(" · ")}</p><a class="btn" href="${href}" aria-label="${esc(x.name)}: ${l("자세히 보기", "Details")}">${l("자세히 보기", "Details")}${ico("right")}</a></li>`;
}

export function toolsPageV2(o: Page & { filters: ListFilters; tools: PublicTool[]; total: number }) {
  const { l, u, m } = setup(o);
  const T = m.list, f = o.filters, base = u("/tools");
  const to = (over: Partial<ListFilters>) => esc(`${base}${filtersToQuery(f, { page: 1, ...over })}#results`);
  const on = (x: boolean) => (x ? " checked" : "");

  const chips = [["", l("전체", "All")] as const, ...KINDS.map((k) => [k, m.kind[k]] as const)]
    .map(([k, name]) => {
      const cur = k ? f.kinds.length === 1 && f.kinds[0] === k : f.kinds.length === 0;
      return `<a class="chip" href="${to({ kinds: k ? [k] : [] })}"${cur ? ' aria-current="true"' : ""}>${name}</a>`;
    })
    .join("");

  // 켜 둔 조건마다 「해제」 링크
  const active: [string, string][] = [
    ...(f.kinds.length > 1 ? f.kinds.map((k): [string, string] => [m.kind[k], to({ kinds: f.kinds.filter((x) => x !== k) })]) : []),
    ...f.pricings.map((k): [string, string] => [m.pricing[k], to({ pricings: f.pricings.filter((x) => x !== k) })]),
    ...(f.platform ? [[m.platform[f.platform], to({ platform: null })] as [string, string]] : []),
    ...(f.verifiedOnly ? [[T.verifiedOnly, to({ verifiedOnly: false })] as [string, string]] : []),
    ...(f.openSourceOnly ? [[T.ossOnly, to({ openSourceOnly: false })] as [string, string]] : []),
    ...(f.includeArchived ? [[T.archivedToo, to({ includeArchived: false })] as [string, string]] : []),
  ];
  const keep = [
    ...f.kinds.map((k) => ["kind", k]),
    ...f.pricings.map((k) => ["pricing", k]),
    ...(f.platform ? [["os", f.platform]] : []),
    ...(f.verifiedOnly ? [["verified", "1"]] : []),
    ...(f.openSourceOnly ? [["oss", "1"]] : []),
    ...(f.includeArchived ? [["archived", "1"]] : []),
  ].map(([k, v]) => `<input type="hidden" name="${k}" value="${v}">`).join("");

  const box = (name: string, value: string, label: string, checked: boolean) => `<label class="pickbox"><input type="checkbox" name="${name}" value="${value}"${on(checked)}><span>${label}</span></label>`;
  const filters = `<details class="panel filter-box"${active.length ? " open" : ""}><summary>${ico("list")}${l("조건을 더 고르기", "More filters")}</summary>
<form action="${base}#results" method="get" aria-label="${T.filters}"><input type="hidden" name="q" value="${esc(f.q)}">
<div class="filter-cols"><fieldset><legend>${T.kind}</legend>${KINDS.map((k) => box("kind", k, m.kind[k], f.kinds.includes(k))).join("")}</fieldset>
<fieldset><legend>${T.pricing}</legend>${PRICINGS.filter((p) => p !== "unknown").map((p) => box("pricing", p, m.pricing[p], f.pricings.includes(p))).join("")}</fieldset>
<div><label class="legend" for="tools-os">${T.os}</label><select id="tools-os" name="os"><option value="">${T.any}</option>${PLATFORMS.map((p) => `<option value="${p}"${f.platform === p ? " selected" : ""}>${m.platform[p]}</option>`).join("")}</select></div>
<fieldset><legend>${l("확인된 사실", "Checked facts")}</legend>${box("verified", "1", T.verifiedOnly, f.verifiedOnly)}${box("oss", "1", T.ossOnly, f.openSourceOnly)}${box("archived", "1", T.archivedToo, f.includeArchived)}<p class="mini">${T.archivedHint} <a class="inline-link" href="${u("/ranking#archive")}">${T.criteria}</a></p></fieldset></div>
<div class="acts"><button class="btn primary" type="submit">${l("이 조건으로 보기", "Show results")}</button><a class="btn quiet" href="${esc(`${base}${f.q ? `?q=${encodeURIComponent(f.q)}` : ""}`)}">${T.clearAll}</a></div></form></details>`;

  const found = f.q
    ? l(`「${esc(f.q)}」로 찾은 소프트웨어 ${o.total.toLocaleString("ko-KR")}개`, `${o.total.toLocaleString("en-US")} ${o.total === 1 ? "tool" : "tools"} for “${esc(f.q)}”`)
    : active.length || f.kinds.length
      ? l(`조건에 맞는 소프트웨어 ${o.total.toLocaleString("ko-KR")}개`, `${o.total.toLocaleString("en-US")} matching ${o.total === 1 ? "tool" : "tools"}`)
      : l(`전체 소프트웨어 ${o.total.toLocaleString("ko-KR")}개`, `All ${o.total.toLocaleString("en-US")} tools`);
  const more = f.page * PAGE_SIZE < o.total;
  const turn = f.page > 1 || more
    ? `<nav class="pager" aria-label="${l("페이지 넘기기", "Pages")}">${f.page > 1 ? `<a class="btn" href="${esc(`${base}${filtersToQuery(f, { page: f.page - 1 })}#results`)}" rel="prev">${l("이전", "Previous")}</a>` : ""}<span>${f.page} / ${Math.ceil(o.total / PAGE_SIZE)}</span>${more ? `<a class="btn primary" href="${esc(`${base}${filtersToQuery(f, { page: f.page + 1 })}#results`)}" rel="next">${T.more}${ico("right")}</a>` : ""}</nav>`
    : "";

  const results = o.tools.length
    ? `<ol class="cards" start="${(f.page - 1) * PAGE_SIZE + 1}">${o.tools.map((x) => toolCard(o.lang, x)).join("")}</ol>${turn}`
    : `<div class="panel pad none-found">${sym("search", "cool")}<div><h3 class="panel-title">${T.noneH}</h3><ul class="todo-plain">${T.noneTips.map((x) => `<li>${ico("right")}<span>${x}</span></li>`).join("")}</ul><div class="acts">${active.length || f.kinds.length ? `<a class="btn primary" href="${esc(`${base}?q=${encodeURIComponent(f.q)}#results`)}">${l("조건 모두 해제하고 찾기", "Search without filters")}</a>` : ""}<a class="btn" href="${u("/tools")}">${l("전체 소프트웨어 보기", "See all tools")}</a></div></div></div>`;

  const main = overview(
    `<h1>${l("필요한 소프트웨어를<br><em>찾아보세요</em>", "Find the right<br><em>tool for the job</em>")}</h1><p class="lead">${l("공개 기록에서 확인한 사실을 함께 보여 드려요. 순서는 돈으로 살 수 없어요.", "Each one comes with facts we checked against public records. Nobody can pay to move up.")}</p>
<form class="go-form" role="search" action="${base}#results" method="get">${ico("search")}<label class="sr" for="tools-q">${m.home.searchLabel}</label><input id="tools-q" type="search" name="q" value="${esc(f.q)}" placeholder="${l("예: 회의를 글로 적어 주는 앱", "e.g. turn meetings into notes")}" maxlength="200" autocomplete="off">${keep}<button class="btn primary" type="submit">${l("찾기", "Search")}${ico("right")}</button></form>
<nav class="chips" aria-label="${l("종류로 고르기", "Pick a kind")}">${chips}</nav>`,
    `<aside class="panel pad ask-side"><h2 class="panel-title">${l("내 AI에게 물어봐도 찾아 줘요", "Your AI can search here too")}</h2><p class="panel-desc">${l("MakerIndex를 내 AI에 한 번 연결하면 대화하다가 바로 소프트웨어를 찾을 수 있어요. 무료이고 로그인도 필요 없어요.", "Connect MakerIndex to your AI once and it can find tools in the middle of a chat. Free, no login.")}</p><p class="bub me">${l("회의를 글로 적어 주는 앱 있어?", "Is there a tool that writes up meetings?")}</p><div class="acts"><a class="btn primary" href="${u("/connect")}">${l("내 AI에 연결하기", "Connect your AI")}${ico("right")}</a><a class="btn quiet" href="${u("/collections")}">${l("주제별 모음", "Collections")}${ico("right")}</a></div></aside>`,
  ) + `<div class="wrap"><section class="section tight" id="results" aria-labelledby="results-h"><div class="result-head"><div><h2 id="results-h">${found}</h2><p>${l("검색어와 맞는 정도, 소유자 확인 여부, 최근 업데이트 순으로 보여 드려요.", "Ordered by match, verified owner, then most recent update.")} <a class="inline-link" href="${u("/ranking")}">${l("순위 정하는 법", "How ranking works")}</a></p></div></div>
${filters}
${active.length ? `<div class="chips on-filters">${active.map(([name, href]) => `<a class="chip" href="${href}" aria-label="${T.remove(name)}">${name}${ico("close")}</a>`).join("")}</div>` : ""}
${results}
${o.lang === "ko" ? `<p class="mini list-note">소개 글은 영어로 저장돼 있어요. 내 AI로 찾으면 한국어로 알려 줘요.</p>` : ""}</section>
${goGrid(l("찾는 것이 없나요?", "Didn't find it?"), [
    { href: u("/connect"), icon: "chat", t: l("내 AI에게 물어보기", "Ask your AI"), s: l("하고 싶은 일을 말하면 AI가 찾아 줘요", "Connect MakerIndex, tell your AI what you want to do, and it finds tools") },
    { href: u("/collections"), icon: "table", t: l("주제별 모음", "Collections"), s: l("같은 일을 하는 소프트웨어를 나란히 봐요", "Tools for the same job, side by side") },
    { href: u("/submit"), icon: "site", t: l("내 서비스 올리기", "List your tool"), s: l("주소 한 줄이면 돼요. 무료예요", "Just your tool's web address. Free") },
    { href: u("/makers"), icon: "list", t: l("서비스 올리기 안내", "Maker guide"), s: l("올리고 알리는 방법을 모았어요", "How to list and launch") },
  ])}</div>`;

  return v2page({
    ...o,
    path: "/tools",
    sheet: "tools",
    title: `${f.q ? `${f.q} · ` : ""}${T.title} · MakerIndex`,
    description: T.description,
    main,
    // 검색 결과·거른 목록은 검색엔진에 올리지 않는다(같은 내용이 끝없이 생기므로)
    noindex: Boolean(f.q || active.length || f.kinds.length || f.page > 1),
  });
}

// ─── 도구 페이지 ───────────────────────────────────────────

const ago = (lang: Lang, iso: string | null | undefined): string | null => {
  if (!iso) return null;
  const A = t(lang).tool.alive.ago, d = Math.floor((Date.now() - new Date(iso).getTime()) / 864e5);
  if (!(d >= 0)) return null;
  return d < 1 ? A.today : d < 30 ? A.days(d) : d < 730 ? A.months(Math.max(1, Math.floor(d / 30.4))) : A.years(Math.floor(d / 365));
};
const outLink = (href: string, label: string) => `<a class="inline-link" href="${esc(href)}" rel="nofollow noopener">${label}</a>`;
const factRow = (icon: string, tone: "" | "warn" | "off", b: string, small: (string | null | undefined)[], extra = "") =>
  `<li><span class="mark${tone ? ` ${tone}` : ""}">${ico(icon)}</span><div><b>${b}</b><small>${small.filter(Boolean).join(" · ")}</small>${extra}</div></li>`;

/** 빈 줄로 나눈 문단(남이 쓴 글이라 글자로만) */
const paragraphs = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => `<p lang="en">${esc(p)}</p>`).join("");

/** 「설치 전 확인 사항」: 공개 기록에서 확인한 사실과, 확인하지 않은 것 */
function beforeFacts(lang: Lang, x: PublicTool): string {
  const b = x.before_install;
  if (!b) return "";
  const B = t(lang).tool.before, F = B.fact, u = urlFor(lang);
  const checked = (f: Fact) => (f.checked_at ? B.checked(formatDate(lang, f.checked_at)) : null);
  const link = (f: Fact, label: string) => (f.url ? outLink(f.url, esc(label)) : null);
  const notMean = (f: Fact) => (B.notMeanText[f.fact] ? `<details class="not-mean"><summary>${B.notMean}</summary><p>${B.notMeanText[f.fact]}</p></details>` : "");
  const row = (f: Fact): string => {
    switch (f.fact) {
      case "malware_record":
        return `<li class="wide-fact" role="note"><span class="mark bad">${ico("alert")}</span><div><b>${F.malware_record}</b><small>${[esc(F.malwareMeta(f.id ?? "", f.published ? formatDate(lang, f.published) : null)), checked(f)].filter(Boolean).join(" · ")}</small>${f.summary ? `<p lang="en">“${esc(f.summary)}”</p>` : ""}${f.more ? `<p>${F.malwareMore(f.more)}</p>` : ""}<p>${link(f, B.original) ?? ""}</p><p class="mini">${F.malwareNote}</p></div></li>`;
      case "vuln_records":
        return factRow("alert", "warn", esc(F.vuln_records(f.count ?? 0, f.version ?? "")), [B.src.OSV, checked(f), link(f, B.record)], notMean(f));
      case "no_known_records":
        return factRow("check", "", esc(F.no_known_records(f.version ?? "")), [B.src.OSV, checked(f), link(f, B.record)], notMean(f));
      case "runs_script_on_install":
        return factRow("info", "off", F.runs_script_on_install, [B.src[f.source], checked(f)], `${f.script ? `<code lang="en">${esc(f.script)}</code>` : ""}${notMean(f)}`);
      case "builds_from_source":
        return factRow("info", "off", F.builds_from_source, [B.src[f.source], checked(f), link(f, f.package ?? "")], notMean(f));
      case "has_provenance":
        return factRow("check", "", F.has_provenance, [B.src[f.source], checked(f), link(f, f.package ?? "")], notMean(f));
      case "github_repo": {
        const made = [ago(lang, f.created_at) ? F.repoMade(ago(lang, f.created_at)!) : null, ago(lang, f.owner_created_at) ? F.ownerMade(ago(lang, f.owner_created_at)!) : null].filter(Boolean);
        return factRow(f.archived ? "info" : "check", f.archived ? "warn" : "", f.archived ? F.archived : made.length ? made.join(" · ") : esc(f.repo ?? ""), [
          link(f, "GitHub"),
          checked(f),
          f.archived ? (made.length ? made.join(" · ") : null) : F.notArchived,
          typeof f.advisories === "number" ? F.advisories(f.advisories) : null,
        ]);
      }
      case "tool_descriptions_changed":
        return factRow("edit", "warn", F.tool_descriptions_changed(formatDate(lang, f.changed_at ?? "")), [F.weekly, checked(f), f.since ? F.since(formatDate(lang, f.since)) : null], notMean(f));
      case "tool_descriptions_unchanged":
        return factRow("check", "", F.tool_descriptions_unchanged(formatDate(lang, f.since ?? "")), [F.weekly, checked(f)]);
      case "tool_descriptions_watching":
        return factRow("eye", "off", F.tool_descriptions_watching(formatDate(lang, f.since ?? "")), [F.weekly, checked(f)]);
      case "connects_without_login":
      case "login_required":
        return factRow(f.fact === "login_required" ? "lock" : "check", f.fact === "login_required" ? "off" : "", F[f.fact], [F.connectSrc, f.checked_at ? formatDate(lang, f.checked_at) : null]);
    }
  };
  const report = `${u("/report")}?tool=${encodeURIComponent(x.slug)}&amp;kind=wrong_info&amp;check=1`;
  return section(
    { id: "h-before", h: B.h, p: B.sub },
    `${b.facts.length ? `<div class="panel pad"><ul class="facts">${b.facts.map(row).join("")}</ul></div>` : ""}<div class="note-gap">${note(`<strong>${B.notCheckedH}</strong><br>${b.not_checked.map((k) => B.notChecked[k]).join(" · ")}`)}</div><div class="acts"><a class="btn quiet small" href="${u("/ranking#before-install")}">${B.how}${ico("right")}</a><a class="btn quiet small" href="${report}" rel="nofollow">${ico("flag")}${B.wrong}</a></div>`,
  );
}

/** 「살아 있음 신호」: 링크, 카드 갱신, 소유자, 바깥 숫자 */
function aliveFacts(lang: Lang, x: PublicTool): string {
  const m = t(lang), A = m.tool.alive, u = urlFor(lang);
  const old = Date.now() - new Date(x.updated_at).getTime() > 365 * 864e5;
  const num = (n: number) => n.toLocaleString(lang === "ko" ? "ko-KR" : "en-US");
  const rows = [
    x.link_fail_since
      ? factRow("alert", "warn", A.linkFail(formatDate(lang, x.link_fail_since)), [A.linkLab])
      : x.link_ok_at
        ? factRow("check", "", A.linkOk(formatDate(lang, x.link_ok_at)), [A.linkLab])
        : factRow("clock", "off", A.linkNone, [A.linkLab]),
    factRow(old ? "clock" : "check", old ? "warn" : "", (old ? A.cardOld : A.card)(formatDate(lang, x.updated_at)), [x.source === "repo" ? A.cardLabRepo : A.cardLab]),
  ];
  if (x.ownership === "verified") rows.push(factRow("check", "", x.verify_method === "github_repo" ? A.repoOk : A.ownerOk, [A.ownerLab, m.tool.ownerVerified(m.tool.verifyMethod[x.verify_method ?? ""] ?? "")]));
  const g = x.outside?.github, p = x.outside?.package;
  if (g) {
    const fresh = g.last_push ? Date.now() - new Date(g.last_push).getTime() <= 90 * 864e5 : false;
    rows.push(factRow(fresh ? "check" : "clock", fresh ? "" : "off", A.gh(ago(lang, g.last_push), num(g.stars)), [A.outsideLab, outLink(g.url, A.viewOn("GitHub"))]));
  }
  if (p) {
    const reg = p.registry === "pypi" ? "PyPI" : "npm";
    rows.push(factRow(p.weekly_downloads > 0 ? "check" : "clock", p.weekly_downloads > 0 ? "" : "off", A.pkg(reg, num(p.weekly_downloads)), [A.outsideLab, outLink(p.url, A.viewOn(reg))]));
  }
  return section({ id: "h-alive", h: A.h, p: A.note }, `<div class="panel pad"><ul class="facts">${rows.join("")}</ul></div><div class="acts"><a class="btn quiet small" href="${u("/ranking")}">${A.rules}${ico("right")}</a></div>`);
}

export function toolPageV2(o: Page & { tool: PublicTool; collections?: CollectionSummary[]; verifiedAt?: string | null; alternatives?: AltSummary[] }) {
  const { l, u, m } = setup(o);
  const T = m.tool, C = m.caution, x = o.tool;
  const verified = x.ownership === "verified";
  const archived = x.archived_at ? (x.archive_reason ?? "quiet") : null;
  const warned = x.cautions.some((c) => c.level === "warning");
  const slug = encodeURIComponent(x.slug);
  const claim = u(`/claim/${slug}`), report = `${u("/report")}?tool=${slug}`;
  const mcpUrl = `${o.baseUrl}/mcp`, apiUrl = `${o.baseUrl}/api/v1/tools/${slug}`;
  const colls = o.collections ?? [];

  const cautions = x.cautions.length
    ? `<div class="caution-list">${x.cautions.map((c) => `<p class="notebox ${c.level === "warning" ? "bad" : "warn"}" role="note">${ico("alert")}<span><strong>${C.label[c.topic] ?? esc(c.topic)}</strong><br>${C.text[c.topic] ?? ""}</span></p>`).join("")}${x.cautions.some((c) => c.topic !== "malware_record") ? `<p class="mini">${C.by}</p>` : ""}${x.cautions.some((c) => c.topic === "malware_record") ? `<p class="mini">${C.byRecord}</p>` : ""}</div>`
    : "";

  const info: [string, string][] = [[T.labels.kind, m.kind[x.kind]]];
  if (x.pricing !== "unknown" || x.pricing_note) info.push([T.labels.pricing, `${m.pricing[x.pricing]}${x.pricing_note ? ` <small lang="en">${esc(x.pricing_note)}</small>` : ""}`]);
  if (x.platforms.length) info.push([T.labels.platforms, x.platforms.map((p) => esc(m.platform[p] ?? p)).join(" · ")]);
  if (x.languages.length) info.push([T.labels.languages, x.languages.map((k) => esc(langName[k] ?? k)).join(" · ")]);
  info.push([T.labels.openSource, x.open_source ? `${T.yes}${x.license ? ` · ${esc(x.license)}` : ""}${x.repo_url ? ` · ${outLink(x.repo_url, l("저장소", "repo"))}` : ""}` : T.no]);
  if (x.tags.length) info.push([T.labels.tags, `<span lang="en">${esc(x.tags.join(", "))}</span>`]);
  info.push([T.labels.source, `${m.source[x.source]}${x.source_url ? ` · ${outLink(x.source_url, T.viewOriginal)}` : ""}`]);
  if (x.written_by_ai) info.push([T.labels.postedBy, T.aiWritten]);

  const kindHref = `${u("/tools")}?kind=${x.kind}`;
  const top = overview(
    `${crumbs(l, [[u("/tools"), l("소프트웨어 찾기", "Find tools")], [kindHref, m.kind[x.kind]]])}<h1>${esc(x.name)}</h1><p class="lead" lang="en">${esc(x.tagline)}</p>
<div class="marks">${archived ? tag(m.badge.archived[archived], "off") : ""}${verified ? ok(x.verify_method === "github_repo" ? m.badge.repoVerified : m.badge.verified) : ""}${cautionTags(o.lang, x)}${tag(m.kind[x.kind])}${x.pricing !== "unknown" ? tag(m.pricing[x.pricing]) : ""}${x.open_source ? tag(m.openSource) : ""}${verified ? "" : tag(m.source[x.source])}</div>${cautions}
<div class="hero-actions"><a class="btn${warned ? "" : " primary"}" href="/go/${slug}" rel="nofollow noopener">${warned ? C.visitWarned : T.visit}${ico("external")}</a><a class="btn${warned ? " primary" : ""}" href="#ask">${l("내 AI에서 찾는 법", "How to find it with your AI")}${ico("down")}</a>${verified ? "" : `<a class="btn quiet" href="${claim}" rel="nofollow">${T.mine}</a>`}</div>`,
    `<div class="panel glance-card"><h2 class="panel-title">${l("한눈에 보기", "At a glance")}</h2><dl class="sumlist">${info.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl><p class="mini">${T.noAds}</p></div>`,
    "calm",
  );

  // 보관된 도구면 이유와 돌아오는 법, 소유자 확인 전이면 그 안내
  const bars = [
    archived
      ? `<div class="notebox warn bar-note">${ico("info")}<div><strong>${archived === "link" ? T.archived.why.link(formatDate(o.lang, x.link_fail_since ?? x.archived_at)) : T.archived.why.quiet}</strong><br>${T.archived.where} ${T.archived.back[archived]}</div><div class="acts">${verified ? `<a class="btn small" href="${u(`/dashboard/tools/${slug}`)}" rel="nofollow">${T.archived.manage}</a>` : ""}<a class="btn small quiet" href="${u("/ranking#archive")}">${T.archived.criteria}</a></div></div>`
      : "",
    verified
      ? ""
      : `<div class="notebox bar-note">${ico("info")}<div>${isAiSummary(x) ? T.unverifiedBanner : T.postedBanner}</div><div class="acts"><a class="btn small" href="${claim}" rel="nofollow">${T.mine}</a><a class="btn small quiet" href="${report}&amp;kind=takedown" rel="nofollow">${T.requestTakedown}</a></div></div>`,
  ].join("");

  const S = ANSWER_TEXT[o.lang];
  const alts = new Map((o.alternatives ?? []).map((a) => [a.key, a]));
  const altRow = verified && x.alternative_to.length
    ? `<div class="alt-row"><span>${S.altLabel}</span><div class="chips">${x.alternative_to.map((n) => {
        const a = alts.get(altKey(n));
        return a ? `<a class="chip" href="${alternativesHref(o.lang, a.key)}">${esc(S.altChip(n))} ${a.count}</a>` : `<span class="chip flat">${esc(n)}</span>`;
      }).join("")}</div></div>`
    : "";

  const part = (icon: string, h: string, text: string) => `<section class="panel pad about-part"><h3>${sym(icon, "small cool")}${h}</h3>${paragraphs(text)}</section>`;
  const body = `<div class="wrap">${bars ? `<div class="bars">${bars}</div>` : ""}
${section(
    { id: "h-what-is", h: esc(S.q(x.name)), cls: "tight" },
    `<div class="panel pad answer-card"><p>${esc(toolAnswerText(o.lang, x, o.verifiedAt ?? null))}</p>${altRow}<p class="mini">${S.note}${altRow ? ` ${S.chipNote}` : ""}</p></div>
<div class="about-grid">${part("check", T.whatH, x.what_it_does)}${part("chat", T.whoH, x.who_for)}${x.install ? part("download", T.installH, x.install) : ""}</div>${o.lang === "ko" ? `<p class="mini list-note">${T.langNote}</p>` : ""}`,
  )}
${beforeFacts(o.lang, x)}
${aliveFacts(o.lang, x)}
${section(
    { id: "h-ask", h: T.askH, p: T.askP, anchor: "ask" },
    `<div class="panel pad ask-card"><div><p class="lab">${l("연결 주소", "Address to connect")}</p><code id="mcp-url">${mcpUrl}</code><div class="acts">${copyBtn(m.home.copy, mcpUrl, "primary")}<a class="btn" href="${u("/connect")}">${l("연결하는 법", "How to connect")}${ico("right")}</a></div></div>
<div><p class="lab">${T.aiFormatsH}</p><ul class="code-list"><li><a href="${apiUrl}"><code>/api/v1/tools/${esc(x.slug)}</code></a></li><li><code>get_tool("${esc(x.slug)}")</code></li></ul></div></div>`,
  )}
${colls.length ? section({ id: "h-incoll", h: l("이 소프트웨어가 들어간 모음", "Collections with this tool"), cls: "tight" }, `<div class="chips flush">${colls.map((r) => `<a class="chip" href="${collectionHref(o.lang, r.tag)}">${esc(titleOf(o.lang, r))} ${r.count}</a>`).join("")}</div>`) : ""}
<div class="acts end-acts"><a class="btn quiet" href="${report}" rel="nofollow">${ico("flag")}${T.report}</a><a class="btn quiet" href="${report}&amp;kind=takedown" rel="nofollow">${T.requestTakedown}</a><a class="btn quiet" href="${claim}" rel="nofollow">${T.mine}</a></div>
${goGrid(l("이어서 보기", "Keep looking"), [
    colls[0]
      ? { href: collectionHref(o.lang, colls[0].tag), icon: "table", t: l("비슷한 소프트웨어 비교하기", "Compare similar tools"), s: l(`「${esc(titleOf(o.lang, colls[0]))}」 모음에서 나란히 봐요`, `Side by side in “${esc(titleOf(o.lang, colls[0]))}”`) }
      : { href: u("/collections"), icon: "table", t: l("주제별 모음", "Collections"), s: l("같은 일을 하는 소프트웨어를 나란히 봐요", "Tools for the same job, side by side") },
    { href: u("/tools"), icon: "search", t: l("다른 소프트웨어 찾기", "Find other tools"), s: l("하고 싶은 일로 검색해요", "Search by what you want to do") },
    { href: u("/ranking"), icon: "list", t: l("순위 정하는 법", "How ranking works"), s: l("돈으로 순서를 바꿀 수 없어요", "Money can't change the order") },
  ])}</div>`;

  return v2page({
    ...o,
    path: `/tools/${x.slug}`,
    sheet: "tools",
    title: `${x.name} — ${x.tagline} · MakerIndex`,
    description: x.tagline,
    // 사실이 충분한 카드만 검색 엔진에(12/12 대표 결정, src/lib/indexing.ts)
    noindex: !isIndexable(x),
    main: top + body,
    jsonLd: [
      {
        "@type": "SoftwareApplication",
        name: x.name,
        description: x.tagline,
        url: x.url,
        applicationCategory: x.kind === "web" ? "WebApplication" : "DeveloperApplication",
        operatingSystem: x.platforms.length ? x.platforms.map((p) => m.platform[p] ?? p).join(", ") : undefined,
        ...(x.pricing === "free" ? { offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } } : {}),
        mainEntityOfPage: `${o.baseUrl}${pathFor(o.lang, `/tools/${x.slug}`)}`,
      },
      { "@type": "FAQPage", mainEntity: [{ "@type": "Question", name: toolAnswerQuestion(o.lang, x.name), acceptedAnswer: { "@type": "Answer", text: toolAnswerText(o.lang, x, o.verifiedAt ?? null) } }] },
    ],
  });
}

// ─── 주제별 모음 ───────────────────────────────────────────

const GROUP_ICON: Record<Group, string> = { computer: "file", dev: "code", ai: "robot", web: "globe", media: "eye", productivity: "clock", other: "list" };

export function collectionsPageV2(o: Page & { list: CollectionSummary[] }) {
  const { l, u } = setup(o);
  const c = COLLECTION_TEXT[o.lang];
  const groups = GROUPS.map((g) => ({ g, items: o.list.filter((x) => x.grp === g) })).filter((x) => x.items.length);
  const card = (g: Group, x: CollectionSummary) =>
    `<article class="card coll">${sym(GROUP_ICON[g])}<h3><a href="${collectionHref(o.lang, x.tag)}">${esc(titleOf(o.lang, x))}</a></h3><p>${esc(introOf(o.lang, x))}</p><span class="grow"></span><p class="by">${c.cardMeta(x.count, x.verified, formatDate(o.lang, x.updated_at))}</p><a class="btn" href="${collectionHref(o.lang, x.tag)}" aria-label="${esc(titleOf(o.lang, x))}: ${l("비교하기", "Compare tools")}">${l(`${x.count}개 비교하기`, `Compare ${x.count} tools`)}${ico("right")}</a></article>`;
  const jump = groups.length > 1 ? `<nav class="chips" aria-label="${l("분야로 가기", "Jump to a group")}">${groups.map(({ g, items }) => `<a class="chip" href="#g-${g}">${c.groups[g]} ${items.length}</a>`).join("")}</nav>` : "";
  const how = l(
    `<ol class="way3"><li><span class="n">1</span><h3>주제가 같은 것끼리 모아요</h3><p>같은 주제의 소프트웨어가 3개 이상이면 모음이 자동으로 생기고, 매일 업데이트돼요.</p></li><li><span class="n">2</span><h3>소유자가 확인된 것을 먼저 보여 줘요</h3><p>그다음은 최근에 업데이트된 순서예요.</p></li><li><span class="n">3</span><h3>돈은 받지 않아요</h3><p>돈을 내도 모음에 들어가거나 순서가 올라가지 않아요.</p></li></ol>`,
    `<ol class="way3"><li><span class="n">1</span><h3>We group tools by topic</h3><p>A collection is created automatically when 3 or more public tools share a topic, and it is refreshed every day.</p></li><li><span class="n">2</span><h3>Verified tools come first</h3><p>Owner-verified tools, then the most recently updated.</p></li><li><span class="n">3</span><h3>No paid placement</h3><p>Paying can't get a tool in or move it up.</p></li></ol>`,
  );
  const main = overview(
    `<h1>${l("하려는 일로<br><em>골라 보세요</em>", "Pick by what<br><em>you want to do</em>")}</h1><p class="lead">${l("같은 일을 하는 소프트웨어를 가격, 지원 환경, 소유자 확인 여부로 나란히 비교해요.", "Compare tools for the same job by price, platform and verified owner.")}</p>${jump}`,
    "",
    "calm",
  ) + `<div class="wrap">${
    groups.length
      ? groups.map(({ g, items }, i) => `<section class="section${i ? "" : " tight"}" id="g-${g}" aria-labelledby="g-${g}-h"><div class="section-head"><h2 id="g-${g}-h">${c.groups[g]}</h2></div><div class="cards">${items.map((x) => card(g, x)).join("")}</div></section>`).join("\n")
      : `<div class="section tight"><div class="panel pad none-found">${sym("table", "cool")}<div><h2 class="panel-title">${c.none}</h2><div class="acts"><a class="btn primary" href="${u("/tools")}">${l("직접 찾아보기", "Search tools")}${ico("right")}</a></div></div></div></div>`
  }
${section({ id: "how-h", h: l("모음은 이렇게 만들어져요", "How collections are made") }, how)}
${goGrid(l("찾는 주제가 없나요?", "Don't see your topic?"), [
    { href: u("/tools"), icon: "search", t: l("직접 검색하기", "Search tools"), s: l("하고 싶은 일을 적어 보세요", "Type what you want to do") },
    { href: u("/connect"), icon: "chat", t: l("내 AI에게 물어보기", "Ask your AI"), s: l("MakerIndex를 연결하면 AI가 대신 찾아 줘요", "Connect MakerIndex and your AI searches for you") },
    { href: u("/submit"), icon: "site", t: l("내 서비스 올리기", "List your tool"), s: l("올리면 맞는 모음에도 들어가요", "It joins the matching collections too") },
  ])}</div>`;
  return v2page({ ...o, path: "/collections", sheet: "tools", title: `${c.indexTitle} · MakerIndex`, description: c.indexLead, main });
}
