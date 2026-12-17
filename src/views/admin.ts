// 대표 관리 화면(/admin) — 확정 시안 design/mockup-v1/Admin.dc.html. 대표만 보니 한국어로만.
// 시안과 다른 곳: AI 판정기별 결과(Llama·Mistral 각각)는 저장하지 않아 사유 코드만 보여 준다.
import { html } from "hono/html";
import type { AdminOverview, OpenReport } from "../db/admin";
import type { Owner } from "../db/owners";
import { type Order, doneBy, jobOf, openTrouble, startBy } from "../db/orders";
import type { SearchLink } from "../db/search-link";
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

/** 조사 주문 목록. url은 고객의 주문 주소, why는 환불하거나 확인해야 하는 까닭 */
/** 메일 연결(Cloudflare Email Sending). on: 배포 설정에 연결이 있음, said: 시험 메일 결과 */
export type MailAdmin = { on: boolean; said?: string; bad?: boolean };
export type OrderAdmin = { list: { order: Order; url: string; why: string | null }[]; drafts: number; find?: string; said?: string; bad?: boolean };

export function adminPage(o: { baseUrl: string; admin: Owner & { provider: string }; data: AdminOverview; now?: number; search?: { links: SearchLink[]; made?: string; bad?: boolean }; orders?: OrderAdmin; mail?: MailAdmin }) {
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
<article class="num-card"><h2>소유자 확인된 도구</h2><p class="big">${d.verifiedCount.toLocaleString("ko-KR")}</p><p class="tiny mut">만든 사람이 증명을 마친 도구</p></article>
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

<section class="card" id="check-stats">
<h2>무료 점검 통계에서 지우기</h2>
<p class="small mut">메일로 「통계에서 빼 달라」는 요청을 받으면 도메인을 넣으세요. 그 도메인의 기록을 모두 지워요(주소는 저장돼 있지 않아서 도메인으로만 찾아요).</p>
<form method="post" action="/admin/check-stats/forget" class="form"><input name="domain" type="text" maxlength="300" required aria-label="도메인" placeholder="example.com"><button class="btn" type="submit">지우기</button></form>
</section>

${o.mail
    ? html`<section class="card" id="mail">
<h2>메일</h2>
<p class="small mut">${o.mail.on ? "주문 메일을 보낼 수 있어요. 보내는 주소와 대표 알림을 받는 주소는 hello@makerindex.dev예요." : "메일 연결이 없어서 주문 메일을 보내지 않아요. 고객은 주문 페이지 주소로, 대표는 이 화면으로 같은 내용을 봐요."}</p>
${o.mail.said ? html`<p class="${o.mail.bad ? "late-t" : "quote"}" role="status">${o.mail.said}</p>` : ""}
${o.mail.on ? post("/admin/mail-test", "나에게 시험 메일 보내기") : ""}
</section>`
    : ""}

${o.orders
    ? html`<section class="card" id="orders">
<h2>조사 주문</h2>
<p class="small mut">결제한 주문이에요. 결제 전인 신청은 ${o.orders.drafts}건이고, 30일 뒤에 지워져요.</p>
${o.orders.said ? html`<p class="${o.orders.bad ? "late-t" : "quote"}" role="status">${o.orders.said}</p>` : ""}
<form method="get" action="/admin#orders" class="form search-make"><input name="order" type="text" maxlength="40" value="${o.orders.find ?? ""}" aria-label="주문 번호" placeholder="MI-20261216-ABC123"><button class="btn btn-sm" type="submit">주문 찾기</button>${o.orders.find ? html`<a class="btn btn-sm" href="/admin#orders">모두 보기</a>` : ""}</form>
${o.orders.list.length ? "" : html`<p class="small mut">${o.orders.find ? "그 번호의 주문이 없어요. 결제하지 않은 신청은 여기에 나오지 않아요." : "아직 결제한 주문이 없어요."}</p>`}
${o.orders.list.map(({ order: x, url, why }) => {
        // 표준으로 올린 주문은 처음 결제와 차액을 더한 금액을 받았고, 환불도 둘 다 돌려준다
        const cash = (n: number) => (x.currency === "KRW" ? `${n.toLocaleString("en-US")}원` : `$${(n / 100).toFixed(2)}`), up = x.up_ref ? (x.up_amount ?? 0) : 0;
        const no = x.id.toUpperCase(), money = x.currency ? cash((x.amount ?? 0) + up) : "결제 전", plus = up ? ` (표준으로 올린 차액 ${cash(up)} 포함)` : "";
        const when = (iso: string) => fmt.format(new Date(iso));
        const state = { draft: "결제 전", paid: "시작 전", started: "조사할 것", done: "끝남", refunded: "환불함" }[x.state];
        const due = x.state === "paid" ? `${when(startBy(x))}까지 시작할 수 있음` : x.state === "started" ? `${when(doneBy(x))}까지 리포트를 드려야 함 (${remaining(doneBy(x), now).label})` : x.state === "done" ? `${when(x.done_at!)}에 드림` : x.state === "refunded" ? `${when(x.refunded_at!)}에 환불함` : "";
        return html`<article class="pitem order-item"><div class="body"><div class="line"><strong>${x.name}</strong><span class="tag">${state}</span><span class="tag">${x.plan === "basic" ? "기본" : "표준"}</span><span class="tag">${x.lang === "ko" ? "한국어" : "영어"}</span></div>
<p class="small mut">${no} · ${new URL(x.site).hostname} · ${money}${plus}${due ? ` · ${due}` : ""}</p>
<p class="small mut">${x.email}${x.owner_agreed_at ? " · 소유자 확인과 점검 동의 완료" : ""}${x.search_token ? " · 검색 자료 연결 화면을 엶" : ""}</p>
${why ? html`<p class="late-t">${why}</p>` : ""}${x.trouble && !openTrouble(x) ? html`<p class="small mut">${x.trouble}</p>` : ""}
${x.state === "started" || x.state === "done" ? html`<form method="post" action="/admin/orders/${x.id}/done" enctype="multipart/form-data" class="form search-make"><input name="file" type="file" accept=".ndjson" required aria-label="${no} 리포트 파일(report/upload.ndjson)"><button class="btn btn-sm" type="submit">${x.state === "done" ? "리포트 바꾸기" : "리포트 올리고 끝내기"}</button></form>` : ""}
${(x.state === "done" || x.state === "refunded") && x.questions.length ? html`<form method="post" action="/admin/orders/${x.id}/erase" class="inline">${x.state === "done" && x.report_url ? html`<a class="btn btn-sm" href="${url}/report">리포트 보기</a>` : ""} <label class="small"><input type="checkbox" name="sure" value="1" required> 고객이 지워 달라고 했어요</label> <button class="btn btn-sm" type="submit">${x.report_url ? "리포트 지우기" : "조사 내용 지우기"}</button></form>` : ""}
${x.payment_ref && x.state !== "refunded" ? html`<form method="post" action="/admin/orders/${x.id}/refund" class="inline"><label class="small"><input type="checkbox" name="sure" value="1" required> ${money} 전액 환불을 확인했어요</label> <button class="btn btn-sm" type="submit">전액 환불</button></form>` : ""}</div>
<div class="acts"><button class="btn btn-sm" type="button" data-copy="${JSON.stringify(jobOf(x), null, 2)}" data-copied="복사했어요">조사 파일 복사</button><button class="btn btn-sm" type="button" data-copy="${url}" data-copied="복사했어요">주문 주소 복사</button>${openTrouble(x) ? post(`/admin/orders/${x.id}/seen`, "확인했어요") : ""}</div></article>`;
      })}
</section>`
    : ""}

${o.search
    ? html`<section class="card" id="search">
<h2>검색 자료 연결</h2>
<p class="small mut">조사 고객에게 보낼 링크를 만들어요. 고객이 그 링크에서 Google이나 Bing을 연결하면 등록된 페이지 수를 한 번 읽어요. 링크와 읽은 숫자는 30일 뒤에 지워져요.</p>
${o.search.made ? html`<p class="quote">${o.search.made}</p><p><button class="btn btn-pink btn-sm" type="button" data-copy="${o.search.made}" data-copied="복사했어요">링크 복사</button> <span class="small mut">이 링크는 지금만 보여요. 복사해서 고객에게 보내 주세요.</span></p>` : ""}
${o.search.bad ? html`<p class="late-t">주문 이름과 https로 열리는 사이트 주소를 적어 주세요.</p>` : ""}
<form method="post" action="/admin/search-links" class="form search-make"><input name="label" type="text" maxlength="60" required aria-label="주문 이름" placeholder="주문 이름"><input name="site" type="text" maxlength="300" required aria-label="사이트 주소" placeholder="사이트 주소"><select name="lang" aria-label="고객이 볼 언어"><option value="ko">한국어</option><option value="en">영어</option></select><button class="btn btn-sm" type="submit">링크 만들기</button></form>
${o.search.links.map((x) => {
        const data = { site: x.site, google: x.google?.state === "done" ? x.google : null, bing: x.bing?.state === "done" ? x.bing : null };
        const say = (s?: string) => (s === "done" ? "읽음" : s === "reading" ? "읽는 중" : s === "nodata" ? "아직 숫자 없음" : s === "nosite" ? "그 계정에 사이트 없음" : s ? "실패" : "아직");
        return html`<article class="pitem"><div class="body"><div class="line"><strong>${x.label}</strong><span class="tag">${new URL(x.site).hostname}</span><span class="tag">Google ${say(x.google?.state)}</span><span class="tag">Bing ${say(x.bing?.state)}</span></div><p class="small mut">${fmt.format(new Date(x.createdAt))}에 만듦${x.google?.state === "done" ? ` · Google ${x.google.indexed}/${x.google.checked! - x.google.failed!}` : ""}${x.bing?.state === "done" ? ` · Bing ${x.bing.inIndex}` : ""}</p></div>${data.google || data.bing ? html`<div class="acts"><button class="btn btn-sm" type="button" data-copy="${JSON.stringify(data)}" data-copied="복사했어요">숫자 복사</button></div>` : ""}</article>`;
      })}
</section>`
    : ""}
<section class="card" id="steps">
<h2>점검에서 신청까지</h2>
<div class="tbl-wrap"><table class="tbl" style="min-width:0"><thead><tr><th scope="col">단계</th><th scope="col">최근 30일</th><th scope="col">최근 7일</th></tr></thead><tbody>${d.steps.map((s) => html`<tr><th scope="row">${s.label}</th><td>${s.month.toLocaleString("ko-KR")}</td><td>${s.week.toLocaleString("ko-KR")}</td></tr>`)}</tbody></table></div>
<p class="small mut">횟수예요. 같은 사람이 두 번 보면 두 번으로 세고, 누가 왔는지는 남기지 않아요. 로봇과 우리가 시험한 방문은 빼요.</p>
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
        ["#steps", "방문"],
        ["#log", "처리 기록"],
        ["/ko/dashboard", "내 대시보드"],
      ],
    },
  });
}
