import { html, raw } from "hono/html";
import type { PublicTool } from "../db/tools";
import { type Lang, formatDate, pathFor, t } from "../i18n";

/** Claude 커넥터 목록 속 MakerIndex 페이지(12/11 게시, Community 등급, 대표가 알려 준 주소). 로그인한 사람은 여기서 바로 Connect.
 *  목록 검색에는 게시 직후 바로 안 나와서(12/11) 검색 대신 이 페이지로 보낸다 */
export const CLAUDE_LISTING_URL = "https://claude.ai/plugins/id/plugin_019nVPhuSeDmPpXJmQM68W1J";
/** Claude 커넥터 목록 첫 화면 */
export const CLAUDE_DIRECTORY_URL = "https://claude.ai/customize/connectors";
/** 「목록에 있어요」 체크: 주인 확인 표시(분홍 원)와 헷갈리지 않게 선만 */
export const LISTED_ICON = raw(
  `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#7ee2a8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`,
);
export const CHECK_ICON = raw(
  `<svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="#e0115f"/><path d="M4.5 8.2l2.3 2.3 4.7-4.8" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
);
export const WARN_ICON = raw(
  `<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="#8a3b00" stroke-width="1.6"/><path d="M8 4.8v3.8M8 10.8v.4" stroke="#8a3b00" stroke-width="1.8" stroke-linecap="round"/></svg>`,
);

export function ownershipBadge(lang: Lang, tool: Pick<PublicTool, "ownership">) {
  const m = t(lang);
  // 확인된 카드에만 표시(12/11 대표 결정: 「주인 미확인」은 빼고, 가져온 카드는 출처 줄이 말한다)
  return tool.ownership === "verified" ? html`<span class="badge badge-ok">${CHECK_ICON}${m.badge.verified}</span>` : "";
}

/** 공개 목록에서 가져와 AI가 요약했고, 만든 사람이 아직 넘겨받지 않은 카드 */
export function isAiSummary(tool: Pick<PublicTool, "ownership" | "source">): boolean {
  return tool.ownership !== "verified" && tool.source.startsWith("import");
}

/** 「앱 · Windows · 무료 · 직접 올림 · 12월 8일 갱신」. 가격을 모르면 가격 칸은 뺀다 */
export function metaLine(lang: Lang, tool: PublicTool, withDate: boolean): string {
  const m = t(lang);
  const parts: string[] = [m.kind[tool.kind]];
  for (const p of tool.platforms) parts.push(m.platform[p] ?? p);
  if (tool.pricing !== "unknown") parts.push(m.pricing[tool.pricing]);
  if (tool.open_source) parts.push(m.openSource);
  parts.push(m.source[tool.source]);
  if (isAiSummary(tool)) parts.push(m.aiSummary);
  if (withDate) parts.push(m.updated(formatDate(lang, tool.updated_at)));
  return parts.join(" · ");
}

export function toolHref(lang: Lang, slug: string): string {
  return pathFor(lang, `/tools/${encodeURIComponent(slug)}`);
}

/** 주의·경고 표시(12/11 대표 결정). 색만이 아니라 「주의」「경고」 낱말로도 구분 */
export function cautionBadges(lang: Lang, tool: Pick<PublicTool, "cautions">, cls = "badge") {
  const c = t(lang).caution;
  return tool.cautions.map((x) => html`<span class="${cls} ${cls}-${x.level === "warning" ? "danger" : "caution"}">${c.label[x.topic] ?? x.topic}</span>`);
}

/** 첫 화면의 작은 카드 */
export function toolCard(lang: Lang, tool: PublicTool) {
  return html`<li class="tcard">
<div class="line"><a class="name" href="${toolHref(lang, tool.slug)}">${tool.name}</a>${ownershipBadge(lang, tool)}${cautionBadges(lang, tool)}</div>
<p lang="en">${tool.tagline}</p>
<p class="meta">${metaLine(lang, tool, false)}</p>
</li>`;
}

/** 목록·검색 결과 한 줄 */
/** 새 도구 표시는 공개 30일 안(PLAN.md 23장 — 쓰임 신호가 없다고 묻히지 않게) */
export const NEW_DAYS = 30;

/** 보관됨 · 이유 / 새 도구 · 공개 n일 — 둘 다 아니면 빈칸 */
export function lifeBadge(lang: Lang, tool: Pick<PublicTool, "archived_at" | "archive_reason" | "published_at">, now = Date.now()) {
  const m = t(lang);
  if (tool.archived_at && tool.archive_reason) return html`<span class="badge badge-gray">${m.badge.archived[tool.archive_reason]}</span>`;
  if (!tool.published_at) return "";
  const days = Math.floor((now - new Date(tool.published_at).getTime()) / 864e5);
  return days >= 0 && days < NEW_DAYS ? html`<span class="badge badge-new">${m.badge.newTool(days)}</span>` : "";
}

export function resultItem(lang: Lang, tool: PublicTool) {
  const href = toolHref(lang, tool.slug);
  return html`<li class="ritem${tool.archived_at ? " ritem-archived" : ""}">
<div class="body">
<div class="line"><a class="name" href="${href}">${tool.name}</a>${ownershipBadge(lang, tool)}${lifeBadge(lang, tool)}${cautionBadges(lang, tool)}</div>
<p lang="en">${tool.tagline}</p>
<p class="meta">${metaLine(lang, tool, true)}</p>
</div>
<a class="btn" href="${href}" aria-label="${tool.name}: ${t(lang).list.details}">${t(lang).list.details}</a>
</li>`;
}
