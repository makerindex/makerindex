// 도구 효과 화면(/dashboard/tools/{slug}/stats) — 확정 시안 design/mockup-v1/Stats.dc.html
// 시안과 다른 곳(셀 수 없거나 아직 없는 것은 보여 주지 않는다):
// - 「매주 월요일 메일」 줄은 뺐다(메일 보내기가 아직 없음).
// - 검색 문구 표의 「자세히 본 횟수」 칸은 뺐다(어느 검색 뒤에 자세히 봤는지는 이어서 세지 않음).
// - 「카드 고치기」는 주인 화면에 카드 고치는 곳이 없어서, 내 AI에게 고쳐 달라고 하라는 말과 올리는 법 안내로 바꿨다.
import { html, raw } from "hono/html";
import type { Owner } from "../db/owners";
import type { Counts, ToolStats } from "../db/stats";
import { QUERY_MIN } from "../db/stats";
import { type Lang, formatDate, pathFor } from "../i18n";
import { ownerBarFor } from "./dashboard";
import { page } from "./layout";

const PERIOD_LABEL = {
  en: { "7d": "Last 7 days", "30d": "Last 30 days", "90d": "Last 90 days", all: "All time" },
  ko: { "7d": "지난 7일", "30d": "지난 30일", "90d": "지난 90일", all: "전체" },
} as const;

const C = {
  en: {
    title: (n: string) => `Results for ${n}`,
    crumbTools: "My tools",
    crumbStats: "Results",
    periodGroup: "Period",
    noteStrong: "Zeros are common in the first months.",
    note: "These are only numbers MakerIndex counted itself. Nothing is inflated, and we never claim to count what we cannot.",
    zeroH: "Everything is still 0",
    zeroP: "Your tool is public, so it shows up in MakerIndex search and to AIs connected to MakerIndex. The numbers start when AIs search MakerIndex.",
    zeroL1: "The public page is in the site map search engines read. It usually shows up within days to weeks.",
    zeroL2: (a: (t: string) => string) => html`The more specific “Who it is for” and “What it does” are, the more often AI searches match it. Ask your AI to improve the card (${raw(a("how publishing works"))}).`,
    zeroL1Unverified: (a: (t: string) => string) => html`Once you verify that you own it, the public page always goes into the site map search engines read (${raw(a("verify"))}).`,
    zeroL3: (a: (t: string) => string) => html`You can also check for free whether AI can read your own site (${raw(a("free check"))}).`,
    pendingH: "Not public yet",
    pendingP: "It goes live when you approve it, and the numbers start then.",
    pendingLink: "Waiting for approval",
    hiddenH: "This tool is hidden",
    hiddenP: "Hidden tools do not show in search, so the numbers do not grow.",
    cards: [
      ["Shown in AI tool search", "Times it was in results when an AI searched with the tool-search MCP"],
      ["Viewed in detail", "Times an AI fetched this tool's full details"],
      ["AI read the page", "Visits to the public page by AI bots or from links in AI answers"],
      ["Went to your site", "Clicks on your site link from MakerIndex"],
    ] as const,
    times: (n: number) => html`${n.toLocaleString("en-US")}<span> ${n === 1 ? "time" : "times"}</span>`,
    prev: (days: number, n: number) => `Previous ${days} days: ${n.toLocaleString("en-US")}`,
    since: (d: string) => `Counted since ${d}`,
    chartDaily: "Times shown in search, per day",
    chartWeekly: "Times shown in search, per week",
    tipDefault: "Hover over a bar to see that day's number",
    tipDay: (d: string, n: number) => `${d} · shown in search ${n} ${n === 1 ? "time" : "times"}`,
    tipWeek: (d: string, n: number) => `Week of ${d} · shown in search ${n} ${n === 1 ? "time" : "times"}`,
    tableCaption: "Times shown in search",
    colDay: "Date",
    colWeek: "Week starting",
    colCount: "Times",
    queriesH: "Which searches showed it",
    queriesBadge: "Free for now · may become paid later",
    queriesP: `Search words AIs sent to MakerIndex. Who searched is never stored, and only words seen ${QUERY_MIN} or more times are shown on their own.`,
    queriesNone: `No search words have been seen ${QUERY_MIN} or more times yet.`,
    colQuery: "Search words",
    colShown: "Times shown",
    other: (n: number, below: boolean) => `${n.toLocaleString("en-US")} other ${n === 1 ? "phrase" : "phrases"}${below ? ` (each under ${QUERY_MIN} times)` : ""}`,
    cantH: "What we cannot count",
    cant1: html`Whether an AI actually <strong>recommended</strong> this tool to its user`,
    cant2: "Whether people signed up or paid after reaching your site",
    cantP: "So we never say “AI recommended it N times” or “ranked #N by AI”. AIs pick a different list for the same question each time.",
    askH: "You can ask your AI too",
    askP: "Your AI can read the same numbers. Ask it: “How is my tool doing on MakerIndex?”",
    askNote: "Only you and your agents can see it, with your agent key. It is separate from the public tool-search MCP.",
  },
  ko: {
    title: (n: string) => `${n} 통계`,
    crumbTools: "내 서비스",
    crumbStats: "효과",
    periodGroup: "기간",
    noteStrong: "처음 몇 달은 0이 흔해요.",
    note: "여기 숫자는 MakerIndex가 직접 센 것만 보여 줘요. 부풀리지 않고, 셀 수 없는 것은 세었다고 말하지 않아요.",
    zeroH: "아직은 모두 0이에요",
    zeroP: "서비스가 공개돼서 MakerIndex 검색과 MakerIndex를 연결한 AI에서 검색돼요. 숫자는 AI가 MakerIndex를 검색할 때부터 쌓여요.",
    zeroL1: "공개 페이지는 검색엔진이 읽는 사이트 목록에 올려 뒀어요. 보통 며칠에서 몇 주 뒤에 검색돼요.",
    zeroL2: (a: (t: string) => string) => html`카드의 「누구에게」·「하는 일」이 구체적일수록 AI 검색에 잘 걸려요. 내 AI에게 카드를 고쳐 달라고 해 보세요(${raw(a("올리는 법"))}).`,
    zeroL1Unverified: (a: (t: string) => string) => html`소유자를 확인하면 공개 페이지가 검색엔진이 읽는 사이트 목록에 늘 들어가요(${raw(a("소유자 확인하기"))}).`,
    zeroL3: (a: (t: string) => string) => html`AI가 내 사이트를 읽을 수 있는지도 무료로 점검해 보세요(${raw(a("무료 점검"))}).`,
    pendingH: "아직 공개 전이에요",
    pendingP: "승인하면 공개되고, 그때부터 숫자가 쌓여요.",
    pendingLink: "승인 대기 보기",
    hiddenH: "숨긴 서비스예요",
    hiddenP: "숨긴 서비스는 검색에 나오지 않아서 숫자가 늘지 않아요.",
    cards: [
      ["AI 검색에 나온 횟수", "연결된 AI가 MakerIndex에서 검색했을 때 결과에 들어간 횟수"],
      ["자세히 본 횟수", "AI가 이 서비스의 상세 정보를 가져간 횟수"],
      ["AI가 페이지를 읽은 횟수", "AI 봇이나 AI 답변의 링크로 공개 페이지에 온 횟수"],
      ["사이트로 넘어간 횟수", "MakerIndex에서 내 사이트 링크를 누른 횟수"],
    ] as const,
    times: (n: number) => html`${n.toLocaleString("ko-KR")}<span> 번</span>`,
    prev: (days: number, n: number) => `이전 ${days}일 ${n.toLocaleString("ko-KR")}번`,
    since: (d: string) => `${d}부터 집계한 숫자`,
    chartDaily: "날짜별 검색에 나온 횟수",
    chartWeekly: "주별 검색에 나온 횟수",
    tipDefault: "막대에 마우스를 올리면 그날 숫자가 보여요",
    tipDay: (d: string, n: number) => `${d} · 검색에 ${n}번 나옴`,
    tipWeek: (d: string, n: number) => `${d}부터 한 주 · 검색에 ${n}번 나옴`,
    tableCaption: "검색에 나온 횟수",
    colDay: "날짜",
    colWeek: "주 시작일",
    colCount: "횟수",
    queriesH: "어떤 검색에 나왔나요",
    queriesBadge: "지금은 무료 · 나중에 유료가 될 수 있어요",
    queriesP: `AI가 MakerIndex에 보낸 검색 문구예요. 누가 물었는지는 남기지 않고, ${QUERY_MIN}번 이상 나온 문구만 따로 보여 줘요.`,
    queriesNone: `아직 ${QUERY_MIN}번 이상 나온 문구는 없어요.`,
    colQuery: "검색 문구",
    colShown: "나온 횟수",
    other: (n: number, below: boolean) => `그 밖의 문구 ${n.toLocaleString("ko-KR")}개${below ? ` (각 ${QUERY_MIN}번 미만)` : ""}`,
    cantH: "셀 수 없는 것",
    cant1: html`AI가 사용자에게 실제로 이 서비스를 <strong>추천했는지</strong>`,
    cant2: "내 사이트에 간 뒤 가입·결제했는지",
    cantP: "그래서 「AI가 N번 추천했어요」, 「AI 순위 N위」 같은 말은 쓰지 않아요. 같은 질문에도 AI가 고르는 목록은 매번 달라요.",
    askH: "내 AI에게 물어봐도 돼요",
    askP: "같은 숫자를 내 AI도 읽을 수 있어요. 「MakerIndex 홍보 잘 되고 있어?」라고 물어보세요.",
    askNote: "소유자와 소유자의 에이전트만 에이전트 키로 볼 수 있어요. 공개 검색용 MCP와는 따로예요.",
  },
};

const KEYS: (keyof Counts)[] = ["search_appearances", "detail_views", "ai_page_reads", "clicks_to_site"];
const CHART_H = 180;

export interface StatsPageData {
  lang: Lang;
  baseUrl: string;
  owner: Owner & { provider: string };
  tool: { slug: string; name: string; status: "pending" | "published" | "hidden"; ownership?: string; url?: string };
  stats: ToolStats;
}

export function statsPage(o: StatsPageData) {
  const c = C[o.lang];
  const s = o.stats;
  const dash = pathFor(o.lang, "/dashboard");
  const statsPath = `/dashboard/tools/${o.tool.slug}/stats`;
  const shortDay = new Intl.DateTimeFormat(o.lang === "ko" ? "ko-KR" : "en-US", { month: o.lang === "ko" ? "long" : "short", day: "numeric", timeZone: "UTC" });
  const dayLabel = (d: string) => shortDay.format(new Date(`${d}T00:00:00Z`));

  const periods = html`<nav class="periods" aria-label="${c.periodGroup}">${(["7d", "30d", "90d", "all"] as const).map(
    (p) => html`<a href="${pathFor(o.lang, statsPath)}${p === "30d" ? "" : `?period=${p}`}"${p === s.period ? raw(' aria-current="page"') : ""}>${PERIOD_LABEL[o.lang][p]}</a>`,
  )}</nav>`;

  const days = s.period === "all" ? 0 : Number.parseInt(s.period, 10);
  const allZero = KEYS.every((k) => s.totals[k] === 0);

  // 그래프: 90일이 넘으면(「전체」) 한 주씩 묶는다
  const weekly = s.daily.length > 92;
  const buckets = weekly
    ? Array.from({ length: Math.ceil(s.daily.length / 7) }, (_, i) => {
        const part = s.daily.slice(i * 7, i * 7 + 7);
        return { day: part[0]!.day, v: part.reduce((n, d) => n + d.search_appearances, 0) };
      })
    : s.daily.map((d) => ({ day: d.day, v: d.search_appearances }));
  const yMax = Math.max(1, ...buckets.map((b) => b.v));
  const tip = (b: { day: string; v: number }) => (weekly ? c.tipWeek : c.tipDay)(dayLabel(b.day), b.v);
  const mid = buckets[Math.floor((buckets.length - 1) / 2)]!;

  const statusBox =
    o.tool.status === "pending"
      ? html`<section class="card"><h2>${c.pendingH}</h2><p class="mut">${c.pendingP} <a href="${dash}#pending">${c.pendingLink}</a></p></section>`
      : o.tool.status === "hidden"
        ? html`<section class="card"><h2>${c.hiddenH}</h2><p class="mut">${c.hiddenP}</p></section>`
        : allZero
          ? html`<section class="card zero-box"><h2>${c.zeroH}</h2><p>${c.zeroP}</p>
<ul><li>${o.tool.ownership === "unverified" ? c.zeroL1Unverified((t) => `<a href="${pathFor(o.lang, `/dashboard/tools/${o.tool.slug}/verify`)}">${t}</a>`) : c.zeroL1}</li><li>${c.zeroL2((t) => `<a href="${pathFor(o.lang, "/makers")}">${t}</a>`)}</li><li>${c.zeroL3((t) => `<a href="${pathFor(o.lang, "/makers/check")}${o.tool.url ? `?url=${encodeURIComponent(o.tool.url)}` : ""}">${t}</a>`)}</li></ul></section>`
          : "";

  const cards = html`<section class="nums" aria-label="${PERIOD_LABEL[o.lang][s.period]}">${KEYS.map((k, i) => {
    const [h, desc] = c.cards[i]!;
    const prev = s.previous ? c.prev(days, s.previous[k]) : c.since(formatDate(o.lang, s.from));
    return html`<article class="num-card${k === "clicks_to_site" ? " key" : ""}"><h2>${h}</h2><p class="big">${c.times(s.totals[k])}</p><p class="small mut">${prev}</p><p class="tiny mut desc">${desc}</p></article>`;
  })}</section>`;

  const chart = html`<section class="card chart-card">
<div class="chart-head"><h2>${weekly ? c.chartWeekly : c.chartDaily}</h2><p id="chart-tip" class="mut" aria-hidden="true" data-default="${c.tipDefault}">${c.tipDefault}</p></div>
<div class="chart" aria-hidden="true">
<div class="y"><span>${yMax}</span><span>0</span></div>
<div class="bars">${buckets.map(
    (b) => html`<div data-tip="${tip(b)}" title="${tip(b)}"><i style="height:${Math.round((b.v / yMax) * CHART_H)}px"></i></div>`,
  )}</div>
<div></div>
<div class="x"><span>${dayLabel(buckets[0]!.day)}</span><span>${dayLabel(mid.day)}</span><span>${dayLabel(buckets[buckets.length - 1]!.day)}</span></div>
</div>
<table class="sr"><caption>${c.tableCaption}</caption><thead><tr><th scope="col">${weekly ? c.colWeek : c.colDay}</th><th scope="col">${c.colCount}</th></tr></thead>
<tbody>${buckets.map((b) => html`<tr><th scope="row">${dayLabel(b.day)}</th><td>${b.v}</td></tr>`)}</tbody></table>
</section>`;

  const q = s.queries;
  const queries =
    q.shown.length + q.other.queries === 0
      ? ""
      : html`<section class="card">
<div class="line"><h2 class="inline-h">${c.queriesH}</h2><span class="tag tag-edit">${c.queriesBadge}</span></div>
<p class="mut">${c.queriesP}</p>
${q.shown.length === 0 ? html`<p>${c.queriesNone}</p>` : ""}
<div class="tbl-wrap"><table class="tbl qtbl">
<thead><tr><th scope="col">${c.colQuery}</th><th scope="col" class="qn">${c.colShown}</th></tr></thead>
<tbody>${q.shown.map((r) => html`<tr><th scope="row">${r.query}</th><td class="qn">${r.appearances}</td></tr>`)}
${q.other.queries > 0 ? html`<tr><th scope="row" class="mut">${c.other(q.other.queries, q.other.allBelowMin)}</th><td class="qn">${q.other.appearances}</td></tr>` : ""}</tbody>
</table></div>
</section>`;

  const bottom = html`<div class="row">
<section class="card" style="flex:1 1 420px;min-width:0"><h2>${c.cantH}</h2><ul class="cant"><li>${c.cant1}</li><li>${c.cant2}</li></ul><p class="ink2">${c.cantP}</p></section>
<section class="card-dark" style="flex:1 1 420px;min-width:0"><h2>${c.askH}</h2><p>${c.askP}</p><p class="addr"><code>GET /api/v1/tools/${o.tool.slug}/stats</code></p><p class="small">${c.askNote}</p></section>
</div>`;

  const body = html`<div class="stack dash stats">
<div>
<p class="crumb-dash"><a href="${dash}#tools">${c.crumbTools}</a> / ${o.tool.status === "published" ? html`<a href="${pathFor(o.lang, `/tools/${o.tool.slug}`)}">${o.tool.name}</a>` : o.tool.name} / ${c.crumbStats}</p>
<div class="stats-head"><h1>${c.title(o.tool.name)}</h1>${periods}</div>
</div>
<div class="note info"><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9" fill="none" stroke="#0a3d9e" stroke-width="2"/><path d="M11 10v6M11 6.5v.5" stroke="#0a3d9e" stroke-width="2.2" stroke-linecap="round"/></svg><p><strong>${c.noteStrong}</strong> ${c.note}</p></div>
${statusBox}
${cards}
${chart}
${queries}
${bottom}
</div>`;

  return page({
    lang: o.lang,
    path: statsPath,
    baseUrl: o.baseUrl,
    title: `${c.title(o.tool.name)} · MakerIndex`,
    description: c.title(o.tool.name),
    noindex: true,
    body,
    ownerBar: ownerBarFor(o.lang, o.owner, 1),
  });
}
