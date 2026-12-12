// 「AI가 내 도구를 찾을 수 있을까?」 페이지 점검 /makers/check (12/12 대표 확정, 시안 design/mockup-v1/FindCheck.dc.html)
// 공개 페이지·robots.txt·사이트맵을 한 번씩 열어 9가지 사실만 본다. 점수는 매기지 않는다.
// 2판(12/12 4자 토론 → 대표 1-A, 시안 FindCheck2): 됨·안 됨·확인 못 함 세 가지, 검색 차단 표시·대표 주소·사이트맵 안 이 주소,
// 남의 플랫폼 주소는 사이트 주인용 항목을 「확인 못 함」으로, 참고(Cloudflare·AI 명함 파일·공식 MCP 레지스트리)는 개수에 넣지 않는다.
// 주소와 결과는 저장하지 않는다. 남는 것은 횟수 제한용 줄(하루마다 바뀌는 IP 해시)뿐이고 7일 뒤 지워진다.
import { normalizeUrl } from "../lib/url";
import { utcDay } from "../lib/time";
import { takeQuota } from "./publish";
import { senderKeyFor } from "./reports";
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
/** 학습용 로봇: 막아도 괜찮다고 알려만 준다 */
export const TRAINING_BOTS = ["ClaudeBot", "GPTBot"] as const;

export type CheckKey = "opens" | "robots" | "noindex" | "canonical" | "text" | "meta" | "jsonld" | "sitemap" | "listed";
export const CHECK_KEYS: CheckKey[] = ["opens", "robots", "noindex", "canonical", "text", "meta", "jsonld", "sitemap", "listed"];
export type CheckState = "ok" | "no" | "na";

export type CheckFacts = {
  opens: { status?: number; ms?: number; type?: string; reason?: "timeout" | "network" | "redirect" | "not_html" | "refused" | "error" | "challenge" };
  robots: { missing?: boolean; error?: boolean; blocked?: string[]; training?: string[] };
  /** 찾은 표시(noindex·nosnippet)와 어디서(meta·header). headCut: <head>가 다 읽히지 않음, searchBlocked: robots.txt가 검색 로봇을 막아 표시를 못 읽음 */
  noindex: { found?: string[]; where?: ("meta" | "header")[]; headCut?: boolean; searchBlocked?: boolean };
  canonical: { href?: string; none?: boolean; platform?: boolean };
  text: { chars?: number; sample?: string };
  meta: { title?: string; descLen?: number; platform?: boolean };
  jsonld: { type?: string; missing?: string[]; platform?: boolean };
  /** found: 이 주소가 사이트맵 안에 있나. index·gz·cut이면 확인 못 함 */
  sitemap: { url?: string; count?: number; index?: boolean; gz?: boolean; cut?: boolean; found?: boolean; platform?: boolean };
  listed: { slug?: string; name?: string };
};
export type CheckItem<K extends CheckKey = CheckKey> = { key: K; state: CheckState; facts: CheckFacts[K] };
/** 참고(개수에 안 셈) */
export type CheckRefs = { cloudflare: boolean; cards: string[]; registry: { name: string; url: string }[] | null };
export type FindCheckResult = { url: string; items: CheckItem[]; passed: number; unknown: number; platform: boolean; name: string | null; refs: CheckRefs };

type Get = (url: string, init?: RequestInit) => Promise<Response>;
type Got = { ok: true; status: number; url: string; type: string; body: string; ms: number; cut: boolean; headers: Headers } | { ok: false; reason: "timeout" | "network" | "redirect" };

/** 앞부분만 읽는다 */
async function readCapped(res: Response, max: number): Promise<{ text: string; cut: boolean }> {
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

const ruleMatches = (pattern: string, path: string) => {
  const end = pattern.endsWith("$");
  const body = (end ? pattern.slice(0, -1) : pattern).split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*");
  return new RegExp(`^${body}${end ? "$" : ""}`).test(path);
};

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

function metaContent(doc: string, key: string): string | null {
  for (const tag of doc.match(/<meta\b[^>]*>/gi) ?? []) {
    const name = /\b(?:name|property)\s*=\s*["']?([^"'\s>]+)/i.exec(tag)?.[1]?.toLowerCase();
    if (name !== key) continue;
    const content = (/\bcontent\s*=\s*"([^"]*)"/i.exec(tag) ?? /\bcontent\s*=\s*'([^']*)'/i.exec(tag))?.[1];
    return content ?? "";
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

/** 검색 차단 표시: noindex·none은 「noindex」, nosnippet·max-snippet:0은 「nosnippet」(AI 답·검색에 인용 금지) */
export function robotsDirectives(value: string): string[] {
  const v = value.toLowerCase();
  const out: string[] = [];
  if (/(^|[\s,:])(noindex|none)(?=$|[\s,])/.test(v)) out.push("noindex");
  if (/(^|[\s,:])nosnippet(?=$|[\s,])/.test(v) || /max-snippet\s*:\s*0(?!\d)/.test(v)) out.push("nosnippet");
  return out;
}

/** <head> 안의 meta robots(모든 로봇, googlebot, bingbot) */
function metaRobots(head: string): string[] {
  const out = new Set<string>();
  for (const tag of head.match(/<meta\b[^>]*>/gi) ?? []) {
    const name = /\bname\s*=\s*["']?([^"'\s>]+)/i.exec(tag)?.[1]?.toLowerCase();
    if (name !== "robots" && name !== "googlebot" && name !== "bingbot") continue;
    const content = (/\bcontent\s*=\s*"([^"]*)"/i.exec(tag) ?? /\bcontent\s*=\s*'([^']*)'/i.exec(tag))?.[1] ?? "";
    for (const d of robotsDirectives(content)) out.add(d);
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

export async function runFindCheck(db: D1Database, url: string, o: { fetcher?: Get } = {}): Promise<FindCheckResult> {
  const fetcher: Get = o.fetcher ?? ((u, init) => fetch(u, init));
  const origin = new URL(url).origin;
  const [page, robotsRes] = await Promise.all([getPage(fetcher, url, "text/html,application/xhtml+xml", PAGE_BYTES), getPage(fetcher, `${origin}/robots.txt`, "text/plain", ROBOTS_BYTES)]);

  // 1. 열림
  let opens: CheckItem<"opens">;
  let doc: string | null = null;
  if (!page.ok) opens = { key: "opens", state: "no", facts: { reason: page.reason } };
  // Cloudflare 등이 사람 확인 화면을 보냄: 로봇은 글을 못 읽는다
  else if ((page.headers.get("cf-mitigated") ?? "").toLowerCase() === "challenge") opens = { key: "opens", state: "no", facts: { status: page.status, reason: "challenge" } };
  else if (page.status === 401 || page.status === 403 || page.status === 429) opens = { key: "opens", state: "no", facts: { status: page.status, reason: "refused" } };
  else if (page.status < 200 || page.status >= 300) opens = { key: "opens", state: "no", facts: { status: page.status, reason: "error" } };
  else if (page.type && !/html/i.test(page.type)) opens = { key: "opens", state: "no", facts: { status: page.status, type: page.type.split(";")[0]!.trim(), reason: "not_html" } };
  else {
    opens = { key: "opens", state: "ok", facts: { status: page.status, ms: page.ms } };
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
    robots = { key: "robots", state: blocked.length ? "no" : "ok", facts: { blocked, training } };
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
    noindex = found.length
      ? { key: "noindex", state: "no", facts: { found, where, ...(searchBlocked ? { searchBlocked } : {}) } }
      : headCut
        ? { key: "noindex", state: "na", facts: { headCut: true } }
        : { key: "noindex", state: "ok", facts: {} };
    if (!platform) {
      const href = findCanonical(head, page.ok ? page.headers.get("link") : null);
      if (!href) canonical = headCut ? { key: "canonical", state: "na", facts: {} } : { key: "canonical", state: "ok", facts: { none: true } };
      else {
        let abs: string | null = null;
        try {
          abs = new URL(href, finalUrl).href;
        } catch {
          abs = null;
        }
        const same = abs !== null && [finalUrl, url].some((u) => normalizeUrl(u) === normalizeUrl(abs!));
        canonical = { key: "canonical", state: same ? "ok" : "no", facts: { href: (abs ?? href).slice(0, 300) } };
      }
    }
    const vis = visibleText(doc);
    const chars = [...vis].length;
    text = { key: "text", state: chars >= TEXT_MIN ? "ok" : "no", facts: { chars, sample: [...vis].slice(0, 60).join("") } };
    const title = squash(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(doc)?.[1] ?? "").slice(0, 200);
    const desc = squash(metaContent(doc, "description") ?? "");
    const descLen = [...desc].length;
    // 긴 설명은 실패가 아님(12/12 대표): 검색 결과에서 잘릴 뿐 AI는 끝까지 읽는다. 화면에 안내만 붙인다
    const app = findAppJsonLd(doc);
    if (!platform) {
      meta = { key: "meta", state: title && descLen >= DESC_MIN ? "ok" : "no", facts: { title, descLen } };
      jsonld = { key: "jsonld", state: app ? "ok" : "no", facts: app ? { type: app.type, missing: app.missing } : {} };
    }
  } else if (headerFound.length) {
    noindex = { key: "noindex", state: "no", facts: { found: headerFound, where: ["header"] } };
  }

  // 8. 사이트맵 안에 이 주소: robots.txt에 적힌 첫 주소, 없으면 /sitemap.xml. 묶음·압축·크기 초과면 확인 못 함(하위 파일은 열지 않음)
  // 참고: AI 명함 파일은 사이트맵과 함께(짧게) 열어 본다. 플랫폼 주소는 둘 다 보지 않는다
  const smUrl = parsed.sitemaps.map((s) => (siteHost(s) ? s : null)).find(Boolean) ?? `${origin}/sitemap.xml`;
  const [sm, cardGots] = platform
    ? [null, [] as Got[]]
    : await Promise.all([getPage(fetcher, smUrl, "application/xml,text/xml", SITEMAP_BYTES), Promise.all(CARD_PATHS.map((p) => getPage(fetcher, `${origin}${p}`, "application/json", CARD_BYTES, 4_000)))]);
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
  } else sitemap = { key: "sitemap", state: "no", facts: { url: smUrl } };

  // 7. MakerIndex 목록: 넣은 주소, 넘겨받은 주소, 사이트 첫 화면 중 하나라도
  const norms = [...new Set([url, page.ok ? page.url : url, `${origin}/`].map((u) => normalizeUrl(u)))];
  const hit = await db
    .prepare(`SELECT slug, name FROM tools WHERE status = 'published' AND url_norm IN (${norms.map(() => "?").join(",")}) LIMIT 1`)
    .bind(...norms)
    .first<{ slug: string; name: string }>();
  const listed: CheckItem<"listed"> = hit ? { key: "listed", state: "ok", facts: { slug: hit.slug, name: hit.name } } : { key: "listed", state: "no", facts: {} };

  // 참고(개수에 안 셈): Cloudflare 사용, AI 명함 파일, 우리가 지켜보는 공식 MCP 레지스트리 원격 주소 중 같은 도메인
  const cloudflare = page.ok && (/cloudflare/i.test(page.headers.get("server") ?? "") || page.headers.has("cf-ray"));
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
  return {
    url,
    items,
    passed: items.filter((i) => i.state === "ok").length,
    unknown: items.filter((i) => i.state === "na").length,
    platform,
    name: hit?.name ?? null,
    refs: { cloudflare, cards: [...cards], registry },
  };
}
