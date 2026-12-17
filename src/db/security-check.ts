// 무료 점검의 보안 6가지(12/16 대표 확정, 개편안 5-7). 누구나 밖에서 볼 수 있는 설정만 본다:
// 첫 화면의 응답 헤더, http로 한 번 열어 보기, 공개 DNS 기록. 숨은 주소를 짐작해 열거나 약점을 찔러 보지 않는다
// (그런 항목은 조사에서 소유자를 확인한 뒤에만). 페이지 점검과 마찬가지로 주소와 결과는 저장하지 않는다.
// 판단할 수 없으면 「확인 못 함」(na). 통과가 안전하다는 뜻은 아니다(화면에 밝힘).

export type SecurityKey = "https" | "cert" | "hsts" | "csp" | "nosniff" | "mail";
export const SECURITY_KEYS: SecurityKey[] = ["https", "cert", "hsts", "csp", "nosniff", "mail"];

/** CSP가 스크립트를 어떻게 다루나: 막음 / 끼워 넣은 스크립트를 허락 / 아무 사이트나 허락 / 스크립트 규칙 없음 */
export type ScriptRule = "strict" | "inline" | "wide" | "none";
export type SpfState = "ok" | "missing" | "many" | "open";
export type DmarcState = "ok" | "missing" | "many" | "watch";

type Skip = { platform?: boolean; notOpened?: boolean };
export type SecurityFacts = {
  /** closed: http로는 연결되지 않음(https로만 열림). own: 우리 주소라 밖에서처럼 열어 볼 수 없음 */
  https: Skip & { closed?: boolean; own?: boolean; timeout?: boolean; status?: number };
  cert: Skip & { status?: number };
  /** days: 설정한 기간. tld: 브라우저가 처음부터 https로만 여는 주소 끝자리(.dev 등) */
  hsts: Skip & { days?: number; off?: boolean; tld?: string };
  csp: Skip & { have?: boolean; watching?: boolean; script?: ScriptRule; framed?: boolean };
  nosniff: Skip;
  /** hosted: 호스팅 회사가 준 주소라 메일 기록을 바꿀 수 없음 */
  mail: Skip & { domain?: string; hosted?: boolean; unread?: boolean; spf?: SpfState; dmarc?: DmarcState };
};
export type SecurityItem<K extends SecurityKey = SecurityKey> = { key: K; state: "ok" | "no" | "na"; facts: SecurityFacts[K] };

type Get = (url: string, init?: RequestInit) => Promise<Response>;

/** Cloudflare가 대신 돌려주는 번호: 인증서가 잘못됨(526)·암호화 연결을 맺지 못함(525) */
export const CERT_STATUS = new Set([525, 526]);
/** 서버에 닿지 못함: 거절(521)·시간 초과(522)·길 없음(523)·주소 없음(530) */
export const UNREACHED_STATUS = new Set([521, 522, 523, 530]);

// ── http로 열어 보기 ──
export type HttpProbe = { to: "https" } | { closed: true } | { timeout: true } | { status: number };

const publicName = (u: URL) => {
  const host = u.hostname.toLowerCase();
  return host.includes(".") && !/^[\d.]+$/.test(host) && !host.includes(":") && !host.endsWith(".localhost") && !u.port;
};

/** 같은 주소를 http로 열고 https로 보내는지 본다. 공개 도메인 이름이 아닌 곳으로는 따라가지 않는다 */
export async function probeHttp(fetcher: Get, url: string, ua: string, timeout = 5_000): Promise<HttpProbe> {
  const first = new URL(url);
  let cur = new URL(`http://${first.hostname}${first.pathname}${first.search}`);
  try {
    for (let hop = 0; hop < 4; hop++) {
      const res = await fetcher(cur.href, { headers: { "User-Agent": ua, Accept: "text/html" }, redirect: "manual", signal: AbortSignal.timeout(timeout) });
      await res.body?.cancel();
      const loc = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && loc) {
        const next = new URL(loc, cur);
        if (next.protocol === "https:") return { to: "https" };
        if (next.protocol !== "http:" || !publicName(next)) return { status: res.status };
        cur = next;
        continue;
      }
      return UNREACHED_STATUS.has(res.status) ? { closed: true } : { status: res.status };
    }
    return { status: 310 };
  } catch (e) {
    return e instanceof Error && /timeout|abort/i.test(`${e.name} ${e.message}`) ? { timeout: true } : { closed: true };
  }
}

// ── 응답 헤더 ──
/** 이 끝자리의 주소는 브라우저가 처음부터 https로만 연다(hstspreload.org에서 2026-12-16 확인) */
const HTTPS_ONLY_TLDS = new Set(["dev", "app", "page", "new", "day"]);

export function hstsDays(header: string | null): number | null {
  const m = /max-age\s*=\s*"?(\d+)/i.exec(header ?? "");
  return m ? Math.floor(Number(m[1]) / 86_400) : null;
}

/** 규칙 하나가 스크립트를 얼마나 막는지 */
function scriptRule(policy: Map<string, string[]>): ScriptRule {
  const src = policy.get("script-src") ?? policy.get("default-src");
  if (!src) return "none";
  const keyed = src.some((s) => /^'(nonce-|sha(256|384|512)-)/.test(s));
  const dynamic = src.includes("'strict-dynamic'") && keyed;
  if (src.includes("'unsafe-inline'") && !keyed) return "inline";
  if (!dynamic && src.some((s) => s === "*" || s === "http:" || s === "https:" || s === "data:")) return "wide";
  return "strict";
}

const RANK: Record<ScriptRule, number> = { none: 0, wide: 1, inline: 2, strict: 3 };

/** CSP 읽기. 규칙이 여럿이면 브라우저가 모두 지키므로 가장 강한 것으로 본다 */
export function readCsp(values: string[]): { script: ScriptRule; framed: boolean } | null {
  const policies = values
    .flatMap((v) => v.split(","))
    .map((p) => {
      const map = new Map<string, string[]>();
      for (const d of p.split(";")) {
        const [name, ...src] = d.trim().toLowerCase().split(/\s+/);
        if (name && !map.has(name)) map.set(name, src);
      }
      return map;
    })
    .filter((m) => m.size);
  if (!policies.length) return null;
  const script = policies.map(scriptRule).reduce((a, b) => (RANK[b] > RANK[a] ? b : a));
  const framed = policies.some((m) => m.has("frame-ancestors") && !m.get("frame-ancestors")!.includes("*"));
  return { script, framed };
}

/** 페이지 안에 적은 CSP(<meta http-equiv>). 끼워 넣기 방지는 여기서 정할 수 없다 */
export function metaCsp(head: string): string[] {
  const out: string[] = [];
  for (const tag of head.match(/<meta\b[^>]*>/gi) ?? []) {
    if (!/\bhttp-equiv\s*=\s*["']?content-security-policy["'\s>]/i.test(tag)) continue;
    const v = (/\bcontent\s*=\s*"([^"]*)"/i.exec(tag) ?? /\bcontent\s*=\s*'([^']*)'/i.exec(tag))?.[1];
    if (v) out.push(v.replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"'));
  }
  return out;
}

// ── 메일 사칭 방지(공개 DNS 기록) ──
/** 호스팅 회사가 나눠 주는 주소. 만든 사람이 메일 기록을 바꿀 수 없다 */
const HOSTED = [
  "vercel.app", "netlify.app", "pages.dev", "workers.dev", "github.io", "gitlab.io", "web.app", "firebaseapp.com", "run.app", "appspot.com", "herokuapp.com", "onrender.com", "fly.dev", "railway.app", "deno.dev", "surge.sh", "glitch.me",
  "replit.app", "repl.co", "lovable.app", "lovableproject.com", "bolt.host", "base44.app", "v0.app", "framer.app", "framer.website", "webflow.io", "wixsite.com", "squarespace.com", "myshopify.com", "notion.site", "carrd.co", "super.site", "softr.app", "bubbleapps.io",
  "streamlit.app", "hf.space", "azurewebsites.net", "azurestaticapps.net", "cloudfront.net", "amazonaws.com", "amplifyapp.com", "blogspot.com", "tistory.com", "wordpress.com", "substack.com", "medium.com", "ghost.io", "gitbook.io", "readthedocs.io", "imweb.me", "oopy.io", "cafe24.com",
];
export const isHosted = (host: string) => HOSTED.some((h) => host === h || host.endsWith(`.${h}`));

type DnsAnswer = { name: string; type: number; data: string };
export type Dns = (name: string, type: "TXT" | "SOA") => Promise<DnsAnswer[] | null>;

/** Cloudflare의 공개 DNS 조회. 읽지 못하면 null, 기록이 없으면 [] */
export const dnsOver =
  (fetcher: Get): Dns =>
  async (name, type) => {
    try {
      const res = await fetcher(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`, { headers: { Accept: "application/dns-json" }, signal: AbortSignal.timeout(4_000) });
      if (!res.ok) return null;
      const body = (await res.json()) as { Status?: number; Answer?: Partial<DnsAnswer>[] };
      // 0: 정상, 3: 그런 이름 없음
      if (body.Status !== 0 && body.Status !== 3) return null;
      return (body.Answer ?? []).map((a) => ({ name: String(a.name ?? "").toLowerCase().replace(/\.$/, ""), type: Number(a.type), data: String(a.data ?? "") }));
    } catch {
      return null;
    }
  };

/** 메일 주소에 쓰는 도메인(app.example.com → example.com). 위로 올라가며 DNS 관리가 시작되는 이름을 찾는다 */
export async function mailDomain(dns: Dns, host: string): Promise<string | null> {
  const labels = host.toLowerCase().replace(/^www\./, "").split(".");
  for (let i = 0; i < Math.min(labels.length - 1, 4); i++) {
    const name = labels.slice(i).join(".");
    const got = await dns(name, "SOA");
    if (!got) return null;
    if (got.some((a) => a.type === 6 && a.name === name)) return name;
  }
  return null;
}

// TXT 값은 "조각" "조각"처럼 나뉘어 올 수 있어 이어 붙인다
const texts = (xs: DnsAnswer[]) => xs.filter((a) => a.type === 16).map((a) => a.data.replace(/"\s*"/g, "").replace(/^"|"$/g, "").trim());

export function spfState(records: string[]): SpfState {
  const spf = records.filter((v) => /^v=spf1(\s|$)/i.test(v));
  if (!spf.length) return "missing";
  if (spf.length > 1) return "many";
  return /\s\+?all(\s|$)/i.test(spf[0]!) ? "open" : "ok";
}
export function dmarcState(records: string[]): DmarcState {
  const d = records.filter((v) => /^v\s*=\s*DMARC1\s*(;|$)/i.test(v));
  if (!d.length) return "missing";
  if (d.length > 1) return "many";
  return /;\s*p\s*=\s*(quarantine|reject)\b/i.test(d[0]!) ? "ok" : "watch";
}

export async function checkMail(dns: Dns, host: string): Promise<SecurityItem<"mail">> {
  if (isHosted(host)) return { key: "mail", state: "na", facts: { hosted: true } };
  const domain = await mailDomain(dns, host);
  if (!domain) return { key: "mail", state: "na", facts: { unread: true } };
  const [a, b] = await Promise.all([dns(domain, "TXT"), dns(`_dmarc.${domain}`, "TXT")]);
  if (!a || !b) return { key: "mail", state: "na", facts: { domain, unread: true } };
  const spf = spfState(texts(a));
  let dmarc = dmarcState(texts(b));
  // DMARC는 위 도메인의 기록도 이어받는다(app.example.com에 없으면 example.com)
  const up = domain.split(".").slice(1);
  if (dmarc === "missing" && up.length > 1) dmarc = dmarcState(texts((await dns(`_dmarc.${up.join(".")}`, "TXT")) ?? []));
  return { key: "mail", state: spf === "ok" && dmarc === "ok" ? "ok" : "no", facts: { domain, spf, dmarc } };
}

// ── 모아서 판단 ──
/** 첫 화면을 연 결과. page가 null이면 연결하지 못함 */
export type SecurityPage = { status: number; url: string; headers: Headers; head: string; challenge: boolean } | null;

export function judgeSecurity(o: { page: SecurityPage; http: HttpProbe | "own"; mail: SecurityItem<"mail">; platform: boolean }): SecurityItem[] {
  if (o.platform) return SECURITY_KEYS.map((key) => ({ key, state: "na", facts: { platform: true } }) as SecurityItem);
  const { page, http } = o;
  const reached = page !== null && !CERT_STATUS.has(page.status) && !UNREACHED_STATUS.has(page.status);
  // 오류 화면이나 사람 확인 화면의 헤더는 이 페이지의 것이 아니다
  const opened = reached && page!.status >= 200 && page!.status < 300 && !page!.challenge;

  const https: SecurityItem<"https"> =
    http === "own"
      ? { key: "https", state: "na", facts: { own: true } }
      : "to" in http
        ? { key: "https", state: "ok", facts: {} }
        : "closed" in http
          ? reached
            ? { key: "https", state: "ok", facts: { closed: true } }
            : { key: "https", state: "na", facts: { notOpened: true } }
          : "timeout" in http
            ? { key: "https", state: "na", facts: { timeout: true } }
            : http.status >= 200 && http.status < 300
              ? { key: "https", state: "no", facts: { status: http.status } }
              : { key: "https", state: "na", facts: { status: http.status } };

  const cert: SecurityItem<"cert"> = page && CERT_STATUS.has(page.status) ? { key: "cert", state: "no", facts: { status: page.status } } : reached ? { key: "cert", state: "ok", facts: {} } : { key: "cert", state: "na", facts: { notOpened: true } };

  let hsts: SecurityItem<"hsts"> = { key: "hsts", state: "na", facts: { notOpened: true } };
  let csp: SecurityItem<"csp"> = { key: "csp", state: "na", facts: { notOpened: true } };
  let nosniff: SecurityItem<"nosniff"> = { key: "nosniff", state: "na", facts: { notOpened: true } };
  if (opened) {
    const h = page!.headers;
    const value = h.get("strict-transport-security");
    const days = hstsDays(value);
    const tld = new URL(page!.url).hostname.split(".").pop()!.toLowerCase();
    hsts =
      days !== null && Number(/max-age\s*=\s*"?(\d+)/i.exec(value!)![1]) > 0
        ? { key: "hsts", state: "ok", facts: { days } }
        : HTTPS_ONLY_TLDS.has(tld)
          ? { key: "hsts", state: "ok", facts: { tld } }
          : { key: "hsts", state: "no", facts: days === null ? {} : { off: true } };

    const header = h.get("content-security-policy");
    const rule = readCsp([...(header ? [header] : []), ...metaCsp(page!.head)]);
    const framed = (header ? (readCsp([header])?.framed ?? false) : false) || /\b(deny|sameorigin)\b/i.test(h.get("x-frame-options") ?? "");
    csp = rule
      ? { key: "csp", state: rule.script === "strict" ? "ok" : "no", facts: { have: true, script: rule.script, framed } }
      : { key: "csp", state: "no", facts: { have: false, framed, ...(h.get("content-security-policy-report-only") ? { watching: true } : {}) } };
    nosniff = { key: "nosniff", state: /\bnosniff\b/i.test(h.get("x-content-type-options") ?? "") ? "ok" : "no", facts: {} };
  }
  return [https, cert, hsts, csp, nosniff, o.mail];
}

/** 보안 연락처 파일(RFC 9116). Contact 줄이 있어야 인정한다. 참고로만 쓰고 개수에 안 넣는다 */
export const isSecurityTxt = (type: string, body: string) => !/html/i.test(type) && /^\s*Contact\s*:\s*\S/im.test(body);
