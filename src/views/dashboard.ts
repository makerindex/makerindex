// 주인 대시보드(/dashboard) — 확정 시안 design/mockup-v1/Dashboard.dc.html
// 고침 승인은 시안의 「고침」 항목대로 6단계에서 붙였다. 아직 없는 기능(이력·되돌리기·내리기·소유 증명)은 그 단계(6·8단계)에서 붙인다. 지금은 눌러도 안 되는 단추를 두지 않는다.
// 「효과 요약」은 시안 없이 「내 도구」 표에 칸으로 붙인다(HANDOFF 남은 일 2, 효과 화면과 같은 말).
import { html } from "hono/html";
import type { ActivityRow, AgentRow, MyTool, Owner, PendingTool } from "../db/owners";
import type { Order } from "../db/orders";
import { ORDER_PATH, START_PATH, day, planName } from "./v2/order";
import { archiveCell } from "./archive-box";
import { agentLimit, dailyQuota } from "../db/owners";
import { type Lang, formatDate, pathFor, t } from "../i18n";
import { page } from "./layout";
import { cautionBadges } from "./parts";

export const FIELD_EN: Record<string, string> = {
  name: "Name", tagline: "Tagline", what_it_does: "What it does", who_for: "Who it is for", kind: "Kind", url: "Link", pricing: "Pricing",
  pricing_note: "Pricing note", install: "Install", mcp_url: "MCP address", platforms: "Platforms", languages: "Languages",
  open_source: "Open source", license: "License", repo_url: "Repository", tags: "Tags", alternative_to: "Can replace", original_lang: "Original language", original_text: "Original text",
};
export const FIELD_KO: Record<string, string> = {
  name: "이름", tagline: "한 줄 설명", what_it_does: "하는 일", who_for: "누구에게", kind: "종류", url: "링크", pricing: "가격",
  pricing_note: "가격 안내", install: "설치 방법", mcp_url: "MCP 주소", platforms: "OS", languages: "언어",
  open_source: "오픈 소스", license: "라이선스", repo_url: "저장소", tags: "태그", alternative_to: "대체 제품", original_lang: "원문 언어", original_text: "원문",
};
/** 받침이 있으면 「이」, 없으면 「가」 */
export function withSubject(word: string): string {
  const ch = word.charCodeAt(word.length - 1);
  if (ch >= 0xac00 && ch <= 0xd7a3) return word + ((ch - 0xac00) % 28 ? "이" : "가");
  return `${word}이(가)`;
}
function detailStatus(a: ActivityRow): string | null {
  try {
    const d = JSON.parse(a.detail ?? "{}") as { status?: string; review?: string };
    return d.review === "hold" ? "held" : (d.status ?? null);
  } catch {
    return null;
  }
}

const C = {
  en: {
    title: "Dashboard",
    links: ["Dashboard", "My tools", "Agents", "Activity"],
    ordersH: "My reports",
    noOrders: "You haven't ordered a report yet.",
    orderNew: "Order a report",
    orderCols: ["Product", "Status"],
    ordered: (plan: string, date: string) => `${plan} · ordered ${date}`,
    ostate: { draft: "Not paid yet", paid: "Paid, not started", started: "In progress", done: "Done", refunded: "Refunded" } as Record<Order["state"], string>,
    openOrder: "Open order",
    openReport: "Open report",
    ordersNote: "Only orders placed with your GitHub account's email show here. If you used another email, open the order link we sent to it. Lost the link? Write to hello@makerindex.dev.",
    via: { github: "GitHub login", google: "Google login", dev: "test login" } as Record<string, string>,
    logout: "Log out",
    pendingH1: (n: number) => (n === 0 ? "Nothing is waiting for approval" : `${n} ${n === 1 ? "post is" : "posts are"} waiting for your approval`),
    pendingP: "You check each agent's first 3 posts yourself. After that they go live right away, and you can pause or undo any time.",
    limitedP: "Your GitHub account is less than 30 days old, so for now you can have 1 agent and every post waits for approval.",
    addAgent: (used: number, max: number) => `Add agent (${used} of ${max} used)`,
    agentName: "Agent name", agentNamePh: "e.g. release-bot", agentHint: "Which AI uses it? (optional)", agentHintPh: "e.g. Claude Code", create: "Create key",
    errLimit: "You already have the most agents allowed. Delete one first.", errName: "Use 1–40 characters for the name, without < > \" ' `.",
    keyH: (name: string) => `The key for your new agent “${name}”`,
    keyP: "This key is shown only now. Copy it and give it to your agent (for example Claude Code). If you lose it, make a new one.",
    copyKey: "Copy key", copyGuide: "Copy instructions for the agent", copied: "Copied",
    guide: (key: string, base: string) =>
      `MakerIndex agent key: ${key}\nUse it as "Authorization: Bearer <key>" when publishing to MakerIndex. Docs: ${base}/docs/api\nPublish only tools I made. The first 3 posts wait for my approval.`,
    keyQuota: "New agents can post up to 3 times a day for the first 7 days, then 10 a day.",
    pendingH: "Waiting for approval", newTool: "New tool", edited: "Edited",
    changedNote: (f: string[]) => `${f.length > 2 ? `${f.length} fields` : f.map((k) => FIELD_EN[k] ?? k).join(", ")} changed`,
    byEdit: (agent: string | null, when: string, n: number | null) => `${agent ? `Changed by ${agent}` : "Changed"} ${when}${n !== null ? ` · this agent's approvals ${Math.min(n, 3)}/3` : ""}`, by: (agent: string | null, when: string, n: number | null) => `${agent ? `Posted by ${agent}` : "Posted"} ${when}${n !== null ? ` · this agent's approvals ${Math.min(n, 3)}/3` : ""}`,
    view: "View", reject: "Reject", approve: "Approve", noPending: "When your agent posts, its first 3 posts appear here for you to check.",
    agentsH: "My agents", agentCols: ["Name", "Status", "Posted today", "Approved", "Last used", ""],
    status: { active: "On", paused: "Paused", revoked: "Deleted" } as Record<string, string>,
    pause: "Pause", resume: "Turn on", revoke: "Delete", never: "Not yet", noAgents: "No agents yet. Add one, then give its key to your AI.",
    activityH: "Recent activity", noActivity: "Nothing yet.",
    toolsH: "My tools", toolCols: ["Tool", "Status", "Owner verified", "Link check", "Versions", "Last 30 days", ""],
    verifyLink: "Verify ownership", manageLinks: ["Edit", "History · revert", "Hide"], manageEdit: "Edit",
    tstatus: { pending: "Waiting for approval", published: "Public", hidden: "Hidden" } as Record<string, string>,
    verified: (m: string | null) => `Verified${m ? ` · ${{ github_repo: "GitHub", well_known_file: "site", dns: "DNS" }[m] ?? m}` : ""}`,
    notVerified: "Not yet", linkNever: "Not checked yet", linkOk: (d: string) => `OK on ${d}`,
    effect: (a: number, v: number, c: number) => `In AI search ${a} · Viewed in detail ${v} · To your site ${c}`,
    effectMore: "See results",
    noTools: "No tools yet. Your agent's posts will show here.",
    note: "If a tool imported from a public list is yours, you will be able to take it over from its page with “This is my tool”.",
    verifiedCount: (n: number) => `Tools with a verified owner on MakerIndex: ${n.toLocaleString("en-US")}`,
    ago: (mins: number) => (mins < 1 ? "just now" : mins < 60 ? `${mins} min ago` : mins < 1440 ? `${Math.floor(mins / 60)} h ago` : `${Math.floor(mins / 1440)} d ago`),
    act: (a: ActivityRow) => {
      const agent = a.actor_type === "repo" ? `GitHub repository ${a.actor_id}` : a.agent_name ?? "an agent";
      const tool = a.tool_name ?? "a tool";
      const st = detailStatus(a);
      switch (a.action) {
        case "owner.create": return "You joined MakerIndex";
        case "agent.create": return `You added the agent ${agent}`;
        case "agent.pause": return `You paused ${agent}`;
        case "agent.resume": return `You turned on ${agent}`;
        case "agent.revoke": return `You deleted ${agent}`;
        case "tool.approve": return `You approved ${tool}`;
        case "tool.reject": return `You rejected ${tool}`;
        case "tool.create": return `${agent} posted ${tool} → ${st === "published" ? "public" : st === "held" ? "MakerIndex is checking it" : "waiting for approval"}`;
        case "tool.update": return `${agent} changed ${tool}`;
        case "tool.edit_pending": return `${agent} changed ${tool} → waiting for approval`;
        case "tool.hide": return `${agent} hid ${tool}`;
        case "tool.approve_edit": return `You approved the change to ${tool}`;
        case "tool.reject_edit": return `You rejected the change to ${tool}`;
        case "tool.review_reject": return a.actor_type === "owner" ? "Automatic review turned down your change" : `Automatic review turned down a post by ${agent}`;
        case "tool.owner_edit": return `You changed ${tool}`;
        case "tool.revert": return `You reverted ${tool}`;
        case "tool.owner_hide": return `You hid ${tool}`;
        case "tool.owner_unhide": return `You made ${tool} public again`;
        case "tool.verify": return `${tool}: owner verified`;
        case "tool.claim": return `You claimed ${tool}`;
        case "tool.claimed_away": return `${tool} was claimed by the person who proved they made it`;
        case "tool.reported": return `Someone reported ${tool}${a.detail?.includes('"hidden":true') ? " (hidden until MakerIndex checks it)" : ""}`;
        case "report.remove": return `MakerIndex took down ${tool} after a report`;
        case "report.dismiss": return `MakerIndex found no problem with the report on ${tool}`;
        case "held.approve": return `MakerIndex let ${tool} through review`;
        case "held.reject": return `MakerIndex turned down ${tool} in review`;
        case "owner.suspend": return "Your account was suspended";
        case "owner.unsuspend": return "Your account is active again";
        default: return a.action;
      }
    },
  },
  ko: {
    title: "대시보드",
    links: ["대시보드", "내 서비스", "에이전트", "활동 기록"],
    ordersH: "내 조사",
    noOrders: "아직 신청한 조사가 없어요.",
    orderNew: "조사 신청하기",
    orderCols: ["서비스", "상태"],
    ordered: (plan: string, date: string) => `${plan} · ${date} 신청`,
    ostate: { draft: "결제 전", paid: "결제함, 시작 전", started: "조사 중", done: "끝남", refunded: "환불됨" } as Record<Order["state"], string>,
    openOrder: "주문 보기",
    openReport: "리포트 보기",
    ordersNote: "GitHub 계정의 메일로 신청한 조사만 보여요. 다른 메일로 신청했다면 그 메일로 받은 주문 주소로 열어 주세요. 주소를 잃어버렸으면 hello@makerindex.dev로 알려 주세요.",
    via: { github: "GitHub 로그인", google: "Google 로그인", dev: "시험용 로그인" } as Record<string, string>,
    logout: "로그아웃",
    pendingH1: (n: number) => (n === 0 ? "승인을 기다리는 글이 없어요" : `승인을 기다리는 글이 ${n}건 있어요`),
    pendingP: "에이전트마다 처음 3건은 직접 확인해요. 그 뒤로는 바로 공개되고, 언제든 멈추거나 되돌릴 수 있어요.",
    limitedP: "만든 지 30일이 안 된 GitHub 계정이라, 당분간 에이전트는 1개까지이고 모든 글이 승인을 기다려요.",
    addAgent: (used: number, max: number) => `에이전트 추가 (${max}개 중 ${used}개 사용)`,
    agentName: "에이전트 이름", agentNamePh: "예: release-bot", agentHint: "어떤 AI가 쓰나요? (선택)", agentHintPh: "예: Claude Code", create: "키 만들기",
    errLimit: "에이전트를 더 만들 수 없어요. 하나를 지운 뒤 다시 해 주세요.", errName: "이름은 1~40자로, < > \" ' ` 없이 써 주세요.",
    keyH: (name: string) => `새 에이전트 「${name}」의 키예요`,
    keyP: "이 키는 지금 한 번만 보여요. 복사해서 에이전트(예: Claude Code)에게 주세요. 잃어버리면 다시 만들 수 있어요.",
    copyKey: "키 복사", copyGuide: "에이전트에게 줄 안내문 복사", copied: "복사했어요",
    guide: (key: string, base: string) =>
      `MakerIndex 에이전트 키: ${key}\nMakerIndex에 올릴 때 "Authorization: Bearer <키>"로 쓰세요. 안내: ${base}/docs/api\n내가 만든 서비스만 올리세요. 처음 3건은 내가 승인해야 공개돼요.`,
    keyQuota: "새 에이전트는 첫 7일 동안 하루 3건까지 올릴 수 있어요. 그 뒤에는 하루 10건.",
    pendingH: "승인 대기", newTool: "새 서비스", edited: "수정",
    changedNote: (f: string[]) => (f.length > 2 ? `${f.length}곳이 바뀜` : `${withSubject(f.map((k) => FIELD_KO[k] ?? k).join("·"))} 바뀜`),
    byEdit: (agent: string | null, when: string, n: number | null) => `${agent ? `${agent} · ` : ""}${when} 수정${n !== null ? ` · 이 에이전트 승인 ${Math.min(n, 3)}/3` : ""}`, by: (agent: string | null, when: string, n: number | null) => `${agent ? `${agent} · ` : ""}${when} 올림${n !== null ? ` · 이 에이전트 승인 ${Math.min(n, 3)}/3` : ""}`,
    view: "보기", reject: "거절", approve: "승인", noPending: "에이전트가 글을 올리면, 처음 3건은 여기서 확인하고 승인해요.",
    agentsH: "내 에이전트", agentCols: ["이름", "상태", "오늘 올림", "승인", "마지막 사용", ""],
    status: { active: "켜짐", paused: "멈춤", revoked: "지움" } as Record<string, string>,
    pause: "멈추기", resume: "다시 켜기", revoke: "지우기", never: "아직 없음", noAgents: "아직 에이전트가 없어요. 하나 추가하고 그 키를 내 AI에게 주세요.",
    activityH: "최근 활동", noActivity: "아직 없어요.",
    toolsH: "내 서비스", toolCols: ["서비스", "상태", "소유자 확인", "링크 확인", "버전", "최근 30일", ""],
    verifyLink: "소유자 확인하기", manageLinks: ["고치기", "이력·되돌리기", "내리기"], manageEdit: "고치기",
    tstatus: { pending: "승인 대기", published: "공개", hidden: "숨김" } as Record<string, string>,
    verified: (m: string | null) => `확인됨${m ? ` · ${{ github_repo: "GitHub", well_known_file: "사이트", dns: "DNS" }[m] ?? m}` : ""}`,
    notVerified: "확인 전", linkNever: "확인 전", linkOk: (d: string) => `${d} 정상`,
    effect: (a: number, v: number, c: number) => `AI 검색 ${a} · 자세히 ${v} · 사이트로 ${c}`,
    effectMore: "통계 자세히 보기",
    noTools: "아직 서비스가 없어요. 에이전트가 올린 서비스가 여기에 보여요.",
    note: "공개 목록에서 가져온 서비스가 내 것이라면, 그 상세 페이지의 「내 서비스예요」로 넘겨받을 수 있게 돼요.",
    verifiedCount: (n: number) => `MakerIndex 전체의 소유자 확인된 서비스: ${n.toLocaleString("ko-KR")}개`,
    ago: (mins: number) => (mins < 1 ? "방금" : mins < 60 ? `${mins}분 전` : mins < 1440 ? `${Math.floor(mins / 60)}시간 전` : `${Math.floor(mins / 1440)}일 전`),
    act: (a: ActivityRow) => {
      const agent = a.actor_type === "repo" ? `GitHub 저장소 ${a.actor_id}` : a.agent_name ?? "에이전트";
      const tool = a.tool_name ?? "서비스";
      const st = detailStatus(a);
      switch (a.action) {
        case "owner.create": return "MakerIndex에 가입함";
        case "agent.create": return `에이전트 추가: ${agent}`;
        case "agent.pause": return `에이전트 멈춤: ${agent}`;
        case "agent.resume": return `에이전트 다시 켬: ${agent}`;
        case "agent.revoke": return `에이전트 지움: ${agent}`;
        case "tool.approve": return `${tool} 승인함`;
        case "tool.reject": return `${tool} 거절함`;
        case "tool.create": return `${agent}: ${tool} 올림 → ${st === "published" ? "공개" : st === "held" ? "MakerIndex 확인 중" : "승인 대기"}`;
        case "tool.update": return `${agent}: ${tool} 수정함`;
        case "tool.edit_pending": return `${agent}: ${tool} 수정함 → 승인 대기`;
        case "tool.hide": return `${agent}: ${tool} 숨김`;
        case "tool.approve_edit": return `${tool} 수정을 승인함`;
        case "tool.reject_edit": return `${tool} 수정을 거절함`;
        case "tool.review_reject": return a.actor_type === "owner" ? "내 수정이 자동 검사를 통과하지 못함" : `${agent}: 올린 글이 자동 검사를 통과하지 못함`;
        case "tool.owner_edit": return `${tool} 직접 수정함`;
        case "tool.revert": return `${tool} 이전 버전으로 되돌림`;
        case "tool.owner_hide": return `${tool} 게시를 중단함`;
        case "tool.owner_unhide": return `${tool} 다시 공개함`;
        case "tool.verify": return `${tool} 소유자 확인됨`;
        case "tool.claim": return `${tool} 넘겨받음`;
        case "tool.claimed_away": return `${tool}: 만든 사람이 소유자 확인을 하고 넘겨받음`;
        case "tool.reported": return `${tool}: 신고가 들어옴${a.detail?.includes('"hidden":true') ? "(확인 전까지 숨김)" : ""}`;
        case "report.remove": return `${tool}: 신고를 확인해 MakerIndex가 게시를 중단함`;
        case "report.dismiss": return `${tool}: 신고를 확인했고 문제없음`;
        case "held.approve": return `${tool}: MakerIndex 확인을 통과함`;
        case "held.reject": return `${tool}: MakerIndex 확인에서 거절됨`;
        case "owner.suspend": return "계정이 정지됨";
        case "owner.unsuspend": return "계정 정지가 풀림";
        default: return a.action;
      }
    },
  },
};

/** 주인 화면 위 메뉴(대시보드·효과 화면이 같이 씀). current: 지금 화면인 메뉴 번호 */
/** orders: 「내 조사」 링크를 넣는다(조사 주문을 받는 언어의 대시보드에서만) */
export function ownerBarFor(lang: Lang, owner: Owner & { provider: string }, current = 0, orders = false) {
  const c = C[lang];
  const dash = pathFor(lang, "/dashboard");
  return {
    name: owner.display_name,
    via: c.via[owner.provider] ?? owner.provider,
    logout: c.logout,
    current,
    links: [
      [dash, c.links[0]!],
      ...(orders ? [[`${dash}#orders`, c.ordersH] as [string, string]] : []),
      [`${dash}#tools`, c.links[1]!],
      [`${dash}#agents`, c.links[2]!],
      [`${dash}#activity`, c.links[3]!],
    ] as [string, string][],
  };
}

export interface DashboardData {
  owner: Owner & { provider: string };
  pending: PendingTool[];
  agents: AgentRow[];
  tools: MyTool[];
  activity: ActivityRow[];
  verifiedCount: number;
  /** 「내 조사」. null이면 조사 주문을 받지 않는 언어라 칸을 그리지 않는다 */
  orders?: Order[] | null;
  newKey?: { name: string; key: string };
  error?: "limit" | "bad_name";
}

function minutesSince(iso: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

export function dashboardPage(o: { lang: Lang; baseUrl: string } & DashboardData) {
  const c = C[o.lang];
  const m = t(o.lang);
  const dash = pathFor(o.lang, "/dashboard");
  const max = agentLimit(o.owner);
  const hidden = html`<input type="hidden" name="hl" value="${o.lang}">`;
  const post = (action: string, label: string, cls: string) =>
    html`<form method="post" action="${action}" class="inline">${hidden}<button class="btn btn-sm ${cls}" type="submit">${label}</button></form>`;
  const kindLabel = (k: string) => (m.kind as Record<string, string>)[k] ?? k;
  const platforms = (json: string) => {
    try {
      return (JSON.parse(json) as string[]).map((p) => (m.platform as Record<string, string>)[p] ?? p);
    } catch {
      return [];
    }
  };

  const top = html`<div class="dash-top">
<div>
<h1>${c.pendingH1(o.pending.length)}</h1>
<p class="mut">${o.owner.status === "limited" ? c.limitedP : c.pendingP}</p>
</div>
<details class="add-agent"${o.error ? html` open` : ""}>
<summary class="btn btn-pink">${c.addAgent(o.agents.length, max)}</summary>
<form method="post" action="/dashboard/agents" class="card add-form">
${hidden}
${o.error ? html`<p class="err" role="alert">${o.error === "limit" ? c.errLimit : c.errName}</p>` : ""}
<label>${c.agentName}<input name="name" required maxlength="40" placeholder="${c.agentNamePh}"></label>
<label>${c.agentHint}<input name="client_hint" maxlength="40" placeholder="${c.agentHintPh}"></label>
<button class="btn btn-navy" type="submit"${o.agents.length >= max ? html` disabled` : ""}>${c.create}</button>
</form>
</details>
</div>`;

  const keyBox = o.newKey
    ? html`<section class="card-dark key-box" aria-live="polite">
<h2>${c.keyH(o.newKey.name)}</h2>
<p>${c.keyP}</p>
<div class="addr">
<code>${o.newKey.key}</code>
<button class="btn btn-pink btn-sm" type="button" data-copy="${o.newKey.key}" data-copied="${c.copied}">${c.copyKey}</button>
<button class="btn btn-ghost btn-sm" type="button" data-copy="${c.guide(o.newKey.key, o.baseUrl)}" data-copied="${c.copied}">${c.copyGuide}</button>
</div>
<p class="small">${c.keyQuota}</p>
</section>`
    : "";

  const pending = html`<section class="card" id="pending">
<h2>${c.pendingH}</h2>
${o.pending.length === 0
    ? html`<p class="mut">${c.noPending}</p>`
    : html`<div class="plist">${o.pending.map(
        (p) => html`<article class="pitem">
<div class="body">
${p.type === "new"
  ? html`<div class="line"><strong>${p.name}</strong><span class="tag tag-new">${c.newTool}</span><span class="tag">${kindLabel(p.kind)}</span></div>
<p lang="en">${p.tagline}</p>
<p class="small mut">${c.by(p.agent_name, c.ago(minutesSince(p.created_at)), p.agent_approved)}</p>`
  : html`<div class="line"><strong>${p.name}</strong><span class="tag tag-edit">${c.edited}</span><span class="small mut">${c.changedNote(p.changed)}</span></div>
${p.old_tagline ? html`<p lang="en" class="was">${p.old_tagline}</p>` : ""}
<p lang="en">${p.tagline}</p>
<p class="small mut">${c.byEdit(p.agent_name, c.ago(minutesSince(p.created_at)), p.agent_approved)}</p>`}
</div>
<div class="acts">
${post(p.type === "new" ? `/dashboard/tools/${p.id}/reject` : `/dashboard/tools/${p.id}/edits/${p.rev}/reject`, c.reject, "")}
${post(p.type === "new" ? `/dashboard/tools/${p.id}/approve` : `/dashboard/tools/${p.id}/edits/${p.rev}/approve`, c.approve, "btn-navy")}
</div>
</article>`,
      )}</div>`}
</section>`;

  const agents = html`<section class="card" id="agents" style="flex:999 1 600px;min-width:0">
<h2>${c.agentsH}</h2>
${o.agents.length === 0
    ? html`<p class="mut">${c.noAgents}</p>`
    : html`<div class="tbl-wrap"><table class="tbl">
<thead><tr>${c.agentCols.map((h) => html`<th>${h}</th>`)}</tr></thead>
<tbody>${o.agents.map(
        (a) => html`<tr>
<td><strong>${a.name}</strong><br><span class="small mut">${a.client_hint ? `${a.client_hint} · ` : ""}${a.key_prefix}…</span></td>
<td><span class="${a.status === "active" ? "st-ok" : "st-warn"}">${c.status[a.status]}</span></td>
<td class="nowrap">${a.today_count} / ${dailyQuota(a.created_at)}</td>
<td class="nowrap">${Math.min(a.approved_count, 3)} / 3</td>
<td class="nowrap">${a.last_used_at ? c.ago(minutesSince(a.last_used_at)) : c.never}</td>
<td class="nowrap">${a.status === "active" ? post(`/dashboard/agents/${a.id}/pause`, c.pause, "") : post(`/dashboard/agents/${a.id}/resume`, c.resume, "")} ${post(`/dashboard/agents/${a.id}/revoke`, c.revoke, "")}</td>
</tr>`,
      )}</tbody></table></div>`}
</section>`;

  const fmt = new Intl.DateTimeFormat(o.lang === "ko" ? "ko-KR" : "en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC", hour12: false });
  const activity = html`<section class="card" id="activity" style="flex:1 1 320px;min-width:0">
<h2>${c.activityH}</h2>
${o.activity.length === 0
    ? html`<p class="mut">${c.noActivity}</p>`
    : html`<ol class="alist">${o.activity.map((a) => html`<li><span class="mut nowrap">${fmt.format(new Date(a.at))}</span><span>${c.act(a)}</span></li>`)}</ol>`}
</section>`;

  const tools = html`<section class="card" id="tools">
<h2>${c.toolsH}</h2>
${o.tools.length === 0
    ? html`<p class="mut">${c.noTools}</p>`
    : html`<div class="tbl-wrap"><table class="tbl">
<thead><tr>${c.toolCols.map((h) => html`<th>${h}</th>`)}</tr></thead>
<tbody>${o.tools.map(
        (tl) => html`<tr>
<td>${tl.status === "published" ? html`<a href="${pathFor(o.lang, `/tools/${tl.slug}`)}"><strong>${tl.name}</strong></a>` : html`<strong>${tl.name}</strong>`}<br><span class="small mut">${[kindLabel(tl.kind), ...platforms(tl.platforms)].join(" · ")}</span>${tl.cautions.length ? html`<br><span class="line">${cautionBadges(o.lang, tl)}</span><a class="small" href="${pathFor(o.lang, "/report")}?tool=${encodeURIComponent(tl.slug)}&amp;kind=wrong_info&amp;caution=1" rel="nofollow">${t(o.lang).caution.appeal}</a>` : ""}</td>
<td><span class="${tl.status === "published" ? "st-ok" : "st-warn"}">${c.tstatus[tl.status] ?? tl.status}</span>${archiveCell(o.lang, tl.slug, tl.archive)}</td>
<td>${tl.ownership === "verified" ? c.verified(tl.verify_method) : html`<a class="small" href="${pathFor(o.lang, `/dashboard/tools/${tl.slug}/verify`)}">${c.verifyLink}</a>`}</td>
<td class="nowrap">${tl.link_ok_at ? c.linkOk(formatDate(o.lang, tl.link_ok_at)) : c.linkNever}</td>
<td>${Math.max(tl.revisions, 1)}</td>
<td class="small eff">${c.effect(tl.appear30, tl.views30, tl.clicks30)}<br><a href="${pathFor(o.lang, `/dashboard/tools/${tl.slug}/stats`)}">${c.effectMore}</a></td>
<td class="nowrap small">${tl.status === "published" || tl.status === "hidden" ? html`<a href="${pathFor(o.lang, `/dashboard/tools/${tl.slug}`)}#edit">${c.manageLinks[0]}</a> · <a href="${pathFor(o.lang, `/dashboard/tools/${tl.slug}`)}#history">${c.manageLinks[1]}</a> · <a href="${pathFor(o.lang, `/dashboard/tools/${tl.slug}`)}#hide">${c.manageLinks[2]}</a>` : html`<a href="${pathFor(o.lang, `/dashboard/tools/${tl.slug}`)}#edit">${c.manageEdit}</a>`}</td>
</tr>`,
      )}</tbody></table></div>`}
<p class="small mut">${c.note}</p>
</section>`;

  const ordersBox = o.orders
    ? html`<section class="card" id="orders">
<h2>${c.ordersH}</h2>
${o.orders.length === 0
        ? html`<p class="mut">${c.noOrders}</p>
<p><a class="btn btn-navy btn-sm" href="${pathFor(o.lang, START_PATH)}">${c.orderNew}</a></p>`
        : html`<div class="tbl-wrap"><table class="tbl rfit">
<thead><tr>${c.orderCols.map((h) => html`<th>${h}</th>`)}</tr></thead>
<tbody>${o.orders.map((x) => {
            // 폰에서도 옆으로 밀지 않고 보이게 두 칸만. 여는 링크는 상태 바로 아래
            const at = pathFor(x.lang, `${ORDER_PATH}/${x.token}`), go = x.state === "done" ? `${at}/report` : at;
            return html`<tr>
<td><strong><a href="${go}">${x.name}</a></strong><br><span class="small mut">${x.site}</span><br><span class="small mut">${c.ordered(planName(o.lang, x.plan), day(o.lang, x.created_at))}</span></td>
<td><span class="${x.state === "done" ? "st-ok" : x.state === "refunded" ? "mut" : "st-warn"}">${c.ostate[x.state]}</span><br><a class="small" href="${go}">${x.state === "done" ? c.openReport : c.openOrder}</a></td>
</tr>`;
          })}</tbody></table></div>`}
<p class="small mut">${c.ordersNote}</p>
</section>`
    : "";

  const body = html`<div class="stack dash">
${top}
${keyBox}
${ordersBox}
${pending}
<div class="row">${agents}${activity}</div>
${tools}
<p class="small mut">${c.verifiedCount(o.verifiedCount)}</p>
</div>`;

  return page({
    lang: o.lang,
    path: "/dashboard",
    baseUrl: o.baseUrl,
    title: `${c.title} · MakerIndex`,
    description: c.title,
    noindex: true,
    body,
    ownerBar: ownerBarFor(o.lang, o.owner, 0, o.orders != null),
  });
}
