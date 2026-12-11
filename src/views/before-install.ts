// 도구 페이지의 「받기 전에 볼 것」 칸(2026-12-11 대표 결정, 시안 design/mockup-v1/BeforeInstall.dc.html).
// 공개 기록에서 확인한 사실을 날짜·출처와 함께 보여 주고, 확인하지 않은 것을 늘 적는다. 「안전」 표시는 없다.
// 바깥에서 온 글(기록 요약·설치 스크립트)은 글자로만 보여 준다(HTML로 해석하지 않음).
import { html } from "hono/html";
import type { PublicTool } from "../db/tools";
import { type Lang, formatDate, pathFor, t } from "../i18n";
import type { Fact } from "../lib/checks";

function ago(lang: Lang, iso: string | null | undefined): string | null {
  if (!iso) return null;
  const A = t(lang).tool.alive.ago;
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 864e5);
  if (!(d >= 0)) return null;
  return d < 1 ? A.today : d < 30 ? A.days(d) : d < 730 ? A.months(Math.max(1, Math.floor(d / 30.4))) : A.years(Math.floor(d / 365));
}

export function beforeInstallBox(lang: Lang, tool: PublicTool) {
  const b = tool.before_install;
  if (!b) return "";
  const B = t(lang).tool.before;
  const F = B.fact;
  const checked = (f: Fact) => (f.checked_at ? B.checked(formatDate(lang, f.checked_at)) : null);
  const link = (f: Fact, label: string) => (f.url ? html`<a href="${f.url}" rel="nofollow noopener">${label}</a>` : null);
  const meta = (parts: unknown[]) => {
    const xs = parts.filter((x) => x !== null && x !== undefined && x !== "");
    return html`<p class="bi-meta">${xs.map((x, i) => html`${i ? " · " : ""}${x}`)}</p>`;
  };
  const notMean = (f: Fact) => {
    const text = B.notMeanText[f.fact];
    return text ? html`<details class="bi-not"><summary>${B.notMean}</summary><p>${text}</p></details>` : "";
  };

  const row = (f: Fact) => {
    switch (f.fact) {
      case "malware_record":
        return html`<li class="bi-alert" role="note">
<p><strong>${F.malware_record}</strong></p>
<p>${F.malwareMeta(f.id ?? "", f.published ? formatDate(lang, f.published) : null)}${f.checked_at ? html` · ${B.checked(formatDate(lang, f.checked_at))}` : ""}</p>
${f.summary ? html`<p lang="en">“${f.summary}”</p>` : ""}
${f.more ? html`<p>${F.malwareMore(f.more)}</p>` : ""}
<p>${link(f, B.original)}</p>
<p class="bi-alert-note">${F.malwareNote}</p>
</li>`;
      case "vuln_records":
        return html`<li><p><strong>${F.vuln_records(f.count ?? 0, f.version ?? "")}</strong></p>${meta([B.src.OSV, checked(f), link(f, B.record)])}${notMean(f)}</li>`;
      case "no_known_records":
        return html`<li><p><strong>${F.no_known_records(f.version ?? "")}</strong></p>${meta([B.src.OSV, checked(f), link(f, B.record)])}${notMean(f)}</li>`;
      case "runs_script_on_install":
        return html`<li><p><strong>${F.runs_script_on_install}</strong></p>${meta([B.src[f.source], checked(f), f.script ? html`<code lang="en">${f.script}</code>` : null])}${notMean(f)}</li>`;
      case "builds_from_source":
        return html`<li><p><strong>${F.builds_from_source}</strong></p>${meta([B.src[f.source], checked(f), link(f, f.package ?? "")])}${notMean(f)}</li>`;
      case "has_provenance":
        return html`<li><p><strong>${F.has_provenance}</strong></p>${meta([B.src[f.source], checked(f), link(f, f.package ?? "")])}${notMean(f)}</li>`;
      case "github_repo": {
        const made = [ago(lang, f.created_at) ? F.repoMade(ago(lang, f.created_at)!) : null, ago(lang, f.owner_created_at) ? F.ownerMade(ago(lang, f.owner_created_at)!) : null].filter(Boolean);
        return html`<li><p><strong>${f.archived ? F.archived : made.length ? made.join(" · ") : (f.repo ?? "")}</strong></p>${meta([
          link(f, "GitHub"),
          checked(f),
          f.archived ? (made.length ? made.join(" · ") : null) : F.notArchived,
          typeof f.advisories === "number" ? F.advisories(f.advisories) : null,
        ])}</li>`;
      }
      case "tool_descriptions_changed":
        return html`<li><p><strong>${F.tool_descriptions_changed(formatDate(lang, f.changed_at ?? ""))}</strong></p>${meta([F.weekly, checked(f), f.since ? F.since(formatDate(lang, f.since)) : null])}${notMean(f)}</li>`;
      case "tool_descriptions_unchanged":
        return html`<li><p><strong>${F.tool_descriptions_unchanged(formatDate(lang, f.since ?? ""))}</strong></p>${meta([F.weekly, checked(f)])}</li>`;
      case "tool_descriptions_watching":
        return html`<li><p><strong>${F.tool_descriptions_watching(formatDate(lang, f.since ?? ""))}</strong></p>${meta([F.weekly, checked(f)])}</li>`;
      case "connects_without_login":
      case "login_required":
        return html`<li><p><strong>${F[f.fact]}</strong></p>${meta([F.connectSrc, f.checked_at ? formatDate(lang, f.checked_at) : null])}</li>`;
    }
  };

  const report = `${pathFor(lang, "/report")}?tool=${encodeURIComponent(tool.slug)}&kind=wrong_info&check=1`;
  return html`<section class="card bi" aria-labelledby="h-before"><h2 id="h-before">${B.h}</h2>
<p class="tiny mut bi-sub">${B.sub}</p>
${b.facts.length ? html`<ul class="bi-list">${b.facts.map(row)}</ul>` : ""}
<div class="bi-nc"><p><strong>${B.notCheckedH}</strong></p><p>${b.not_checked.map((k) => B.notChecked[k]).join(" · ")}</p></div>
<p class="tiny bi-links"><a href="${pathFor(lang, "/ranking")}#before-install">${B.how}</a> · <a href="${report}" rel="nofollow">${B.wrong}</a></p>
</section>`;
}
