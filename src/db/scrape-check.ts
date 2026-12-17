// 수집 로봇 점검(12/17 대표 「시안대로 만들어줘」, 개편안 2장 「너」): 경쟁사가 보낸 로봇이 사이트에서 무엇을 가져갈 수 있는지.
// 무료 5가지는 아무 방문자나 보는 것만 보통 방문자처럼 한 번씩 연다(첫 화면, robots.txt, 첫 화면이 불러오는 이 사이트의 스크립트 몇 개와
// 그 스크립트가 스스로 밝힌 source map 주소). 숨은 주소를 짐작해 두드리지 않는다.
//   paths     robots.txt가 숨길 주소를 알려 주나 · sourcemap 원본 코드 지도가 공개됐나 · email 이메일 주소가 글자로 적혔나
//   internal  개발용·내부 주소가 보이나 · seobots 경쟁사 분석 도구(Ahrefs, Semrush 등)의 로봇을 막았나
// 조사(유료)에서는 소유자 확인과 동의가 있을 때만 두 가지를 더 본다(runScrapeDeep). 숨은 파일과 키는 보안 점검(deep-check.ts)의 결과를 함께 보인다.
//   copy      사이트맵의 페이지를 한꺼번에 가져가면 늦추나(30페이지, 다섯 개씩) · gather 경쟁사가 모아 갈 만한 정보가 있나
// 찾은 값은 남기지 않는다: 이메일은 개수와 앞의 한 개만, 주소는 호스트 이름만 적는다.
//
// 「AI 학습 로봇을 막았나」는 넣지 않았다: AI가 내 서비스를 학습하게 하는 것이 MakerIndex가 권하는 방향이라(「AI가 내 서비스를 학습했을까요?」) 막으라고 하지 않는다.

import { ownScripts } from "./deep-check";

type Get = (url: string, init?: RequestInit) => Promise<Response>;

export type ScrapeKey = "paths" | "sourcemap" | "email" | "internal" | "seobots";
export const SCRAPE_KEYS: ScrapeKey[] = ["paths", "sourcemap", "email", "internal", "seobots"];
export const SCRAPE_CHECKS = SCRAPE_KEYS.length;
/** 조사에서 더 보는 것: copy·gather 둘 + 보안 점검의 files·keys 둘 */
export const PAID_SCRAPE = SCRAPE_CHECKS + 4;

/** 경쟁사가 사이트를 들여다볼 때 쓰는 분석 도구의 로봇. 막는 것이 좋은지는 사이트마다 달라서 화면에서는 막았든 아니든 「참고」로만 알린다(12/17 득실 조사 ①) */
export const SEO_BOTS = ["AhrefsBot", "SemrushBot", "MJ12bot", "DotBot", "DataForSeoBot", "BLEXBot"] as const;

type Skip = { platform?: boolean; notOpened?: boolean; error?: boolean };
export type ScrapeFacts = {
  /** missing: robots.txt가 없음 */
  paths: Skip & { found?: string[]; missing?: boolean };
  /** maps: 받을 수 있던 지도의 주소(경로만), inline: 스크립트 안에 지도가 통째로 들어 있음 */
  sourcemap: Skip & { maps?: string[]; inline?: number; scripts?: number; unread?: number };
  /** first: 처음 찾은 주소 하나(고객이 어디인지 알아보게), hidden: Cloudflare 이메일 보호를 쓰는 중 */
  email: Skip & { count?: number; first?: string; hidden?: boolean };
  internal: Skip & { hosts?: string[]; scripts?: number };
  /** missing: robots.txt가 없음 */
  seobots: Skip & { blocked?: string[]; open?: string[]; missing?: boolean };
};
export type ScrapeItem<K extends ScrapeKey = ScrapeKey> = { key: K; state: "ok" | "no" | "na"; facts: ScrapeFacts[K] };

const TIMEOUT_MS = 6_000;
const SCRIPT_BYTES = 3_000_000;
const MAP_BYTES = 4_096;
const MAX_SCRIPTS = 4;

/** 앞부분만 읽는다 */
async function readText(get: Get, url: string, o: { ua: string; max: number; range?: boolean }): Promise<{ status: number; text: string; headers: Headers } | null> {
  try {
    const res = await get(url, { headers: { "User-Agent": o.ua, Accept: "*/*", ...(o.range ? { Range: `bytes=0-${o.max - 1}` } : {}) }, redirect: "follow", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.body || !res.ok) {
      await res.body?.cancel();
      return { status: res.status, text: "", headers: res.headers };
    }
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (size < o.max) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.byteLength;
    }
    await reader.cancel().catch(() => {});
    const all = new Uint8Array(Math.min(size, o.max));
    let at = 0;
    for (const c of chunks) {
      const part = c.subarray(0, all.length - at);
      all.set(part, at);
      at += part.length;
      if (at >= all.length) break;
    }
    return { status: res.status, text: new TextDecoder().decode(all), headers: res.headers };
  } catch {
    return null;
  }
}

/** 같은 회사의 주소인지 볼 때 쓰는 뒷부분(example.com, example.co.kr) */
export function baseDomain(host: string): string {
  const parts = host.toLowerCase().replace(/\.$/, "").split(".");
  if (parts.length <= 2) return parts.join(".");
  const two = parts.at(-1)!.length === 2 && /^(co|or|ne|go|ac|re|pe|com|net|org|gov|edu)$/.test(parts.at(-2)!);
  return parts.slice(two ? -3 : -2).join(".");
}

// ── robots.txt가 숨길 주소를 알려 주나 ──
// 누구나 짐작하는 주소(/admin, /wp-admin, /login 등)는 알려 줘도 새로운 정보가 아니라서 세지 않는다
// 쇼핑몰·게시판 프로그램이 기본으로 적는 주소(logs, tmp, preview, test 등)도 숨기려는 것이 아니라서 세지 않는다(12/17 득실 조사 ③)
const HINT = /(?:^|[\/_.-])(backups?|bak|internal|private|staging|secrets?|hidden|dumps?|sql|database|db)(?=$|[\/_.-])/i;
const ADMIN_LIKE = /(?:^|\/)(?:[\w-]*[-_]admin|admin[-_]?[\w-]+)(?=$|\/)/i;
const COMMON = /^\/(?:wp-admin|wp-includes|wp-content|admin|administrator|administration|dashboard|login|logout|signin|signup|account|accounts|cart|checkout|search|api|auth|cgi-bin|my|user|users|profile|settings)\/?$/i;

export function hintedPaths(rules: { allow: boolean; path: string }[]): string[] {
  const out = new Set<string>();
  for (const r of rules) {
    if (r.allow || !r.path || r.path === "/") continue;
    const p = r.path.replace(/\*.*$/, "").replace(/\$$/, "");
    if (!p || p === "/" || COMMON.test(p)) continue;
    const path = p.split("?")[0]!;
    if (HINT.test(path) || ADMIN_LIKE.test(path)) out.add(path);
  }
  return [...out].slice(0, 5);
}

// ── 이메일 ──
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,24}/g;
const NOT_EMAIL = /\.(?:png|jpe?g|gif|webp|svg|avif|ico|js|mjs|css|map|woff2?|ttf)$/i;
const FAKE = /@(?:example\.(?:com|org|net)|domain\.com|email\.com|yourdomain\.com|sentry\.io|[\w.-]*sentry[\w.-]*)$/i;

export function plainEmails(doc: string): string[] {
  // 스크립트·스타일 안의 글은 보지 않는다(라이브러리 글에 섞인 주소)
  const html = doc.replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<style\b[\s\S]*?<\/style>/gi, " ");
  const found = new Set<string>();
  for (const m of html.matchAll(EMAIL)) {
    const e = m[0].toLowerCase();
    if (NOT_EMAIL.test(e) || FAKE.test(e) || /@\d+x\./.test(e)) continue;
    found.add(e);
  }
  return [...found];
}

// ── 개발용·내부 주소 ──
const LOCAL = /\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(?::\d{2,5})?(?=[\/"'\s?#]|$)/gi;
const STAGE = /\/\/((?:[a-z0-9-]+\.)*(?:staging|stage|dev|test|qa|uat|preprod|internal|sandbox)[.-][a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi;

/** html: 첫 화면(localhost·사설 주소와 같은 회사의 개발 주소), scripts: 이 사이트의 스크립트(같은 회사의 개발 주소만. 라이브러리 안의 localhost는 흔해서 세지 않음) */
export function internalHosts(html: string, scripts: string[], siteHost: string): string[] {
  const mine = baseDomain(siteHost);
  const out = new Set<string>();
  const stage = (text: string) => {
    for (const m of text.matchAll(STAGE)) {
      const h = m[1]!.toLowerCase();
      if (baseDomain(h) === mine && h !== siteHost.toLowerCase()) out.add(h);
    }
  };
  const visible = html.replace(/<script\b[\s\S]*?<\/script>/gi, (s) => (/\bsrc\s*=/.test(s) ? " " : s));
  for (const m of visible.matchAll(LOCAL)) out.add(m[1]!.toLowerCase());
  stage(html);
  for (const s of scripts) stage(s);
  return [...out].slice(0, 5);
}

/** 스크립트 끝에 적힌 지도 주소(없으면 null, 스크립트 안에 통째로 들었으면 "inline") */
export function mapRef(script: string, headers?: Headers): string | "inline" | null {
  const h = headers?.get("sourcemap") ?? headers?.get("x-sourcemap");
  if (h) return h.trim();
  const tail = script.slice(-4_000);
  const m = /\/\/[#@]\s*sourceMappingURL=([^\s'"]+)\s*$/m.exec(tail) ?? /\/\*[#@]\s*sourceMappingURL=([^\s*]+)\s*\*\//.exec(tail);
  if (!m) return null;
  return /^data:/i.test(m[1]!) ? "inline" : m[1]!;
}

export const isSourceMap = (text: string) => /^\s*\{/.test(text) && /"(?:mappings|sources)"\s*:/.test(text);

export type ScrapeInput = {
  get: Get;
  ua: string;
  /** 페이지가 열렸으면 최종 주소와 HTML */
  page: { url: string; doc: string } | null;
  /** robots.txt: null이면 읽지 못함, missing이면 파일이 없음 */
  robots: { rules: { allow: boolean; path: string }[]; allows: (agent: string, path: string) => boolean } | "missing" | null;
  platform: boolean;
};

/** 무료 점검 5가지 */
export async function checkScrape(o: ScrapeInput): Promise<ScrapeItem[]> {
  if (o.platform) return SCRAPE_KEYS.map((key) => ({ key, state: "na", facts: { platform: true } }) as ScrapeItem);

  // robots.txt에서 보는 두 가지
  let paths: ScrapeItem<"paths">, seobots: ScrapeItem<"seobots">;
  if (o.robots === null) {
    paths = { key: "paths", state: "na", facts: { error: true } };
    seobots = { key: "seobots", state: "na", facts: { error: true } };
  } else if (o.robots === "missing") {
    paths = { key: "paths", state: "ok", facts: { missing: true } };
    seobots = { key: "seobots", state: "no", facts: { missing: true, blocked: [], open: [...SEO_BOTS] } };
  } else {
    const found = hintedPaths(o.robots.rules);
    paths = { key: "paths", state: found.length ? "no" : "ok", facts: { found } };
    const robots = o.robots;
    const blocked = SEO_BOTS.filter((b) => !robots.allows(b, "/"));
    seobots = { key: "seobots", state: blocked.includes("AhrefsBot") && blocked.includes("SemrushBot") ? "ok" : "no", facts: { blocked, open: SEO_BOTS.filter((b) => !blocked.includes(b)) } };
  }

  if (!o.page) {
    const not = <K extends "sourcemap" | "email" | "internal">(key: K) => ({ key, state: "na", facts: { notOpened: true } }) as ScrapeItem<K>;
    return [paths, not("sourcemap"), not("email"), not("internal"), seobots];
  }

  const { url, doc } = o.page;
  // 이 사이트의 스크립트 몇 개: 끝의 지도 주소와 개발 주소를 본다
  const all = ownScripts(doc, url), list = all.slice(0, MAX_SCRIPTS);
  const scripts = await Promise.all(list.map(async (href) => ({ href, r: await readText(o.get, href, { ua: o.ua, max: SCRIPT_BYTES }) })));
  let unread = all.length - list.length, inline = 0;
  const texts: string[] = [];
  const refs: string[] = [];
  for (const { href, r } of scripts) {
    if (!r || r.status !== 200) {
      unread++;
      continue;
    }
    texts.push(r.text);
    const ref = mapRef(r.text, r.headers);
    if (ref === "inline") inline++;
    else if (ref) {
      try {
        const m = new URL(ref, href);
        if (m.protocol === "https:") refs.push(m.href);
      } catch {
        // 주소 모양이 아니면 건너뜀
      }
    }
  }
  // 스크립트가 스스로 밝힌 지도만 열어 본다(앞부분 4KB)
  const maps: string[] = [];
  for (const m of [...new Set(refs)].slice(0, MAX_SCRIPTS)) {
    const r = await readText(o.get, m, { ua: o.ua, max: MAP_BYTES, range: true });
    if (r && (r.status === 200 || r.status === 206) && isSourceMap(r.text)) maps.push(new URL(m).pathname);
  }
  const sourcemap: ScrapeItem<"sourcemap"> =
    maps.length || inline
      ? { key: "sourcemap", state: "no", facts: { maps, inline, scripts: all.length, unread } }
      : { key: "sourcemap", state: unread && unread === all.length ? "na" : "ok", facts: { maps: [], inline: 0, scripts: all.length, unread } };

  const emails = plainEmails(doc);
  const hidden = /\/cdn-cgi\/l\/email-protection/.test(doc);
  const email: ScrapeItem<"email"> = emails.length ? { key: "email", state: "no", facts: { count: emails.length, first: emails[0] } } : { key: "email", state: "ok", facts: { count: 0, hidden } };

  const hosts = internalHosts(doc, texts, new URL(url).hostname);
  const internal: ScrapeItem<"internal"> = { key: "internal", state: hosts.length ? "no" : "ok", facts: { hosts, scripts: texts.length } };

  return [paths, sourcemap, email, internal, seobots];
}

// ── 조사(유료): 소유자 확인과 동의가 있을 때만 ──
export type DeepScrapeKey = "copy" | "gather";
export type GatherKind = "pricing" | "customers" | "team" | "docs";
export type DeepScrapeFacts = {
  /** pages: 사이트맵의 페이지 수, tried: 이번에 가져온 수, slowed: 늦추거나 막은 응답의 수, ms: 걸린 시간, minutes: 다 가져가는 데 걸릴 시간 어림 */
  copy: { locked?: boolean; noList?: boolean; pages?: number; tried?: number; got?: number; slowed?: number; ms?: number; minutes?: number };
  /** emails: 가져온 페이지에서 찾은 서로 다른 이메일 주소 수, kinds: 공개된 페이지 종류 */
  gather: { locked?: boolean; noList?: boolean; emails?: number; kinds?: GatherKind[]; pages?: number };
};
/** info: 문제는 아니지만 알아 둘 것 */
export type DeepScrapeItem<K extends DeepScrapeKey = DeepScrapeKey> = { key: K; state: "ok" | "info" | "na"; facts: DeepScrapeFacts[K] };

const COPY_PAGES = 30;
const COPY_AT_ONCE = 5;
const KIND_PATH: [GatherKind, RegExp][] = [
  ["pricing", /\/(?:pricing|prices?|plans?|요금|가격)(?:[\/.?-]|$)/i],
  ["customers", /\/(?:customers?|clients?|case-stud(?:y|ies)|cases|showcase|고객|사례)(?:[\/.?-]|$)/i],
  ["team", /\/(?:team|people|careers?|jobs|채용|팀)(?:[\/.?-]|$)/i],
  ["docs", /\/(?:docs\/api|api-docs|swagger|openapi|redoc)(?:[\/.?-]|$)/i],
];

/** 사이트맵의 주소(같은 사이트만). 묶음이면 첫 하위 사이트맵 하나만 더 연다 */
export async function sitemapUrls(get: Get, origin: string, ua: string): Promise<string[]> {
  const host = new URL(origin).hostname.replace(/^www\./, "");
  const same = (u: string) => {
    try {
      const x = new URL(u);
      return x.protocol === "https:" && x.hostname.replace(/^www\./, "") === host;
    } catch {
      return false;
    }
  };
  const robots = await readText(get, `${origin}/robots.txt`, { ua, max: 100_000 });
  const listed = [...(robots?.text ?? "").matchAll(/^\s*sitemap\s*:\s*(\S+)/gim)].map((m) => m[1]!).filter(same);
  const locs = async (u: string) => {
    const r = await readText(get, u, { ua, max: 2_000_000 });
    if (!r || r.status !== 200) return { index: false, urls: [] as string[] };
    const urls = [...r.text.matchAll(/<loc>\s*([\s\S]*?)\s*<\/loc>/gi)].map((m) => m[1]!.trim().replace(/&amp;/g, "&"));
    return { index: /<sitemapindex\b/i.test(r.text), urls };
  };
  let got = await locs(listed[0] ?? `${origin}/sitemap.xml`);
  if (got.index) {
    const child = got.urls.find(same);
    got = child ? await locs(child) : { index: false, urls: [] };
  }
  return [...new Set(got.urls.filter(same))];
}

export async function runScrapeDeep(url: string, o: { get: Get; ua: string; allowed: boolean; now?: () => number }): Promise<DeepScrapeItem[]> {
  if (!o.allowed) return [
    { key: "copy", state: "na", facts: { locked: true } },
    { key: "gather", state: "na", facts: { locked: true } },
  ];
  const now = o.now ?? (() => Date.now());
  const urls = await sitemapUrls(o.get, new URL(url).origin, o.ua);
  if (!urls.length) return [
    { key: "copy", state: "na", facts: { noList: true } },
    { key: "gather", state: "na", facts: { noList: true } },
  ];
  // 한꺼번에 가져가기: 다섯 개씩 30페이지. 늦추거나 막은 응답(429, 503, 403, 사람 확인 화면)을 센다
  const pick = urls.slice(0, COPY_PAGES);
  const start = now();
  const bodies: string[] = [];
  let got = 0, slowed = 0;
  for (let i = 0; i < pick.length; i += COPY_AT_ONCE) {
    const rs = await Promise.all(pick.slice(i, i + COPY_AT_ONCE).map((u) => readText(o.get, u, { ua: o.ua, max: 500_000 })));
    for (const r of rs) {
      if (!r) continue;
      if (r.status === 429 || r.status === 503 || r.status === 403 || (r.headers.get("cf-mitigated") ?? "").toLowerCase() === "challenge") slowed++;
      else if (r.status === 200) {
        got++;
        bodies.push(r.text);
      }
    }
  }
  const ms = Math.max(1, now() - start);
  const minutes = got ? Math.max(1, Math.ceil(((urls.length / got) * ms) / 60_000)) : undefined;
  const copy: DeepScrapeItem<"copy"> = { key: "copy", state: slowed ? "ok" : "info", facts: { pages: urls.length, tried: pick.length, got, slowed, ms, ...(minutes ? { minutes } : {}) } };

  const emails = new Set(bodies.flatMap(plainEmails));
  // 한국어 주소(/요금)는 퍼센트 글자로 오니 풀어서 본다
  const path = (u: string) => { const p = new URL(u).pathname; try { return decodeURIComponent(p); } catch { return p; } };
  const kinds = KIND_PATH.filter(([, re]) => urls.some((u) => re.test(path(u)))).map(([k]) => k);
  const gather: DeepScrapeItem<"gather"> = { key: "gather", state: emails.size || kinds.length ? "info" : "ok", facts: { emails: emails.size, kinds, pages: got } };
  return [copy, gather];
}
