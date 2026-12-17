// 조사에 들어가는 보안 5가지(개편안 5-7의 ②, 12/16 대표 「준비 중인 것부터 개발」). 무료 점검의 6가지(security-check.ts)에 더해 11가지가 된다.
//   contact 보안 연락처 파일 · tls 오래된 암호화 방식 · files 숨겨야 할 파일 7종 · keys 공개된 코드 속 키 · admin 관리자 페이지
// files·keys·admin은 숨은 주소를 짐작해 열거나 남의 키를 찾는 일이라, 소유자 확인과 점검 동의가 모두 있을 때만 한다(allowed).
// 허락이 없으면 요청을 하나도 보내지 않고 「확인 못 함」(locked)으로 돌려준다. 정보통신망법 제48조.
// 찾은 값은 남기지 않는다: 키·비밀번호·파일 내용은 결과에 넣지 않고 종류와 주소만 적는다.
// 공격을 쏟아붓지 않는다: 한 번에 하나씩, 모두 합쳐 50번 안쪽. 판단할 수 없으면 na.

export type DeepKey = "contact" | "tls" | "files" | "keys" | "admin";
export const DEEP_KEYS: DeepKey[] = ["contact", "tls", "files", "keys", "admin"];

export type FileKind = "env" | "git" | "zip" | "sql" | "config" | "dsstore" | "wpconfig";
export type KeyKind = "stripe" | "openai" | "anthropic" | "aws" | "github" | "slack" | "sendgrid" | "resend" | "supabase" | "private";
/** closed 막혀 있음 · login 로그인 화면 · app 브라우저에서 그리는 화면이라 모름 · open 로그인 없이 열림 · dbtool DB 관리 화면이 보임 · look 사람이 봐야 함 · unread 못 읽음 */
export type AdminState = "closed" | "login" | "app" | "open" | "dbtool" | "look" | "unread";
export type OldTls = "1.0" | "1.1";

type Skip = { locked?: boolean; blocked?: boolean; notOpened?: boolean };
export type DeepFacts = {
  /** expired: 적어 둔 기한(Expires)이 지남 */
  contact: Skip & { url?: string; expired?: string; noContact?: boolean };
  tls: Skip & { old?: OldTls[]; unread?: boolean };
  files: Skip & { found?: { kind: FileKind; path: string }[]; read?: number; unread?: number };
  /** google: 브라우저용 Google 키의 수. 공개돼도 되는 키라 문제로 세지 않고 참고로만 알린다 */
  keys: Skip & { found?: { kind: KeyKind; file: string }[]; files?: number; unread?: number; google?: number };
  admin: Skip & { pages?: { path: string; state: AdminState }[] };
};
export type DeepItem<K extends DeepKey = DeepKey> = { key: K; state: "ok" | "no" | "na"; facts: DeepFacts[K] };

type Get = (url: string, init?: RequestInit) => Promise<Response>;
const TIMEOUT_MS = 8_000;
const FILE_BYTES = 4_096;
const PAGE_BYTES = 500_000;
const SCRIPT_BYTES = 5_000_000;
const MAX_SCRIPTS = 25;

type Read = { status: number; location: string | null; type: string; text: string; challenge: boolean } | null;

/** 앞부분만 읽는다. 바이트를 그대로 비교할 수 있게 latin1로 푼다(글은 utf8 = true) */
async function read(get: Get, url: string, o: { ua: string; max: number; utf8?: boolean; range?: boolean; accept?: string }): Promise<Read> {
  try {
    const res = await get(url, {
      headers: { "User-Agent": o.ua, Accept: o.accept ?? "*/*", ...(o.range ? { Range: `bytes=0-${o.max - 1}` } : {}) },
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const chunks: Uint8Array[] = [];
    let size = 0;
    if (res.ok && res.body) {
      const reader = res.body.getReader();
      while (size < o.max) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        size += value.byteLength;
      }
      await reader.cancel().catch(() => {});
    } else await res.body?.cancel();
    const all = new Uint8Array(size);
    let at = 0;
    for (const c of chunks) {
      all.set(c, at);
      at += c.byteLength;
    }
    const cut = all.subarray(0, o.max);
    return {
      status: res.status,
      location: res.headers.get("location"),
      type: res.headers.get("content-type") ?? "",
      text: new TextDecoder(o.utf8 ? "utf-8" : "latin1").decode(cut),
      challenge: (res.headers.get("cf-mitigated") ?? "").toLowerCase() === "challenge",
    };
  } catch {
    return null;
  }
}

// ── 보안 연락처 파일(RFC 9116) ──
export function readContact(body: string, now: Date): { ok: boolean; expired?: string; noContact?: boolean } {
  if (!/^\s*Contact\s*:\s*\S/im.test(body)) return { ok: false, noContact: true };
  const until = /^\s*Expires\s*:\s*(\S+)/im.exec(body)?.[1];
  const at = until ? Date.parse(until) : Number.NaN;
  if (!Number.isNaN(at) && at < now.getTime()) return { ok: false, expired: new Date(at).toISOString().slice(0, 10) };
  return { ok: true };
}

async function checkContact(get: Get, origin: string, ua: string, now: Date): Promise<DeepItem<"contact">> {
  let unread = 0;
  for (const path of ["/.well-known/security.txt", "/security.txt"]) {
    const r = await read(get, origin + path, { ua, max: 20_000, utf8: true, accept: "text/plain" });
    if (!r || r.challenge || r.status === 403 || r.status === 429 || r.status >= 500) {
      unread++;
      continue;
    }
    // 없는 주소에 첫 화면을 보여 주는 사이트가 많아 html은 파일로 치지 않는다
    if (r.status !== 200 || /html/i.test(r.type) || /^\s*</.test(r.text)) continue;
    const c = readContact(r.text, now);
    return { key: "contact", state: c.ok ? "ok" : "no", facts: { url: origin + path, ...(c.expired ? { expired: c.expired } : {}), ...(c.noContact ? { noContact: true } : {}) } };
  }
  return unread === 2 ? { key: "contact", state: "na", facts: { blocked: true } } : { key: "contact", state: "no", facts: {} };
}

// ── 오래된 암호화 방식(TLS 1.0·1.1) ──
// 요즘 프로그램은 옛 방식으로 연결하는 기능을 꺼 두어서, 첫 인사(ClientHello)만 직접 만들어 보내고 서버의 대답을 본다.
// 연결을 맺거나 자료를 주고받지 않는다.
export type Hello = (host: string, bytes: Uint8Array) => Promise<Uint8Array | "reset" | null>;
const VERSION = { "1.0": 0x0301, "1.1": 0x0302, "1.2": 0x0303 } as const;

const u16 = (n: number) => [(n >> 8) & 255, n & 255];
const vec16 = (xs: number[]) => [...u16(xs.length), ...xs];

export function clientHello(host: string, version: keyof typeof VERSION): Uint8Array {
  const v = VERSION[version];
  const old = [0xc014, 0xc013, 0xc00a, 0xc009, 0x0035, 0x002f, 0x000a];
  const ciphers = version === "1.2" ? [0xc02f, 0xc030, 0xc02b, 0xc02c, 0xcca8, 0xcca9, 0x009c, 0x009d, ...old] : old;
  const name = [...new TextEncoder().encode(host)];
  const ext = (type: number, body: number[]) => [...u16(type), ...vec16(body)];
  const extensions = [
    ...ext(0x0000, vec16([0, ...vec16(name)])), // 어느 사이트인지(SNI)
    ...ext(0x000a, vec16([...u16(0x001d), ...u16(0x0017), ...u16(0x0018)])),
    ...ext(0x000b, [1, 0]),
    ...(version === "1.2" ? ext(0x000d, vec16([0x0403, 0x0804, 0x0401, 0x0503, 0x0805, 0x0501, 0x0806, 0x0601, 0x0201].flatMap(u16))) : []),
    ...ext(0xff01, [0]),
  ];
  const random = [...crypto.getRandomValues(new Uint8Array(32))];
  const body = [...u16(v), ...random, 0, ...vec16(ciphers.flatMap(u16)), 1, 0, ...vec16(extensions)];
  const handshake = [1, (body.length >> 16) & 255, ...u16(body.length & 0xffff), ...body];
  return new Uint8Array([22, ...u16(VERSION["1.0"]), ...vec16(handshake)]);
}

/** 서버의 대답: 받아들인 방식 / 거절(경고를 보내거나 끊음) / 알 수 없음 */
export function readServerHello(got: Uint8Array | "reset" | null): string | "refused" | null {
  if (got === "reset") return "refused";
  if (!got || got.length < 7) return null;
  if (got[0] === 21) return "refused";
  if (got[0] !== 22 || got[5] !== 2 || got.length < 11) return null;
  const v = (got[9]! << 8) | got[10]!;
  return { 0x0300: "ssl3", 0x0301: "1.0", 0x0302: "1.1", 0x0303: "1.2" }[v] ?? null;
}

async function checkTls(hello: Hello, host: string): Promise<DeepItem<"tls">> {
  const ask = async (v: keyof typeof VERSION) => readServerHello(await hello(host, clientHello(host, v)));
  const now = await ask("1.2"), v10 = await ask("1.0"), v11 = await ask("1.1");
  const old = ([["1.0", v10], ["1.1", v11]] as const).filter(([v, got]) => got === v).map(([v]) => v);
  if (old.length) return { key: "tls", state: "no", facts: { old } };
  // 요즘 방식에는 답하고 옛 방식은 거절해야 「막혀 있다」고 말한다. 요즘 방식도 거절하면 TLS 1.3만 쓰거나 우리를 막은 것이라 모른다
  if (now === "1.2" && v10 === "refused" && v11 === "refused") return { key: "tls", state: "ok", facts: {} };
  return { key: "tls", state: "na", facts: { unread: true } };
}

// ── 숨겨야 할 파일 7종 ──
// 열렸다는 것만으로 판단하지 않는다(없는 주소에 첫 화면을 보여 주는 사이트가 많음). 내용의 모양이 그 파일일 때만 「열림」.
const notPage = (t: string) => !/^\s*(<!doctype|<html|<head|<\?xml)/i.test(t);
const SECRET_FIELD = /"[^"]*(?:secret|passw(?:or)?d|private_?key|api_?key|access_?token)[^"]*"\s*:\s*"[^"]{8,}"/i;
export const FILES: { kind: FileKind; path: string; is: (text: string) => boolean }[] = [
  ...["/.env", "/.env.local", "/.env.production"].map((path) => ({ kind: "env" as const, path, is: (t: string) => notPage(t) && /^\s*(?:export\s+)?[A-Z][A-Z0-9_]{2,}\s*=\s*\S/m.test(t) })),
  { kind: "git", path: "/.git/HEAD", is: (t) => /^ref: refs\/|^[0-9a-f]{40}\s*$/.test(t) },
  { kind: "zip", path: "/backup.zip", is: (t) => t.startsWith("PK\x03\x04") },
  ...["/backup.sql", "/dump.sql"].map((path) => ({ kind: "sql" as const, path, is: (t: string) => notPage(t) && /\b(?:CREATE TABLE|INSERT INTO|DROP TABLE)\b|-- (?:MySQL|MariaDB|PostgreSQL)[^\n]*dump/i.test(t) })),
  { kind: "config", path: "/config.json", is: (t) => /^\s*[{[]/.test(t) && SECRET_FIELD.test(t) },
  { kind: "dsstore", path: "/.DS_Store", is: (t) => t.startsWith("\x00\x00\x00\x01Bud1") },
  { kind: "wpconfig", path: "/wp-config.php.bak", is: (t) => /DB_PASSWORD/.test(t) },
];
export const FILE_KINDS = [...new Set(FILES.map((f) => f.kind))];

async function checkFiles(get: Get, origin: string, ua: string): Promise<DeepItem<"files">> {
  const found: { kind: FileKind; path: string }[] = [];
  let unread = 0;
  for (const f of FILES) {
    const r = await read(get, origin + f.path, { ua, max: FILE_BYTES, range: true });
    if (!r || r.challenge || r.status === 429 || r.status >= 500) unread++;
    else if ((r.status === 200 || r.status === 206) && f.is(r.text)) found.push({ kind: f.kind, path: f.path });
  }
  const facts = { found, read: FILES.length - unread, unread };
  if (found.length) return { key: "files", state: "no", facts };
  // 하나라도 못 읽었으면 「모두 막혀 있다」고 말하지 않는다
  return { key: "files", state: unread ? "na" : "ok", facts: unread === FILES.length ? { blocked: true } : facts };
}

// ── 공개된 코드 속 키 ──
// 서버에만 있어야 하는 키의 모양만 찾는다. 브라우저에 공개하라고 만든 키(Stripe pk_, Supabase anon)는 세지 않는다.
const KEY_SHAPES: [KeyKind, RegExp][] = [
  ["stripe", /\b[sr]k_live_[A-Za-z0-9]{16,}/g],
  ["openai", /\bsk-(?:proj|svcacct|admin)-[A-Za-z0-9_-]{20,}|\bsk-[A-Za-z0-9]{20}T3BlbkFJ[A-Za-z0-9]{20}/g],
  ["anthropic", /\bsk-ant-(?:api|admin)\d{2}-[A-Za-z0-9_-]{20,}/g],
  ["aws", /\bAKIA[0-9A-Z]{16}\b/g],
  ["github", /\bgh[pousr]_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{50,}/g],
  ["slack", /\bxox[abprs]-[0-9A-Za-z-]{20,}/g],
  ["sendgrid", /\bSG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}/g],
  ["resend", /\bre_[A-Za-z0-9]{8}_[A-Za-z0-9]{20,}/g],
  ["supabase", /\bsb_secret_[A-Za-z0-9_-]{20,}/g],
  // 암호화 도구의 코드에는 머리말 글자만 들어 있기도 해서 뒤에 열쇠 내용이 이어질 때만
  ["private", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----(?:\\n|\\r|\s)*[A-Za-z0-9+/]{40,}/g],
];
const GOOGLE_KEY = /\bAIza[0-9A-Za-z_-]{35}/g;
const JWT = /\beyJ[A-Za-z0-9_-]{10,}\.(eyJ[A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{20,}/g;

const jwtRole = (payload: string): unknown => {
  try {
    return (JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as { role?: unknown }).role;
  } catch {
    return undefined;
  }
};

/** 글에서 찾은 키의 종류(값은 돌려주지 않는다) */
export function findKeys(text: string): { kinds: KeyKind[]; google: number } {
  const kinds = new Set<KeyKind>();
  for (const [kind, re] of KEY_SHAPES) for (const m of text.matchAll(re)) if (!/EXAMPLE|xxxx|0000000000|1234567890abcdef/i.test(m[0])) kinds.add(kind);
  for (const m of text.matchAll(JWT)) if (jwtRole(m[1]!) === "service_role") kinds.add("supabase");
  return { kinds: [...kinds], google: new Set([...text.matchAll(GOOGLE_KEY)].map((m) => m[0])).size };
}

/** 페이지가 불러오는 스크립트 중 이 사이트가 내보내는 것. 남의 사이트 스크립트에 든 키는 고객의 것이 아니다 */
export function ownScripts(doc: string, pageUrl: string): string[] {
  const host = new URL(pageUrl).hostname.replace(/^www\./, "");
  const out = new Set<string>();
  for (const tag of doc.match(/<(?:script|link)\b[^>]*>/gi) ?? []) {
    const link = /^<link/i.test(tag);
    if (link && !/\brel\s*=\s*["']?(?:modulepreload|preload)\b/i.test(tag)) continue;
    const src = (link ? /\bhref\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i : /\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i).exec(tag);
    const raw = src?.[1] ?? src?.[2] ?? src?.[3];
    if (!raw) continue;
    try {
      const u = new URL(raw.replace(/&amp;/g, "&"), pageUrl);
      u.hash = "";
      if (u.protocol !== "https:" || (link && !/\.m?js(?:$|\?)/i.test(u.pathname + u.search))) continue;
      const h = u.hostname.replace(/^www\./, "");
      if (h === host || h.endsWith(`.${host}`)) out.add(u.href);
    } catch {
      // 주소 모양이 아니면 건너뜀
    }
  }
  return [...out];
}

async function checkKeys(get: Get, page: { url: string; text: string }, ua: string): Promise<DeepItem<"keys">> {
  const found: { kind: KeyKind; file: string }[] = [];
  const add = (file: string, text: string) => {
    const r = findKeys(text);
    for (const kind of r.kinds) found.push({ kind, file });
    return r.google;
  };
  const home = new URL(page.url);
  let google = add(home.pathname, page.text), unread = 0;
  const all = ownScripts(page.text, page.url), list = all.slice(0, MAX_SCRIPTS);
  for (const href of list) {
    const r = await read(get, href, { ua, max: SCRIPT_BYTES, utf8: true });
    if (!r || r.status !== 200) {
      unread++;
      continue;
    }
    const u = new URL(href);
    google += add(u.host === home.host ? u.pathname : u.host + u.pathname, r.text);
  }
  unread += all.length - list.length;
  const facts = { found, files: 1 + all.length - unread, unread, google };
  if (found.length) return { key: "keys", state: "no", facts };
  return { key: "keys", state: unread ? "na" : "ok", facts };
}

// ── 관리자 페이지 ──
export const ADMIN_PATHS = ["/admin", "/dashboard", "/phpmyadmin/", "/adminer.php"];
const LOGIN_WORDS = /log[\s-]?in|sign[\s-]?in|로그인|password|비밀번호/i;
const ADMIN_WORDS = /\badmin(?:istrator)?\b|dashboard|back\s?office|control panel|관리자|대시보드|관리 화면/i;
const titleOf = (t: string) => (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(t)?.[1] ?? "").replace(/\s+/g, " ").trim();
const heads = (t: string) => [titleOf(t), ...[...t.matchAll(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/gi)].map((m) => m[1]!.replace(/<[^>]+>/g, " "))].join(" ");
/** 같은 화면인지 비교할 모양. 요청마다 바뀌는 값(번호표, 해시, 주소)은 지운다 */
const shape = (t: string) =>
  t
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/\b(?:nonce|content|value|href|action|data-[\w-]+)\s*=\s*(?:"[^"]*"|'[^']*')/gi, "")
    .replace(/\s+/g, " ")
    .slice(0, 20_000);

export function judgeAdmin(r: Read, path: string, others: string[]): AdminState {
  if (!r || r.challenge || r.status === 429 || r.status >= 500) return "unread";
  if (r.status !== 200) return "closed"; // 401·403·404, 다른 곳으로 보냄
  const t = r.text;
  if (/phpMyAdmin|Adminer/i.test(titleOf(t))) return "dbtool";
  // 없는 주소와 똑같은 화면이면 브라우저에서 그리는 앱이다. 로그인이 필요한지 밖에서는 알 수 없다
  if (others.includes(shape(t))) return "app";
  if (/<input\b[^>]*type\s*=\s*["']?password/i.test(t) || LOGIN_WORDS.test(heads(t))) return "login";
  if (/<form\b[^>]*action\s*=\s*["'][^"']*(?:login|signin|auth)/i.test(t)) return "login";
  return ADMIN_WORDS.test(heads(t)) && path !== "/phpmyadmin/" ? "open" : "look";
}

async function checkAdmin(get: Get, page: { url: string; text: string }, ua: string, extra: string[]): Promise<DeepItem<"admin">> {
  const { origin } = new URL(page.url);
  const open = async (path: string): Promise<Read> => {
    let cur = origin + path;
    for (let hop = 0; hop < 3; hop++) {
      const r = await read(get, cur, { ua, max: PAGE_BYTES, utf8: true, accept: "text/html" });
      if (!r || r.status < 300 || r.status >= 400 || !r.location) return r;
      const next = new URL(r.location, cur);
      // 끝에 /를 붙이거나 www를 붙이는 정도만 따라간다. 로그인 화면이나 첫 화면으로 보내면 막혀 있는 것
      const same = (u: string) => new URL(u).pathname.replace(/\/+$/, "").toLowerCase();
      if (next.protocol !== "https:" || next.hostname.replace(/^www\./, "") !== new URL(cur).hostname.replace(/^www\./, "") || !same(next.href).endsWith(same(cur))) return r;
      cur = next.href;
    }
    return null;
  };
  const none = await open(`/makerindex-check-${Math.random().toString(36).slice(2, 10)}`);
  const others = [shape(page.text), ...(none && none.status === 200 ? [shape(none.text)] : [])];
  const pages: { path: string; state: AdminState }[] = [];
  for (const path of [...new Set([...ADMIN_PATHS, ...extra])]) pages.push({ path, state: judgeAdmin(await open(path), path, others) });
  const has = (...s: AdminState[]) => pages.some((p) => s.includes(p.state));
  return { key: "admin", state: has("open", "dbtool") ? "no" : has("app", "look", "unread") ? "na" : "ok", facts: pages.every((p) => p.state === "unread") ? { blocked: true } : { pages } };
}

/**
 * 조사용 보안 5가지. allowed는 「소유자 확인을 마쳤고 점검에 동의했다」는 뜻이며 부르는 쪽이 확인해서 넘긴다.
 * adminPaths: 고객이 알려 준 관리자 주소(있으면 함께 본다)
 */
export async function runDeepCheck(url: string, o: { get: Get; hello: Hello; ua: string; allowed: boolean; adminPaths?: string[]; now?: Date }): Promise<DeepItem[]> {
  const { origin, hostname } = new URL(url);
  const [contact, tls] = await Promise.all([checkContact(o.get, origin, o.ua, o.now ?? new Date()), checkTls(o.hello, hostname)]);
  const skip = (facts: Skip): DeepItem[] => (["files", "keys", "admin"] as const).map((key) => ({ key, state: "na", facts }) as DeepItem);
  if (!o.allowed) return [contact, tls, ...skip({ locked: true })];

  // 첫 화면: 코드 속 키와 관리자 페이지 비교에 쓴다. 다른 사이트로 넘어가면 확인받은 사이트가 아니므로 멈춘다
  let cur = url, page: Read = null;
  for (let hop = 0; hop < 4; hop++) {
    page = await read(o.get, cur, { ua: o.ua, max: PAGE_BYTES, utf8: true, accept: "text/html" });
    if (!page || page.status < 300 || page.status >= 400 || !page.location) break;
    const next = new URL(page.location, cur);
    if (next.protocol !== "https:" || next.hostname.replace(/^www\./, "") !== hostname.replace(/^www\./, "")) return [contact, tls, ...skip({ notOpened: true })];
    cur = next.href;
  }
  if (!page || page.status !== 200 || page.challenge) return [contact, tls, ...skip(page?.challenge || page?.status === 403 || page?.status === 429 ? { blocked: true } : { notOpened: true })];
  const home = { url: cur, text: page.text };
  const base = new URL(cur).origin;
  return [contact, tls, await checkFiles(o.get, base, o.ua), await checkKeys(o.get, home, o.ua), await checkAdmin(o.get, home, o.ua, o.adminPaths ?? [])];
}
