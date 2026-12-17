// 「AI가 내 도구를 찾을 수 있을까?」 페이지 점검 /makers/check (12/12 대표 확정, 시안 design/mockup-v1/FindCheck.dc.html)
// 공개 페이지·robots.txt·사이트맵을 한 번씩 열어 9가지 사실만 본다. 점수는 매기지 않는다.
// 2판(12/12 4자 토론 → 대표 1-A, 시안 FindCheck2): 됨·안 됨·확인 못 함 세 가지, 검색 차단 표시·대표 주소·사이트맵 안 이 주소,
// 남의 플랫폼 주소는 사이트 주인용 항목을 「확인 못 함」으로, 참고(Cloudflare·AI 명함 파일·공식 MCP 레지스트리)는 개수에 넣지 않는다.
// 3판(12/16 대표 확정, 개편안 5-7): 보안 6가지를 함께 본다(security-check.ts). 화면에서는 페이지 8가지만 세고, MakerIndex 등록 여부(listed)는 참고로 보인다.
// 주소와 결과는 저장하지 않는다. 남는 것은 횟수 제한용 줄(하루마다 바뀌는 IP 해시)뿐이고 7일 뒤 지워진다.
import { normalizeUrl } from "../lib/url";
import { utcDay } from "../lib/time";
import { takeQuota } from "./publish";
import { senderKeyFor } from "./reports";
import { type ScrapeInput, type ScrapeItem, baseDomain, checkScrape } from "./scrape-check";
import { CERT_STATUS, type SecurityItem, UNREACHED_STATUS, checkMail, dnsOver, isHosted, isSecurityTxt, judgeSecurity, probeHttp } from "./security-check";
import { siteAddress } from "./submit";
import { siteHost } from "./verify";

const UA = "MakerIndex page check (+https://makerindex.dev/makers/check)";
const PAGE_BYTES = 500_000;
const SITEMAP_BYTES = 1_000_000;
const ROBOTS_BYTES = 200_000;
const TIMEOUT_MS = 8_000;
const CARD_BYTES = 20_000;
/** 사이트 주인이 아니라 플랫폼이 정하는 페이지(설명 표시·도구 정보·사이트맵·대표 주소를 만든 사람이 못 고침) */
export const PLATFORM_HOSTS = new Set(["github.com", "gitlab.com", "codeberg.org", "bitbucket.org", "npmjs.com", "pypi.org", "huggingface.co", "chromewebstore.google.com", "chrome.google.com", "addons.mozilla.org", "marketplace.visualstudio.com", "apps.apple.com", "play.google.com", "producthunt.com"]);
/** AI용 명함 파일(아직 정해지는 중인 규격이라 참고로만): A2A, MCP 서버 카드 후보 두 곳 */
export const CARD_PATHS = ["/.well-known/agent-card.json", "/.well-known/mcp/server-card.json", "/.well-known/mcp.json"] as const;
/** 「자바스크립트 없이 글이 보인다」로 칠 보이는 글자 수 */
export const TEXT_MIN = 150;
export const DESC_MIN = 50;
export const DESC_MAX = 160;
export const PER_MINUTE = 10;
export const PER_DAY = 50;

/** 막으면 AI 답·검색에 안 나오는 로봇(robots.txt 이름) */
export const SEARCH_BOTS = ["Claude-SearchBot", "Claude-User", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Googlebot", "Bingbot"] as const;
/** 학습용 로봇: 막아도 웹을 검색해서 하는 답에는 영향이 없지만, 앞으로 나올 AI가 이 사이트의 글을 학습하지 못한다고 알린다(12/17 득실 조사 ⑦) */
export const TRAINING_BOTS = ["ClaudeBot", "GPTBot"] as const;
/** Google의 AI 설정 이름(로봇은 따로 없음). 막으면 Google 검색과 AI 개요에는 그대로 나오지만, Gemini 앱이 답할 때 참고하지 못하고 학습에도 쓰지 않는다(12/17 득실 조사 7장) */
export const GEMINI_TOKEN = "Google-Extended";
/** 여러 AI 회사가 함께 쓰는 「AI 학습에 쓰지 마세요」 표시. robots.txt에 로봇 이름처럼 적지만 로봇이 아니라서, 이 이름을 적은 그룹만 본다(* 규칙은 해당 없음) */
export const TRAINING_SIGNAL = "__usage_ai-training";

export type CheckKey = "opens" | "robots" | "noindex" | "canonical" | "text" | "meta" | "jsonld" | "sitemap" | "listed";
export const CHECK_KEYS: CheckKey[] = ["opens", "robots", "noindex", "canonical", "text", "meta", "jsonld", "sitemap", "listed"];
/** 여기서는 본 것만 적는다(연구 자료와 30일 보관한 결과가 같은 값을 쓴다). 고칠 것인지 참고인지는 화면 글(v2/free-say.ts)에서 정한다 */
export type CheckState = "ok" | "no" | "na";

export type CheckFacts = {
  /** login: 로그인 화면으로 넘어갔으면 그 경로 */
  opens: { status?: number; ms?: number; type?: string; login?: string; reason?: "timeout" | "network" | "redirect" | "not_html" | "refused" | "error" | "challenge" | "cert" };
  /** gemini: Googlebot은 들어오는데 Google-Extended만 막음. signal: 공통 학습 거부 표시(TRAINING_SIGNAL). claudeOwn: 그 표시는 있지만 ClaudeBot을 따로 허용해 둠(Claude는 이름을 적은 규칙을 먼저 따른다) */
  robots: { missing?: boolean; error?: boolean; blocked?: string[]; training?: string[]; gemini?: boolean; signal?: boolean; claudeOwn?: boolean };
  /** 찾은 표시(noindex·nosnippet)와 어디서(meta·header). headCut: <head>가 다 읽히지 않음, searchBlocked: robots.txt가 검색 로봇을 막아 표시를 못 읽음 */
  /** noarchive: Bing이 볼 수 있는 noarchive가 어디에 있나(Bing은 2027-03-01 전까지 이것을 「AI 답에 쓰지 말라」로 받아들임) */
  /** renewed: noarchive와 함께 Bing의 새 설정이 있음. page: 이 페이지에 ai-grounding이 있음, site: 다른 새 설정(학습 표시)만 있음(Bing은 2027-02-01부터 그 사이트의 noarchive를 보지 않는다) */
  /** grounding: Bingbot용 ai-grounding:disallow가 어디에 있나(Bing은 2027-02-01부터 따름. disallowextended는 Copilot에는 쓰이므로 적지 않는다) */
  noindex: { found?: string[]; where?: ("meta" | "header")[]; headCut?: boolean; searchBlocked?: boolean; noarchive?: ("meta" | "header")[]; renewed?: "page" | "site"; grounding?: ("meta" | "header")[] };
  canonical: { href?: string; none?: boolean; platform?: boolean; headCut?: boolean; kind?: CanonicalKind };
  text: { chars?: number; sample?: string };
  meta: { title?: string; descLen?: number; platform?: boolean; headCut?: boolean };
  /** other: 소프트웨어가 아닌 종류(Product, Service, Course 등)로 적어 둔 표시 */
  jsonld: { type?: string; missing?: string[]; platform?: boolean; other?: string; cut?: boolean };
  /** found: 이 주소가 사이트맵 안에 있나. index·gz·cut이면 확인 못 함 */
  sitemap: { url?: string; count?: number; index?: boolean; gz?: boolean; cut?: boolean; error?: boolean; found?: boolean; platform?: boolean };
  listed: { slug?: string; name?: string; verified?: boolean };
};
export type CheckItem<K extends CheckKey = CheckKey> = { key: K; state: CheckState; facts: CheckFacts[K] };
/** 참고(개수에 안 셈) */
export type CheckRefs = { cloudflare: boolean; cards: string[]; registry: { name: string; url: string }[] | null };
/** security: 보안 6가지(켜지 않으면 []). contact: 보안 연락처 파일이 있나(보지 않았으면 null). scrape: 수집 로봇 5가지(security를 볼 때만, 예전 결과에는 없음) */
export type FindCheckResult = { url: string; /** 넘겨주기를 따라간 뒤의 주소(입력한 주소와 다를 때만) */ final?: string; items: CheckItem[]; passed: number; unknown: number; platform: boolean; name: string | null; refs: CheckRefs; security: SecurityItem[]; contact: boolean | null; scrape?: ScrapeItem[] };
/** 페이지에서 읽은 글. 질문 초안을 쓸 때만 쓰고 화면이나 저장소로 보내지 않는다 */
export type PageRead = { title: string; siteName: string; desc: string; text: string };

type Get = (url: string, init?: RequestInit) => Promise<Response>;
type Got = { ok: true; status: number; url: string; type: string; body: string; ms: number; cut: boolean; headers: Headers } | { ok: false; reason: "timeout" | "network" | "redirect" };

/** 앞부분만 읽는다 */
export async function readCapped(res: Response, max: number): Promise<{ text: string; cut: boolean }> {
  if (!res.body) return { text: "", cut: false };
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < max) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
  }
  if (size >= max) await reader.cancel().catch(() => {});
  const all = new Uint8Array(Math.min(size, max));
  let at = 0;
  for (const c of chunks) {
    const part = c.subarray(0, all.length - at);
    all.set(part, at);
    at += part.length;
    if (at >= all.length) break;
  }
  return { text: new TextDecoder().decode(all), cut: size >= max };
}

/** 유료 조사: 신청한 사이트의 첫 페이지 하나만 읽는다(서비스 정리와 Google·Bing 확인 태그). 열리지 않거나 HTML이 아니면 null */
export async function readHome(url: string, fetcher: Get = (u, init) => fetch(u, init), timeout = TIMEOUT_MS): Promise<{ read: PageRead; google: boolean; bing: boolean } | null> {
  const page = await getPage(fetcher, url, "text/html,application/xhtml+xml", PAGE_BYTES, timeout);
  if (!page.ok || page.status < 200 || page.status >= 300 || (page.type && !/html/i.test(page.type)) || (page.headers.get("cf-mitigated") ?? "").toLowerCase() === "challenge") return null;
  const doc = page.body, vis = visibleText(doc);
  const read = { title: squash(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(doc)?.[1] ?? "").slice(0, 200), siteName: squash(metaContent(doc, "og:site_name") ?? "").slice(0, 100), desc: squash(metaContent(doc, "description") ?? "").slice(0, 600), text: vis.slice(0, 3000) };
  return { read, google: metaContent(doc, "google-site-verification") !== null, bing: metaContent(doc, "msvalidate.01") !== null };
}

/** 넘겨주기(redirect)를 직접 따라가며 매번 공개 https 주소인지 본다 */
async function getPage(fetcher: Get, url: string, accept: string, max: number, timeout = TIMEOUT_MS): Promise<Got> {
  const start = Date.now();
  let cur = url;
  try {
    for (let hop = 0; hop < 6; hop++) {
      const res = await fetcher(cur, { headers: { "User-Agent": UA, Accept: accept }, redirect: "manual", signal: AbortSignal.timeout(timeout) });
      const loc = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && loc) {
        await res.body?.cancel();
        const next = new URL(loc, cur);
        next.hash = "";
        if (!siteHost(next.href)) return { ok: false, reason: "redirect" };
        cur = next.href;
        continue;
      }
      const type = res.headers.get("content-type") ?? "";
      const got = res.ok ? await readCapped(res, max) : (await res.body?.cancel(), { text: "", cut: false });
      return { ok: true, status: res.status, url: cur, type, body: got.text, cut: got.cut, ms: Date.now() - start, headers: res.headers };
    }
    return { ok: false, reason: "redirect" };
  } catch (e) {
    return { ok: false, reason: e instanceof Error && /timeout|abort/i.test(`${e.name} ${e.message}`) ? "timeout" : "network" };
  }
}

// ── robots.txt (RFC 9309: 맞는 그룹의 규칙 중 가장 긴 것, 같으면 허용) ──
type Rule = { allow: boolean; path: string };
type Robots = { groups: { agents: string[]; rules: Rule[] }[]; sitemaps: string[] };

export function parseRobots(txt: string): Robots {
  const groups: Robots["groups"] = [];
  const sitemaps: string[] = [];
  let cur: Robots["groups"][number] | null = null;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1]!.toLowerCase();
    const val = m[2]!.trim();
    if (key === "user-agent") {
      if (!cur || cur.rules.length) groups.push((cur = { agents: [], rules: [] }));
      cur.agents.push(val.toLowerCase());
    } else if ((key === "allow" || key === "disallow") && cur) {
      cur.rules.push({ allow: key === "allow", path: val });
    } else if (key === "sitemap" && val) {
      sitemaps.push(val);
    }
  }
  return { groups, sitemaps };
}

/** robots.txt 규칙 맞추기(* 는 아무 글자, 끝의 $ 는 주소의 끝). 정규식은 * 가 많은 규칙에서 되짚기가 폭주해 서버가 멈출 수 있어,
 * 앞에서부터 한 번 훑는 방식으로 맞춘다(시간이 규칙 길이 × 주소 길이를 넘지 않음) */
export const ruleMatches = (pattern: string, path: string): boolean => {
  const end = pattern.endsWith("$");
  const pat = end ? pattern.slice(0, -1) : `${pattern}*`; // $가 없으면 앞부분만 맞으면 된다
  let p = 0;
  let s = 0;
  let star = -1;
  let mark = 0;
  while (s < path.length) {
    if (p < pat.length && pat[p] === "*") {
      star = p++;
      mark = s;
    } else if (p < pat.length && pat[p] === path[s]) {
      p++;
      s++;
    } else if (star !== -1) {
      p = star + 1;
      s = ++mark;
    } else return false;
  }
  while (p < pat.length && pat[p] === "*") p++;
  return p === pat.length;
};

/** 이 이름을 따로 적은 그룹이 있나 */
const robotsNames = (robots: Robots, agent: string) => robots.groups.some((g) => g.agents.includes(agent.toLowerCase()));

export function robotsAllows(robots: Robots, agent: string, path: string): boolean {
  const a = agent.toLowerCase();
  let groups = robots.groups.filter((g) => g.agents.includes(a));
  if (!groups.length) groups = robots.groups.filter((g) => g.agents.includes("*"));
  let best: Rule | null = null;
  for (const r of groups.flatMap((g) => g.rules)) {
    if (!r.path || !ruleMatches(r.path, path)) continue;
    if (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow)) best = r;
  }
  return !best || best.allow;
}

// ── HTML에서 읽는 것 ──
const decode = (v: string) =>
  v
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(Math.min(parseInt(n, 16), 0x10ffff)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
const squash = (v: string) => decode(v).replace(/\s+/g, " ").trim();

/** 태그의 content 값. 압축한 HTML은 따옴표를 빼기도 한다(<meta name=robots content=noindex>) */
function contentOf(tag: string): string | undefined {
  const m = /\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(tag);
  return m?.[1] ?? m?.[2] ?? m?.[3];
}

function metaContent(doc: string, key: string): string | null {
  for (const tag of doc.match(/<meta\b[^>]*>/gi) ?? []) {
    const name = /\b(?:name|property)\s*=\s*["']?([^"'\s>]+)/i.exec(tag)?.[1]?.toLowerCase();
    if (name !== key) continue;
    return contentOf(tag) ?? "";
  }
  return null;
}

/** 자바스크립트를 돌리지 않고 보이는 글(<head>·스크립트·noscript 빼고) */
export function visibleText(doc: string): string {
  return squash(
    doc
      .replace(/<head\b[\s\S]*?<\/head>/i, " ")
      .replace(/<(script|style|noscript|svg|template|iframe)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]+>/g, " "),
  );
}

const APP_TYPES = /^(SoftwareApplication|WebApplication|MobileApplication)$/;
const APP_FIELDS = ["name", "description", "offers", "operatingSystem"] as const;

/** JSON-LD에서 도구 정보(SoftwareApplication 계열) 하나 찾기 */
export function findAppJsonLd(doc: string): { type: string; missing: string[] } | null {
  const blocks = [...doc.matchAll(/<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const b of blocks) {
    let data: unknown;
    try {
      data = JSON.parse(b[1]!.trim());
    } catch {
      continue;
    }
    const stack: unknown[] = [data];
    for (let n = 0; stack.length && n < 500; n++) {
      const v = stack.pop();
      if (Array.isArray(v)) stack.push(...v);
      else if (v && typeof v === "object") {
        const o = v as Record<string, unknown>;
        const types = (Array.isArray(o["@type"]) ? o["@type"] : [o["@type"]]).filter((t): t is string => typeof t === "string");
        const hit = types.find((t) => APP_TYPES.test(t));
        if (hit) return { type: hit, missing: APP_FIELDS.filter((f) => o[f] === undefined || o[f] === "") };
        stack.push(...Object.values(o));
      }
    }
  }
  return null;
}

/** 사이트의 뼈대를 알려 줄 뿐 무엇을 파는지는 말하지 않는 종류 */
const FRAME_TYPES = /^(?:WebSite|.*Page|BreadcrumbList|ItemList|ListItem|Organization|Corporation|Person|.*Article|Blog|BlogPosting|ImageObject|VideoObject|SearchAction|SiteNavigationElement|WP\w+|PostalAddress|ContactPoint|Question|Answer|Review|Rating|AggregateRating|Offer|HowTo)$/;

/** JSON-LD의 맨 위에 적은 종류 가운데 제품이나 서비스를 설명하는 것 하나(Product, Service, Course, LocalBusiness 등) */
export function findOtherJsonLd(doc: string): string | null {
  for (const b of doc.matchAll(/<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: unknown;
    try {
      data = JSON.parse(b[1]!.trim());
    } catch {
      continue;
    }
    const tops: unknown[] = (Array.isArray(data) ? data : [data]).slice(0, 50);
    for (let n = 0; n < tops.length && n < 200; n++) {
      const v = tops[n];
      if (!v || typeof v !== "object") continue;
      const o = v as Record<string, unknown>;
      for (const deeper of [o["@graph"], o.mainEntity]) if (deeper) tops.push(...(Array.isArray(deeper) ? deeper.slice(0, 50) : [deeper]));
      const types = (Array.isArray(o["@type"]) ? o["@type"] : [o["@type"]]).filter((t): t is string => typeof t === "string").map((t) => t.replace(/^https?:\/\/schema\.org\//, ""));
      const hit = types.find((t) => /^[A-Z]\w+$/.test(t) && !FRAME_TYPES.test(t));
      if (hit) return hit.slice(0, 60);
    }
  }
  return null;
}

/** 검색 차단 표시: noindex·none은 「noindex」, nosnippet·max-snippet:0은 「nosnippet」(AI 답·검색에 인용 금지) */
export function robotsDirectives(value: string): string[] {
  const v = value.toLowerCase();
  const out: string[] = [];
  if (/(^|[\s,:])(noindex|none)(?=$|[\s,])/.test(v)) out.push("noindex");
  if (/(^|[\s,:])nosnippet(?=$|[\s,])/.test(v) || /max-snippet\s*:\s*0(?!\d)/.test(v)) out.push("nosnippet");
  return out;
}

const NOARCHIVE = /(^|[\s,:])noarchive(?=$|[\s,])/i;
/** X-Robots-Tag를 설정 하나씩으로 나눈다. bot: 그 설정이 해당하는 로봇(없으면 모든 로봇). 콜론이 들어가는 설정 이름은 로봇 이름이 아니다 */
function headerRules(value: string): { bot: string; rule: string }[] {
  let bot = "";
  return value.split(",").map((part) => {
    const m = /^\s*([a-z0-9_-]+)\s*:\s*(.*)$/i.exec(part);
    const name = m?.[1]?.toLowerCase();
    const own = m && !/^(?:max-snippet|max-image-preview|max-video-preview|unavailable_after|ai-grounding|ai-training)$/.test(name!);
    if (own) bot = name!;
    return { bot, rule: (own ? m[2]! : part).trim() };
  });
}
/** X-Robots-Tag의 noarchive 중 Bing에 해당하는 것(앞에 로봇 이름이 없거나 bingbot·msnbot) */
export const headerNoarchive = (value: string): boolean => headerRules(value).some(({ bot, rule }) => (!bot || bot === "bingbot" || bot === "msnbot") && NOARCHIVE.test(rule));
/** Bing의 새 설정 ai-grounding·ai-training(2026-10 Bing 발표). Bingbot이라고 적은 것만 본다(공식 안내가 그 모양뿐). off: ai-grounding:disallow가 있는 곳 */
function bingPrefs(head: string, header: string): { grounding: boolean; training: boolean; off: ("meta" | "header")[] } {
  const meta = (head.match(/<meta\b[^>]*>/gi) ?? []).filter((tag) => /\bname\s*=\s*["']?([^"'\s>]+)/i.exec(tag)?.[1]?.toLowerCase() === "bingbot").flatMap((tag) => (contentOf(tag) ?? "").split(","));
  const from = { meta, header: headerRules(header).filter((x) => x.bot === "bingbot").map((x) => x.rule) };
  const has = (xs: string[], re: RegExp) => xs.some((x) => re.test(x.trim()));
  const all = [...from.meta, ...from.header];
  return { grounding: has(all, /^ai-grounding\s*:/i), training: has(all, /^ai-training\s*:/i), off: (["meta", "header"] as const).filter((k) => has(from[k], /^ai-grounding\s*:\s*disallow$/i)) };
}
/** <head> 안의 noarchive 중 Bing에 해당하는 것(robots, bingbot, msnbot. googlebot만 적은 것은 Bing이 보지 않는다) */
function metaNoarchive(head: string): boolean {
  return (head.match(/<meta\b[^>]*>/gi) ?? []).some((tag) => {
    const name = /\bname\s*=\s*["']?([^"'\s>]+)/i.exec(tag)?.[1]?.toLowerCase();
    return (name === "robots" || name === "bingbot" || name === "msnbot") && NOARCHIVE.test(contentOf(tag) ?? "");
  });
}

/** <head> 안의 meta robots(모든 로봇, googlebot, bingbot) */
function metaRobots(head: string): string[] {
  const out = new Set<string>();
  for (const tag of head.match(/<meta\b[^>]*>/gi) ?? []) {
    const name = /\bname\s*=\s*["']?([^"'\s>]+)/i.exec(tag)?.[1]?.toLowerCase();
    if (name !== "robots" && name !== "googlebot" && name !== "bingbot") continue;
    for (const d of robotsDirectives(contentOf(tag) ?? "")) out.add(d);
  }
  return [...out];
}

/** 대표 주소: <link rel="canonical"> 또는 응답 머리글 Link: <…>; rel="canonical" */
export function findCanonical(head: string, linkHeader: string | null): string | null {
  for (const tag of head.match(/<link\b[^>]*>/gi) ?? []) {
    const rel = /\brel\s*=\s*["']?([^"'>]+)/i.exec(tag)?.[1]?.toLowerCase() ?? "";
    if (!rel.split(/\s+/).includes("canonical")) continue;
    const href = (/\bhref\s*=\s*"([^"]*)"/i.exec(tag) ?? /\bhref\s*=\s*'([^']*)'/i.exec(tag) ?? /\bhref\s*=\s*([^\s>]+)/i.exec(tag))?.[1];
    if (href?.trim()) return decode(href.trim());
  }
  const m = linkHeader ? /<([^>]+)>\s*;[^,]*\brel\s*=\s*"?canonical"?/i.exec(linkHeader) : null;
  return m?.[1] ?? null;
}

/** 대표 주소가 지금 주소와 어떻게 다른가. variant: 물음표 뒤·index.html·대소문자만 다름(맞는 설정), page: 같은 사이트의 다른 페이지, site: 다른 사이트 */
export type CanonicalKind = "same" | "variant" | "page" | "site";
export function canonicalKind(here: string[], href: string): CanonicalKind {
  const bare = (u: string) => {
    const x = new URL(u);
    let p = x.pathname;
    try {
      p = decodeURIComponent(p);
    } catch {
      /* 잘못 적힌 %는 그대로 비교 */
    }
    return `${x.hostname.toLowerCase().replace(/^www\./, "")}${p.toLowerCase().replace(/\/index\.(?:html?|php)$/, "").replace(/\/+$/, "")}`;
  };
  if (here.some((u) => normalizeUrl(u) === normalizeUrl(href))) return "same";
  if (here.some((u) => bare(u) === bare(href))) return "variant";
  const to = new URL(href).hostname.toLowerCase().replace(/^www\./, "");
  const ours = here.some((u) => {
    const h = new URL(u).hostname.toLowerCase().replace(/^www\./, "");
    // 호스팅 회사가 나눠 주는 주소(a.vercel.app과 b.vercel.app)는 서로 다른 사이트
    return h === to || (!isHosted(h) && !isHosted(to) && baseDomain(h) === baseDomain(to));
  });
  return ours ? "page" : "site";
}

/** 사이트의 첫 화면인가(언어별 첫 화면 /ko, /en-us도) */
export const isHome = (u: string) => /^\/(?:index\.(?:html?|php)|[a-z]{2}(?:-[a-z]{2,4})?\/?)?$/i.test(new URL(u).pathname);
/** 로그인 화면으로 보이는 주소 */
const LOGIN_PATH = /\/(?:log-?in|sign-?in|auth|sso|accounts?\/login)(?:\/|$|\.\w+$)/i;

const isPlatform = (u: string) => PLATFORM_HOSTS.has(new URL(u).hostname.toLowerCase().replace(/^www\./, ""));

// ── 점검 ──
export function checkAddressInput(input: string): string | null {
  return siteAddress(input.slice(0, 2000));
}

/** 횟수 제한: 1분 10번, 하루 50번(같은 곳에서). 넘으면 "minute" | "day" */
export async function takeCheckQuota(db: D1Database, ip: string | undefined): Promise<null | "minute" | "day"> {
  const sender = await senderKeyFor(ip, utcDay());
  if (!(await takeQuota(db, "repo_quota", "key", `check1m:${sender}:${Math.floor(Date.now() / 60_000)}`, PER_MINUTE))) return "minute";
  if (!(await takeQuota(db, "repo_quota", "key", `check:${sender}`, PER_DAY))) return "day";
  return null;
}

/** security: 보안 6가지도 볼지. own: 우리 호스트(Worker가 자기 주소를 밖에서처럼 열 수 없어 http 확인을 건너뜀) */
export async function runFindCheck(db: D1Database, url: string, o: { fetcher?: Get; security?: boolean; own?: string; onRead?: (r: PageRead) => void } = {}): Promise<FindCheckResult> {
  const fetcher: Get = o.fetcher ?? ((u, init) => fetch(u, init));
  const { origin, hostname, host } = new URL(url);
  const secure = !!o.security && !isPlatform(url);
  const [page, robotsRes, http, mail] = await Promise.all([
    getPage(fetcher, url, "text/html,application/xhtml+xml", PAGE_BYTES),
    getPage(fetcher, `${origin}/robots.txt`, "text/plain", ROBOTS_BYTES),
    secure && host !== o.own ? probeHttp(fetcher, url, UA) : ("own" as const),
    secure ? checkMail(dnsOver(fetcher), hostname.toLowerCase()) : ({ key: "mail", state: "na", facts: {} } as SecurityItem<"mail">),
  ]);

  // 1. 열림
  let opens: CheckItem<"opens">;
  let doc: string | null = null;
  if (!page.ok) opens = { key: "opens", state: "no", facts: { reason: page.reason } };
  // Cloudflare 등이 사람 확인 화면을 보냄: 로봇은 글을 못 읽는다
  else if ((page.headers.get("cf-mitigated") ?? "").toLowerCase() === "challenge") opens = { key: "opens", state: "no", facts: { status: page.status, reason: "challenge" } };
  else if (CERT_STATUS.has(page.status)) opens = { key: "opens", state: "no", facts: { status: page.status, reason: "cert" } };
  else if (UNREACHED_STATUS.has(page.status)) opens = { key: "opens", state: "no", facts: { status: page.status, reason: "network" } };
  else if (page.status === 401 || page.status === 403 || page.status === 429) opens = { key: "opens", state: "no", facts: { status: page.status, reason: "refused" } };
  else if (page.status < 200 || page.status >= 300) opens = { key: "opens", state: "no", facts: { status: page.status, reason: "error" } };
  else if (page.type && !/html/i.test(page.type)) opens = { key: "opens", state: "no", facts: { status: page.status, type: page.type.split(";")[0]!.trim(), reason: "not_html" } };
  else {
    // 로그인 화면으로 넘겨진 것: 아래 항목은 그 화면을 본 결과라고 알린다
    const landed = new URL(page.url).pathname;
    const login = page.url !== url && LOGIN_PATH.test(landed) && !LOGIN_PATH.test(new URL(url).pathname) ? landed.slice(0, 100) : undefined;
    opens = { key: "opens", state: "ok", facts: { status: page.status, ms: page.ms, ...(login ? { login } : {}) } };
    doc = page.body;
  }
  const pagePath = (() => {
    const u = new URL(page.ok ? page.url : url);
    return `${u.pathname}${u.search}`;
  })();

  // 2. 로봇 허용
  let robots: CheckItem<"robots">;
  let parsed: Robots = { groups: [], sitemaps: [] };
  if (!robotsRes.ok || robotsRes.status >= 500) robots = { key: "robots", state: "na", facts: { error: true } };
  else if (robotsRes.status >= 400 || robotsRes.status < 200) robots = { key: "robots", state: "ok", facts: { missing: true } };
  else {
    parsed = parseRobots(robotsRes.body);
    const blocked = SEARCH_BOTS.filter((b) => !robotsAllows(parsed, b, pagePath));
    const training = TRAINING_BOTS.filter((b) => !robotsAllows(parsed, b, pagePath));
    const gemini = !robotsAllows(parsed, GEMINI_TOKEN, pagePath) && robotsAllows(parsed, "Googlebot", pagePath);
    const signal = robotsNames(parsed, TRAINING_SIGNAL) && !robotsAllows(parsed, TRAINING_SIGNAL, pagePath);
    const claudeOwn = signal && !training.includes("ClaudeBot") && robotsNames(parsed, "ClaudeBot");
    robots = { key: "robots", state: blocked.length ? "no" : "ok", facts: { blocked, training, ...(gemini ? { gemini } : {}), ...(signal ? { signal } : {}), ...(claudeOwn ? { claudeOwn } : {}) } };
  }

  // 3~7. 페이지 안
  const finalUrl = page.ok ? page.url : url;
  const platform = isPlatform(finalUrl);
  const notOpened = <K extends "noindex" | "canonical" | "text" | "meta" | "jsonld">(key: K): CheckItem<K> => ({ key, state: "na", facts: {} as CheckFacts[K] });
  let noindex: CheckItem<"noindex"> = notOpened("noindex");
  let canonical: CheckItem<"canonical"> = platform ? { key: "canonical", state: "na", facts: { platform: true } } : notOpened("canonical");
  let text: CheckItem<"text"> = notOpened("text");
  let meta: CheckItem<"meta"> = platform ? { key: "meta", state: "na", facts: { platform: true } } : notOpened("meta");
  let jsonld: CheckItem<"jsonld"> = platform ? { key: "jsonld", state: "na", facts: { platform: true } } : notOpened("jsonld");
  const searchBlocked = robots.state === "no" && (robots.facts.blocked ?? []).some((b) => b === "Googlebot" || b === "Bingbot");
  // 머리글의 X-Robots-Tag는 페이지 글과 상관없이 바로 판정
  const headerFound = page.ok ? robotsDirectives(page.headers.get("x-robots-tag") ?? "") : [];
  if (doc !== null) {
    const headEnd = doc.search(/<\/head\s*>/i);
    const head = headEnd >= 0 ? doc.slice(0, headEnd) : doc;
    const headCut = headEnd < 0 && page.ok && page.cut;
    const metaFound = metaRobots(head);
    const found = [...new Set([...headerFound, ...metaFound])];
    const where = [...(metaFound.length ? (["meta"] as const) : []), ...(headerFound.length ? (["header"] as const) : [])];
    const tagged = page.ok ? (page.headers.get("x-robots-tag") ?? "") : "";
    const archived = [...(metaNoarchive(head) ? (["meta"] as const) : []), ...(headerNoarchive(tagged) ? (["header"] as const) : [])];
    const prefs = bingPrefs(head, tagged);
    const renewed = !archived.length ? undefined : prefs.grounding ? ("page" as const) : prefs.training || robotsNames(parsed, TRAINING_SIGNAL) ? ("site" as const) : undefined;
    const archive = { ...(archived.length ? { noarchive: archived } : {}), ...(renewed ? { renewed } : {}), ...(prefs.off.length ? { grounding: prefs.off } : {}) };
    noindex = found.length
      ? { key: "noindex", state: "no", facts: { found, where, ...(searchBlocked ? { searchBlocked } : {}), ...archive } }
      : headCut
        ? { key: "noindex", state: "na", facts: { headCut: true, ...archive } }
        : { key: "noindex", state: "ok", facts: { ...archive } };
    if (!platform) {
      const href = findCanonical(head, page.ok ? page.headers.get("link") : null);
      if (!href) canonical = headCut ? { key: "canonical", state: "na", facts: { headCut: true } } : { key: "canonical", state: "ok", facts: { none: true } };
      else {
        let abs: string | null = null;
        try {
          abs = new URL(href, finalUrl).href;
        } catch {
          abs = null;
        }
        const kind = abs !== null && /^https?:/.test(abs) ? canonicalKind([finalUrl, url], abs) : undefined;
        canonical = { key: "canonical", state: kind === "same" || kind === "variant" ? "ok" : "no", facts: { href: (abs ?? href).slice(0, 300), ...(kind && kind !== "same" ? { kind } : {}) } };
      }
    }
    const vis = visibleText(doc);
    const chars = [...vis].length;
    text = { key: "text", state: chars >= TEXT_MIN ? "ok" : "no", facts: { chars, sample: [...vis].slice(0, 60).join("") } };
    const title = squash(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(doc)?.[1] ?? "").slice(0, 200);
    const desc = squash(metaContent(doc, "description") ?? "");
    const descLen = [...desc].length;
    o.onRead?.({ title, siteName: squash(metaContent(doc, "og:site_name") ?? "").slice(0, 100), desc: desc.slice(0, 600), text: vis.slice(0, 3000) });
    // 긴 설명은 실패가 아님(12/12 대표): 검색 결과에서 잘릴 뿐 AI는 끝까지 읽는다. 화면에 안내만 붙인다
    const app = findAppJsonLd(doc);
    if (!platform) {
      // <head>를 끝까지 읽지 못했는데 제목이나 설명이 안 보이면 없다고 말하지 않는다
      meta = headCut && (!title || !descLen) ? { key: "meta", state: "na", facts: { headCut: true } } : { key: "meta", state: title && descLen >= DESC_MIN ? "ok" : "no", facts: { title, descLen } };
      const other = app ? null : findOtherJsonLd(doc);
      jsonld = !app && !other && page.ok && page.cut ? { key: "jsonld", state: "na", facts: { cut: true } } : { key: "jsonld", state: app ? "ok" : "no", facts: app ? { type: app.type, missing: app.missing } : other ? { other } : {} };
    }
  } else if (headerFound.length) {
    noindex = { key: "noindex", state: "no", facts: { found: headerFound, where: ["header"] } };
  }

  // 8. 사이트맵 안에 이 주소: robots.txt에 적힌 첫 주소, 없으면 /sitemap.xml. 묶음·압축·크기 초과면 확인 못 함(하위 파일은 열지 않음)
  // 참고: AI 명함 파일은 사이트맵과 함께(짧게) 열어 본다. 플랫폼 주소는 둘 다 보지 않는다
  const smUrl = parsed.sitemaps.map((s) => (siteHost(s) ? s : null)).find(Boolean) ?? `${origin}/sitemap.xml`;
  // 수집 로봇 5가지(scrape-check.ts): 보안을 볼 때만, 사이트맵을 여는 동안 함께
  const robotsInput: ScrapeInput["robots"] = !robotsRes.ok || robotsRes.status >= 500 ? null : robotsRes.status >= 400 || robotsRes.status < 200 ? "missing" : { rules: parsed.groups.flatMap((g) => g.rules), allows: (a, p) => robotsAllows(parsed, a, p) };
  const scraping = o.security ? checkScrape({ get: fetcher, ua: UA, page: doc !== null ? { url: finalUrl, doc } : null, robots: robotsInput, platform }) : null;
  const [sm, cardGots, txt] = platform
    ? [null, [] as Got[], null]
    : await Promise.all([
        getPage(fetcher, smUrl, "application/xml,text/xml", SITEMAP_BYTES),
        Promise.all(CARD_PATHS.map((p) => getPage(fetcher, `${origin}${p}`, "application/json", CARD_BYTES, 4_000))),
        secure ? getPage(fetcher, `${origin}/.well-known/security.txt`, "text/plain", CARD_BYTES, 4_000) : null,
      ]);
  let sitemap: CheckItem<"sitemap">;
  if (!sm) sitemap = { key: "sitemap", state: "na", facts: { platform: true } };
  else if (sm.ok && sm.status >= 200 && sm.status < 300 && (/\.gz$/i.test(new URL(sm.url).pathname) || /gzip/i.test(sm.type))) sitemap = { key: "sitemap", state: "na", facts: { url: sm.url, gz: true } };
  else if (sm.ok && sm.status >= 200 && sm.status < 300 && /<(urlset|sitemapindex)\b/i.test(sm.body)) {
    const locs = [...sm.body.matchAll(/<loc>\s*([\s\S]*?)\s*<\/loc>/gi)].map((m) => decode(m[1]!.trim()));
    const base = { url: sm.url, count: locs.length };
    if (/<sitemapindex\b/i.test(sm.body)) sitemap = { key: "sitemap", state: "na", facts: { ...base, index: true } };
    else {
      const want = new Set([url, finalUrl].map((u) => normalizeUrl(u)));
      const found = locs.some((l) => {
        try {
          return want.has(normalizeUrl(l));
        } catch {
          return false;
        }
      });
      sitemap = found ? { key: "sitemap", state: "ok", facts: { ...base, found } } : sm.cut ? { key: "sitemap", state: "na", facts: { ...base, cut: true } } : { key: "sitemap", state: "no", facts: { ...base, found } };
    }
  } else if (!sm.ok || sm.status >= 500) sitemap = { key: "sitemap", state: "na", facts: { url: smUrl, error: true } };
  else sitemap = { key: "sitemap", state: "no", facts: { url: smUrl } };

  // 7. MakerIndex 목록: 넣은 주소, 넘겨받은 주소, 사이트 첫 화면 중 하나라도
  const norms = [...new Set([url, page.ok ? page.url : url, `${origin}/`].map((u) => normalizeUrl(u)))];
  const hit = await db
    .prepare(`SELECT slug, name, ownership FROM tools WHERE status = 'published' AND url_norm IN (${norms.map(() => "?").join(",")}) LIMIT 1`)
    .bind(...norms)
    .first<{ slug: string; name: string; ownership: string }>();
  const listed: CheckItem<"listed"> = hit ? { key: "listed", state: "ok", facts: { slug: hit.slug, name: hit.name, verified: hit.ownership === "verified" } } : { key: "listed", state: "no", facts: {} };

  // 참고(개수에 안 셈): Cloudflare 사용, AI 명함 파일, 우리가 지켜보는 공식 MCP 레지스트리 원격 주소 중 같은 도메인
  // 서버에 닿지 못했을 때의 응답은 Cloudflare가 대신 만든 것이라 사이트가 Cloudflare를 쓴다는 뜻이 아니다
  const cloudflare = page.ok && !CERT_STATUS.has(page.status) && !UNREACHED_STATUS.has(page.status) && (/cloudflare/i.test(page.headers.get("server") ?? "") || page.headers.has("cf-ray"));
  const cards = CARD_PATHS.filter((_, i) => {
    const g = cardGots[i];
    if (!g || !g.ok || g.status !== 200) return false;
    try {
      const j = JSON.parse(g.body.trim());
      return !!j && typeof j === "object";
    } catch {
      return false;
    }
  });
  let registry: CheckRefs["registry"] = null;
  if (!platform) {
    const host = new URL(finalUrl).hostname.toLowerCase().replace(/^www\./, "");
    const rows = await db
      .prepare("SELECT name, url FROM mcp_watch WHERE url LIKE ? OR url LIKE ? OR url = ? ORDER BY name LIMIT 3")
      .bind(`https://${host}/%`, `https://%.${host}/%`, `https://${host}`)
      .all<{ name: string; url: string }>()
      .catch(() => ({ results: [] as { name: string; url: string }[] }));
    registry = rows.results ?? [];
  }

  const items: CheckItem[] = [opens, robots, noindex, canonical, text, meta, jsonld, sitemap, listed];
  const security = o.security
    ? judgeSecurity({
        page: page.ok ? { status: page.status, url: page.url, headers: page.headers, head: doc === null ? "" : doc.split(/<\/head\s*>/i)[0]!, challenge: opens.facts.reason === "challenge" } : null,
        http,
        mail,
        platform,
      })
    : [];
  return {
    url,
    ...(page.ok && page.url !== url ? { final: page.url } : {}),
    items,
    passed: items.filter((i) => i.state === "ok").length,
    unknown: items.filter((i) => i.state === "na").length,
    platform,
    name: hit?.name ?? null,
    refs: { cloudflare, cards: [...cards], registry },
    security,
    contact: txt?.ok ? txt.status === 200 && isSecurityTxt(txt.type, txt.body) : null,
    ...(scraping ? { scrape: await scraping } : {}),
  };
}
