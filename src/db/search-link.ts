// 조사 고객의 Google·Bing 연결(개편안 할 일 55 ⑤): 주문마다 링크 하나, 사이트맵의 주소를 Google에 하나씩 물어 등록된 수를 센다.
// Google API에는 사이트 전체의 등록 수가 없어서 「사이트맵에 있는 페이지 중 몇 개」로 적는다. 사이트맵에 없는 페이지는 세지 않는다.
// 토큰은 DB에 두지 않는다. 읽는 동안만 암호로 바꿔 서버의 읽기 장치(lib/search-reader.ts)에 두고, 다 읽으면 지우고 Google 연결을 해제한다.
import type { Env } from "../env";
import { isLocal } from "../lib/local";
import type { Lang } from "../i18n";
import { randomToken, sha256Hex } from "../lib/crypto";
import { type BingStats, type Get, type Reason, SearchError, bingSite, bingStats, googleSites, inspect, pickProperty, underProperty } from "../lib/search-api";
import { parseRobots } from "./find-check";
import { KEEP_DAYS } from "./keep";
import { siteHost } from "./verify";

/** 한 번에 확인하는 주소 수의 상한. 사이트맵이 더 크면 고르게 뽑는다(Google 한도: 사이트당 하루 2,000번) */
export const MAX_URLS = 300;
/** 요청 한 번에 묻는 수와 동시에 묻는 수 */
export const CHUNK = 24;
const LANES = 6;
const MAX_EXAMPLES = 50;
/** 파일 하나에서 읽는 양과 동시에 여는 수(Worker의 메모리 128MB를 넘지 않게) */
const SITEMAP_BYTES = 4_000_000, SITEMAP_LANES = 3;
const MAX_FILES = 40;
const UA = "MakerIndex page check (+https://makerindex.dev/makers/check)";

/** 내 PC(localhost)에서 화면을 볼 때만 쓰는 지어낸 자료 */
export const searchFake = (env: Env) => env.SEARCH_LINK === "fake" && isLocal(env);
export const searchReady = (env: Env): boolean => searchFake(env) || (env.SEARCH_LINK === "1" && !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.BING_CLIENT_ID && env.BING_CLIENT_SECRET));

/** nosite: 그 계정에 이 사이트가 없음, denied: 허락하지 않았거나 권한이 모자람, down: 오류나 끊김 */
export type Problem = "nosite" | "denied" | "down";
export type GoogleRead = {
  state: "reading" | "done" | Problem;
  at: string;
  owner?: boolean;
  /** 사이트맵을 찾았나. 못 찾으면 첫 페이지만 확인한다 */
  sitemap?: boolean;
  /** 사이트맵에 있는 주소 수 → 그중 확인하는 수 → 확인을 마친 수 */
  total?: number;
  picked?: number;
  checked?: number;
  indexed?: number;
  failed?: number;
  reasons?: Partial<Record<Reason, number>>;
  examples?: { url: string; why: Reason }[];
  /** Google 연결을 우리가 해제했나 */
  revoked?: boolean;
  /** 읽는 동안에만 둔다 */
  property?: string;
  urls?: string[];
};
export type BingRead = { state: "done" | "nodata" | Problem; at: string } & Partial<BingStats>;
export type SearchLink = { id: string; label: string; site: string; lang: Lang; createdAt: string; google: GoogleRead | null; googlePos: number; bing: BingRead | null };
type Row = { id: string; label: string; site: string; lang: Lang; created_at: string; google: string | null; google_pos: number; bing: string | null };
const toLink = (r: Row): SearchLink => ({ id: r.id, label: r.label, site: r.site, lang: r.lang, createdAt: r.created_at, google: r.google ? JSON.parse(r.google) : null, googlePos: r.google_pos, bing: r.bing ? JSON.parse(r.bing) : null });

export async function createSearchLink(db: D1Database, o: { label: string; site: string; lang: Lang }, now = new Date()): Promise<string> {
  const token = randomToken(28);
  await db.prepare("INSERT INTO search_links (id, label, site, lang, created_at) VALUES (?, ?, ?, ?, ?)").bind(await sha256Hex(token), o.label, o.site, o.lang, now.toISOString()).run();
  return token;
}
export async function loadSearchLink(db: D1Database, token: string, now = new Date()): Promise<SearchLink | null> {
  if (!/^[A-Za-z0-9]{28}$/.test(token)) return null;
  const r = await db.prepare("SELECT * FROM search_links WHERE id = ? AND created_at > ?").bind(await sha256Hex(token), new Date(now.getTime() - KEEP_DAYS * 864e5).toISOString()).first<Row>();
  return r ? toLink(r) : null;
}
/** 서버의 읽기 장치가 쓴다(링크 원문 대신 해시로 찾는다) */
export async function loadSearchLinkById(db: D1Database, id: string, now = new Date()): Promise<SearchLink | null> {
  const r = await db.prepare("SELECT * FROM search_links WHERE id = ? AND created_at > ?").bind(id, new Date(now.getTime() - KEEP_DAYS * 864e5).toISOString()).first<Row>();
  return r ? toLink(r) : null;
}
export async function listSearchLinks(db: D1Database): Promise<SearchLink[]> {
  const { results } = await db.prepare("SELECT * FROM search_links ORDER BY created_at DESC LIMIT 50").all<Row>();
  return results.map(toLink);
}
export const saveGoogle = (db: D1Database, id: string, g: GoogleRead, pos = 0) => db.prepare("UPDATE search_links SET google = ?, google_pos = ? WHERE id = ?").bind(JSON.stringify(g), pos, id).run();
export const saveBing = (db: D1Database, id: string, b: BingRead) => db.prepare("UPDATE search_links SET bing = ? WHERE id = ?").bind(JSON.stringify(b), id).run();

// ── 사이트맵 ──
async function open(get: Get, url: string): Promise<string | null> {
  let cur = url;
  try {
    for (let hop = 0; hop < 5; hop++) {
      const res = await get(cur, { headers: { "User-Agent": UA, Accept: "application/xml,text/xml,text/plain" }, redirect: "manual", signal: AbortSignal.timeout(12_000) });
      const loc = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && loc) {
        await res.body?.cancel();
        cur = new URL(loc, cur).href;
        if (!siteHost(cur)) return null;
        continue;
      }
      if (!res.ok || !res.body) return null;
      let [head, body] = res.body.tee();
      const peek = head.getReader(), first = await peek.read();
      void peek.cancel();
      // .gz로 압축해 둔 사이트맵
      if (first.value?.[0] === 0x1f && first.value[1] === 0x8b) body = body.pipeThrough(new DecompressionStream("gzip") as never);
      const reader = body.getReader(), dec = new TextDecoder();
      let out = "", size = 0;
      while (size < SITEMAP_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        out += dec.decode(value, { stream: true });
      }
      if (size >= SITEMAP_BYTES) await reader.cancel().catch(() => undefined);
      return out;
    }
  } catch {
    // 열지 못함
  }
  return null;
}
const plain = (s: string) => s.replace(/^<!\[CDATA\[|\]\]>$/g, "").trim().replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&(apos|#39);/g, "'").replace(/&amp;/g, "&");
const locs = (xml: string) => [...xml.matchAll(/<(?:\w+:)?loc>\s*([\s\S]*?)\s*<\/(?:\w+:)?loc>/gi)].map((m) => plain(m[1]!));

/** robots.txt에 적힌 사이트맵(없으면 /sitemap.xml)과 그 안의 묶음을 따라가 주소를 모은다 */
export async function sitemapUrls(site: string, get: Get): Promise<string[]> {
  const origin = new URL(site).origin;
  const robots = await open(get, `${origin}/robots.txt`);
  const named = robots ? parseRobots(robots).sitemaps.filter((s) => siteHost(s)) : [];
  const queue = named.length ? [...new Set(named)] : [`${origin}/sitemap.xml`], seen = new Set<string>(), out = new Set<string>();
  while (queue.length && seen.size < MAX_FILES && out.size < 50_000) {
    const batch = queue.splice(0, SITEMAP_LANES).filter((u) => !seen.has(u) && seen.size < MAX_FILES && (seen.add(u), true));
    for (const xml of await Promise.all(batch.map((u) => open(get, u)))) {
      if (!xml) continue;
      if (/<(?:\w+:)?sitemapindex\b/i.test(xml)) queue.push(...locs(xml).filter((u) => siteHost(u)));
      else if (/<(?:\w+:)?urlset\b/i.test(xml)) for (const u of locs(xml)) try { out.add(new URL(u).href); } catch { /* 주소 모양이 아님 */ }
    }
  }
  return [...out];
}
/** 주문한 사이트의 주소인가(www는 같은 것으로). 같은 도메인의 다른 서비스는 확인하지 않는다 */
const onSite = (site: string, u: string) => { const h = (x: string) => new URL(x).hostname.toLowerCase().replace(/^www\./, ""); return h(u) === h(site); };
/** 앞쪽만 보지 않게 고르게 뽑는다. 첫 주소는 늘 들어간다 */
export const spread = <T>(xs: T[], max: number): T[] => (xs.length <= max ? xs : Array.from({ length: max }, (_, i) => xs[Math.floor((i * xs.length) / max)]!));

// ── Google ──
/** 속성을 고르고 확인할 주소를 정한다. 다른 사이트의 이름은 남기지 않는다 */
export async function beginGoogle(db: D1Database, link: SearchLink, token: string, api: Get, site: Get, now = new Date()): Promise<GoogleRead> {
  const at = now.toISOString();
  let g: GoogleRead;
  try {
    const p = pickProperty(await googleSites(token, api), link.site);
    if (!p) g = { state: "nosite", at };
    else {
      const all = (await sitemapUrls(link.site, site)).filter((u) => onSite(link.site, u) && underProperty(p.siteUrl, u));
      const urls = all.length ? spread(all, MAX_URLS) : [link.site].filter((u) => underProperty(p.siteUrl, u));
      g = urls.length
        ? { state: "reading", at, owner: p.permissionLevel === "siteOwner", sitemap: all.length > 0, total: all.length || 1, picked: urls.length, checked: 0, indexed: 0, failed: 0, reasons: {}, examples: [], property: p.siteUrl, urls }
        : { state: "nosite", at };
    }
  } catch (e) {
    g = { state: e instanceof SearchError && e.kind === "denied" ? "denied" : "down", at };
  }
  await saveGoogle(db, link.id, g);
  return g;
}

export type SearchStep = { checked: number; picked: number; done: boolean; idle: boolean };
/** 다음 묶음을 확인한다. token이 없으면 끊긴 것으로 적는다 */
export async function stepGoogle(db: D1Database, link: SearchLink, token: string | null, api: Get): Promise<SearchStep> {
  const g = link.google, pos = link.googlePos;
  if (!g || g.state !== "reading" || !g.urls || !g.property) return { checked: g?.checked ?? 0, picked: g?.picked ?? 0, done: true, idle: false };
  const part = g.urls.slice(pos, pos + CHUNK), got: ("in" | Reason | "fail" | "busy")[] = [];
  let stop: Problem | null = token ? null : "down";
  if (token) {
    let next = 0;
    await Promise.all(
      Array.from({ length: LANES }, async () => {
        for (let i = next++; i < part.length && !stop; i = next++) {
          try {
            got[i] = await inspect(token, g.property!, part[i]!, api);
          } catch (e) {
            const kind = e instanceof SearchError ? e.kind : "down";
            if (kind === "denied") stop = "denied";
            else got[i] = kind === "busy" ? "busy" : "fail";
          }
        }
      }),
    );
  }
  if (stop) {
    await saveGoogle(db, link.id, { state: stop, at: g.at });
    return { checked: g.checked ?? 0, picked: g.picked ?? 0, done: true, idle: false };
  }
  // Google이 바쁘다고 하면 그 앞까지만 세고 잠시 뒤 이어서 한다. 첫 주소부터 막히면 쉬었다가 다시
  const cut = got.findIndex((x) => x === "busy"), counted = cut < 0 ? got : got.slice(0, cut);
  if (!counted.length) return { checked: g.checked!, picked: g.picked!, done: false, idle: true };
  const n: GoogleRead = { ...g, reasons: { ...g.reasons }, examples: [...(g.examples ?? [])] };
  counted.forEach((r, i) => {
    n.checked!++;
    if (r === "in") n.indexed!++;
    else if (r === "fail" || r === "busy") n.failed!++;
    else {
      n.reasons![r] = (n.reasons![r] ?? 0) + 1;
      if (n.examples!.length < MAX_EXAMPLES) n.examples!.push({ url: part[i]!, why: r });
    }
  });
  const end = pos + counted.length, done = end >= g.urls.length;
  if (done) {
    n.state = n.failed === n.checked ? "down" : "done";
    delete n.urls;
    delete n.property;
  }
  // 같은 묶음을 두 번 읽었으면 먼저 온 것만 센다
  await db.prepare("UPDATE search_links SET google = ?, google_pos = ? WHERE id = ? AND google_pos = ? AND json_extract(google, '$.state') = 'reading' AND json_extract(google, '$.at') = ?").bind(JSON.stringify(n), end, link.id, pos, g.at).run();
  return { checked: n.checked!, picked: n.picked!, done, idle: cut >= 0 };
}

// ── Bing ──
export async function readBing(db: D1Database, link: SearchLink, token: string, api: Get, now = new Date()): Promise<BingRead> {
  const at = now.toISOString();
  let b: BingRead;
  try {
    const site = await bingSite(token, link.site, api);
    const s = site ? await bingStats(token, site, api) : null;
    b = !site ? { state: "nosite", at } : s ? { state: "done", at, ...s } : { state: "nodata", at };
  } catch (e) {
    b = { state: e instanceof SearchError && e.kind === "denied" ? "denied" : "down", at };
  }
  await saveBing(db, link.id, b);
  return b;
}
