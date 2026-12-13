// 대표 관리 화면(/admin) — 확정 시안 design/mockup-v1/Admin.dc.html. 대표만 보니 한국어로만.
// 시안과 다른 곳: AI 판정기별 결과(Llama·Mistral 각각)는 저장하지 않아 사유 코드만 보여 준다.
import { html } from "hono/html";
import type { AdminOverview, OpenReport } from "../db/admin";
import type { Owner } from "../db/owners";
import { t } from "../i18n";
import { cautionTopics } from "../lib/cautions";
import { page } from "./layout";

const KIND: Record<string, string> = { spam: "스팸·광고", malware: "위험한 프로그램", wrong_info: "틀린 정보", takedown: "게시 중단 요청", other: "그 밖의 문제" };
const CODE: Record<string, string> = {
  judge_unreadable: "판정기 답을 못 읽음",
  judge_error: "판정기 오류",
  instructions_to_ai: "AI에게 하는 지시 같은 글",
  spam: "스팸 같음",
  malware: "위험한 프로그램 같음",
  impersonation: "남을 사칭하는 것 같음",
  misleading: "속이는 설명 같음",
  not_software: "도구가 아닌 것 같음",
  adult: "성인물",
  hate: "혐오 표현",
  other: "그 밖의 까닭",
};
const ACTION: Record<string, string> = {
  "report.remove": "신고 → 게시 중단 확정",
  "report.dismiss": "신고 → 문제없음",
  "held.approve": "AI 보류 → 공개",
  "held.reject": "AI 보류 → 거절",
  "owner.suspend": "소유자 정지",
  "owner.unsuspend": "소유자 정지 풀기",
};

function remaining(due: string, now: number): { label: string; cls: string } {
  const h = Math.round((Date.parse(due) - now) / 3600_000);
  if (h < 0) return { label: `${-h}시간 지남`, cls: "late" };
  if (h < 6) return { label: `${h}시간 남음`, cls: "soon" };
  return { label: `${h}시간 남음`, cls: "" };
}

export function adminPage(o: { baseUrl: string; admin: Owner & { provider: string }; data: AdminOverview; now?: number }) {
  const now = o.now ?? Date.now();
  const d = o.data;
  const m = t("ko");
  const fmt = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Seoul" });
  // 주의·경고 표시: 지금 붙은 것과 누가 정했나(관리자가 지우면 AI가 다시 붙이지 않음)
  const cautionLine = (r: OpenReport) => {
    const topics = cautionTopics(r.cautions);
    if (!r.slug || (!topics.length && r.caution_by !== "admin")) return "";
    const C = t("ko").caution;
    return html`<p class="small">주의·경고 표시: ${topics.length ? topics.map((x) => C.label[x]).join(", ") : "없음"} · ${r.caution_by === "admin" ? "관리자가 정함" : "AI가 붙임"}</p>`;
  };
  const post = (action: string, label: string, cls = "", extra = html``) =>
    html`<form method="post" action="${action}" class="inline">${extra}<button class="btn btn-sm ${cls}" type="submit">${label}</button></form>`;
  const todo = d.reports.length + d.held.length;
  const first = d.reports[0];
  const firstLeft = first ? remaining(first.due_at, now) : null;

  const reportItem = (r: OpenReport) => {
    const left = remaining(r.due_at, now);
    const state =
      r.tool_status === "removed"
        ? html`<span class="tag">이미 내려짐</span>`
        : r.ownership === "verified"
          ? html`<span class="tag tag-ok">소유자 확인됨 · ${r.tool_status === "published" ? "공개 중" : "숨김"}</span>`
          : html`<span class="tag">${r.owner_id ? "소유자 미확인" : "가져온 도구"}${r.auto_hidden ? " · 자동으로 숨김" : r.tool_status === "hidden" ? " · 숨김" : " · 공개 중"}</span>`;
    const canSuspend = r.owner_id && !r.owner_is_admin;
    return html`<article class="pitem">
<div class="body">
<div class="line"><span class="tag ${left.cls}">${left.label}</span>${r.slug ? html`<a href="/tools/${r.slug}"><strong>${r.name}</strong></a>` : html`<strong>(지워진 도구)</strong>`}<span class="tag">${KIND[r.kind] ?? r.kind}</span>${state}</div>
${r.note ? html`<p class="quote">「${r.note}」</p>` : ""}
${cautionLine(r)}
<p class="small mut">${r.code} · ${fmt.format(new Date(r.created_at))} · ${r.reporter_email ? html`답장: <a href="mailto:${r.reporter_email}">${r.reporter_email}</a>` : "이메일 없음"}${r.owner_name ? ` · 소유자 ${r.owner_name} · 이 소유자에게 온 신고 ${r.owner_reports}건째` : ""}</p>
</div>
<div class="acts">
${r.auto_hidden ? post(`/admin/reports/${r.id}/remove`, "게시 중단 확정", "btn-navy") : post(`/admin/reports/${r.id}/remove`, "내리기", "btn-danger")}
${post(`/admin/reports/${r.id}/dismiss`, r.auto_hidden ? "다시 보이기" : "문제없음")}
${r.slug && cautionTopics(r.cautions).length ? post(`/admin/tools/${r.slug}/cautions/clear`, "표시 지우기") : ""}
${r.slug && (r.caution_by === "admin" || cautionTopics(r.cautions).length) ? post(`/admin/tools/${r.slug}/cautions/recheck`, "AI 다시 검사") : ""}
${canSuspend ? post(`/admin/owners/${r.owner_id}/suspend`, "소유자 정지", "btn-danger", html`<input type="hidden" name="note" value="신고 ${r.code}">`) : ""}
</div>
</article>`;
  };

  const body = html`<div class="stack dash stats">
<div>
<h1>${todo === 0 ? "오늘 볼 것이 없어요" : `오늘 볼 것 ${todo}건`}</h1>
<p class="mut" style="margin:0">목표는 주 30분. 신고는 접수 뒤 24시간 안에 처리해요. 아무것도 없으면 이 화면이 비어 있어요.</p>
</div>

<section class="nums admin-nums" aria-label="요약">
<article class="num-card"><h2>열린 신고</h2><p class="big">${d.reports.length}</p><p class="tiny ${firstLeft?.cls === "late" || firstLeft?.cls === "soon" ? "late-t" : "mut"}">${firstLeft ? `가장 급한 것: ${firstLeft.label}` : "없음"}</p></article>
<article class="num-card"><h2>AI 보류</h2><p class="big">${d.held.length}</p><p class="tiny mut">공개 안 된 채 기다리는 중</p></article>
<article class="num-card"><h2>정지된 소유자</h2><p class="big">${d.suspended.length}</p><p class="tiny mut">정지하면 도구가 숨겨지고 키도 못 써요</p></article>
<article class="num-card"><h2>소유자 확인된 도구</h2><p class="big">${d.verifiedCount.toLocaleString("ko-KR")}</p><p class="tiny mut">1,000개가 되면 수익 재논의</p></article>
</section>

<section class="card" id="reports">
<h2>신고·게시 중단 요청</h2>
${d.reports.length ? html`<div class="plist">${d.reports.map(reportItem)}</div>` : html`<p class="mut">열린 신고가 없어요.</p>`}
</section>

<section class="card" id="held">
<h2>AI 보류</h2>
<p class="small mut">AI 판정기 둘이 엇갈렸거나 「보류」라고 한 글이에요. 공개하면 원래 바로 공개될 글은 바로 공개되고, 소유자 승인이 필요한 글은 소유자 승인 대기로 넘어가요.</p>
${d.held.length
    ? html`<div class="plist">${d.held.map(
        (h) => html`<article class="pitem">
<div class="body">
<div class="line"><strong>${h.name}</strong><span class="tag ${h.type === "new" ? "tag-new" : "tag-edit"}">${h.type === "new" ? "새 도구" : "고친 글"}</span><span class="tag">${(m.kind as Record<string, string>)[h.kind] ?? h.kind}</span></div>
<p lang="en" class="quote">${h.tagline}</p>
<p class="small mut">${h.codes.length ? `판정: ${h.codes.map((x) => CODE[x] ?? x).join(" · ")} · ` : ""}올린 곳: ${h.by.startsWith("repo:") ? `GitHub 저장소 ${h.by.slice(5)}` : h.by.startsWith("agent:") ? h.by.slice(6) : "소유자가 직접"}${h.owner_name ? ` (소유자 ${h.owner_name})` : ""}</p>
</div>
<div class="acts">
${post(`/admin/held/${h.tool_id}/approve`, "공개", "", h.rev ? html`<input type="hidden" name="rev" value="${h.rev}">` : html``)}
${post(`/admin/held/${h.tool_id}/reject`, "거절", "btn-navy", h.rev ? html`<input type="hidden" name="rev" value="${h.rev}">` : html``)}
</div>
</article>`,
      )}</div>`
    : html`<p class="mut">기다리는 글이 없어요.</p>`}
</section>

<section class="card" id="suspended">
<h2>정지</h2>
${d.suspended.length
    ? html`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>누구</th><th>언제·왜</th><th></th></tr></thead><tbody>
${d.suspended.map(
        (s) => html`<tr><td><strong>${s.display_name}</strong>${s.github_login ? ` (GitHub ${s.github_login})` : ""}</td><td>${s.suspended_at ? fmt.format(new Date(s.suspended_at)) : ""}${s.suspended_note ? ` · ${s.suspended_note}` : ""}</td><td class="nowrap" style="text-align:right">${post(`/admin/owners/${s.id}/unsuspend`, "정지 풀기")}</td></tr>`,
      )}</tbody></table></div>`
    : html`<p class="mut">정지된 소유자가 없어요.</p>`}
<p class="small mut">정지하면 그 소유자의 공개 도구가 모두 숨겨지고, 로그인과 에이전트 키도 멈춰요. 풀면 정지 때 숨겼던 도구가 다시 보여요.</p>
</section>

<section class="card" id="log">
<h2>처리 기록</h2>
${d.log.length
    ? html`<ol class="alist">${d.log.map((l) => html`<li><span class="mut nowrap">${fmt.format(new Date(l.at))}</span><span>${l.tool_name ? `${l.tool_name} · ` : ""}${ACTION[l.action] ?? l.action}</span></li>`)}</ol>`
    : html`<p class="mut">아직 없어요.</p>`}
</section>
</div>`;

  return page({
    lang: "ko",
    path: "/admin",
    baseUrl: o.baseUrl,
    title: "관리 · MakerIndex",
    description: "관리",
    noindex: true,
    body,
    ownerBar: {
      name: o.admin.display_name,
      via: o.admin.provider === "github" ? "GitHub 로그인" : o.admin.provider === "dev" ? "시험용 로그인" : o.admin.provider,
      logout: "로그아웃",
      badge: "관리",
      current: 0,
      links: [
        ["#reports", "신고"],
        ["#held", "AI 보류"],
        ["#suspended", "정지"],
        ["#log", "처리 기록"],
        ["/ko/dashboard", "내 대시보드"],
      ],
    },
  });
}
