// 무료 점검의 AI 답(개편안 5-7 · 할 일 55 ⑤): 질문 초안, 사람 확인, 한 사이트 30일에 한 번, 한 달 비용 상한, 30일 보관.
// 화면(브라우저)이 「다음 답」을 여러 번 부르고, 부를 때마다 답 하나를 받아 저장한다. 화면을 닫아도 결과 주소로 돌아오면 이어서 받는다.
// 켜는 법: wrangler.toml의 FREE_ASK = "1"과 아래 비밀값이 모두 있어야 한다. 하나라도 없으면 지금의 무료 점검 그대로다.
import type { Env } from "../env";
import type { Lang } from "../i18n";
import { randomToken, sha256Hex } from "../lib/crypto";
import { ASK_AIS, AskError, type AiReply, askAi, worstUsd } from "../lib/ask-ai";
import { mentions, nameFinder } from "../lib/mention";
import { FREE_CHECK } from "../lib/plans";
import { type AiBinding, JUDGE_MODELS } from "../lib/review";
import { hasBatchim } from "../views/tool-answer";
import type { FindCheckResult } from "./find-check";
import { PLATFORM_HOSTS } from "./find-check";
import { isLocal } from "../lib/local";
import { FREE_DRAFT } from "../data/question-drafts";
import { KEEP_DAYS } from "./keep";
import { takeQuota } from "./publish";
import { senderKeyFor } from "./reports";
import { type Dns, isHosted, mailDomain } from "./security-check";

export const SITE_DAYS = 30;
/** 한 달 상한 50달러. 한 번 물을 때 미리 잡아 두는 값은 모든 답을 가장 비싸게, 두 번씩 물었을 때의 값(약 0.39달러, 실제 평균은 약 0.11달러) */
export const MONTH_MICRO = 50_000_000;
const worstMicro = (ai: string) => Math.round(worstUsd(ai) * 1e6);
/** 같은 곳에서 하루에 물을 수 있는 횟수 */
export const ASKS_PER_DAY = 3;
export const NAME_MAX = 60;
export const Q_MIN = 6;
export const Q_MAX = 160;
/** 이름을 넣지 않은 질문 수. 여기에 이름을 넣은 질문 하나를 더 묻는다 */
export const OPEN_QUESTIONS = FREE_CHECK.questions - 1;
const TRIES = 2;
export const HOLD_MICRO = ASK_AIS.reduce((s, ai) => s + worstMicro(ai), 0) * FREE_CHECK.questions * TRIES;
const STALE_MS = 120_000;
/** 시작만 하고 이 시간 동안 답을 더 받지 않으면 끝난 것으로 보고 잡아 둔 돈을 돌려놓는다 */
const LEFT_MS = 60 * 60_000;
const SEAL_MS = 2 * 60 * 60_000;

/** 물어볼 준비가 됐나. "fake"는 내 PC(localhost)에서 화면을 볼 때만 쓰는 지어낸 답 */
export const askFake = (env: Env) => env.FREE_ASK === "fake" && isLocal(env);
export const askReady = (env: Env): boolean =>
  !!(env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY) && (askFake(env) || (env.FREE_ASK === "1" && !!(env.OPENAI_API_KEY && env.ANTHROPIC_API_KEY && env.GEMINI_API_KEY)));

const plus = (iso: string, days: number) => new Date(Date.parse(iso) + days * 864e5).toISOString();
const line = (v: unknown, max: number) => (typeof v === "string" ? [...v.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, " ").replace(/\s+/g, " ").trim()].slice(0, max).join("") : "");

/** 이름을 넣은 질문 */
export const aboutQuestion = (lang: Lang, name: string) => (lang === "ko" ? `${name}${hasBatchim(name) ? "은" : "는"} 어떤 서비스야?` : `What is ${name}?`);

/** GitHub, npm, 앱 스토어처럼 여러 서비스가 함께 쓰는 사이트: 그 안의 한 서비스를 가리키는 이름과 세는 열쇠 */
const REPO_HOSTS = new Set(["github.com", "gitlab.com", "codeberg.org", "bitbucket.org", "npmjs.com", "pypi.org", "huggingface.co", "producthunt.com"]);
export function sharedHost(url: string): { key: string; name: string } | null {
  const u = new URL(url), host = u.hostname.toLowerCase().replace(/^www\./, "");
  if (!PLATFORM_HOSTS.has(host)) return null;
  const segs = u.pathname.split("/").filter(Boolean);
  if (!REPO_HOSTS.has(host)) {
    // 앱 스토어: 앱 번호만 센다(뒤에 다른 말을 붙여도 같은 앱)
    const addon = segs.indexOf("addon");
    const id = u.searchParams.get("id") ?? u.searchParams.get("itemName") ?? segs.find((s) => /^(id\d+|[a-p]{32})$/.test(s)) ?? (addon >= 0 ? segs[addon + 1] : undefined) ?? segs.join("/");
    return { key: `${host}/${id}`.toLowerCase(), name: "" };
  }
  const item = segs.slice(0, host === "npmjs.com" && segs[1]?.startsWith("@") ? 3 : 2);
  return { key: [host, ...item].join("/").toLowerCase(), name: item.slice(1).join("/") };
}

// ── 질문 초안 ──
/** 페이지 제목에서 서비스 이름 짐작. 주소와 같은 조각 → og:site_name → 가장 짧은 앞뒤 조각 */
export function guessName(url: string, title: string, siteName = ""): string {
  const flat = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const label = flat(new URL(url).hostname.replace(/^www\./, "").split(".")[0] ?? "");
  const parts = title.split(/\s+[-|·•–—]\s+|\s*[|｜]\s*|:\s+/).map((s) => s.trim()).filter(Boolean);
  const shared = sharedHost(url);
  if (shared) return line(shared.name || parts[0], NAME_MAX);
  const same = [siteName, ...parts].find((s) => s && flat(s) === label);
  const ends = [parts[0], parts[parts.length - 1]].filter((s): s is string => !!s).sort((a, b) => a.length - b.length);
  return line(same || siteName || ends[0] || label, NAME_MAX);
}

/** Workers AI의 답에서 JSON을 꺼낸다 */
function readJson(raw: unknown): Record<string, unknown> | null {
  const r = raw && typeof raw === "object" ? (raw as { response?: unknown }).response : raw;
  if (r && typeof r === "object") return r as Record<string, unknown>;
  const m = /\{[\s\S]*\}/.exec(typeof r === "string" ? r : "");
  try {
    return m ? (JSON.parse(m[0]) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function think(ai: AiBinding, system: string, data: string, max: number, wait = 12_000): Promise<Record<string, unknown> | null> {
  const late = new Promise<null>((done) => setTimeout(() => done(null), wait));
  const run = ai
    .run(JUDGE_MODELS[0], { messages: [{ role: "system", content: system }, { role: "user", content: data }], max_tokens: max, temperature: 0.3 })
    .then(readJson)
    .catch(() => null);
  return Promise.race([run, late]);
}

/** 질문 하나가 물어도 되는 모양인지. 이름이 들어 있으면 AI가 먼저 말하는지 알 수 없다 */
export function questionProblem(q: string, name: string, host: string): "short" | "name" | null {
  if ([...q].length < Q_MIN) return "short";
  return mentions(q, name, host) ? "name" : null;
}

/** 페이지를 읽고 쓴 질문 3개. AI를 쓸 수 없거나 모양이 어긋난 자리는 빈칸으로 두고 고객이 쓴다 */
export async function draftQuestions(ai: AiBinding | undefined, o: { lang: Lang; name: string; url: string; title: string; desc: string; text: string }): Promise<string[]> {
  const blank = Array<string>(OPEN_QUESTIONS).fill("");
  if (!ai || !(o.desc || o.text)) return blank;
  const j = await think(ai, FREE_DRAFT[o.lang], `<page>\nname: ${o.name}\ntitle: ${o.title}\ndescription: ${o.desc.slice(0, 400)}\ntext: ${o.text.slice(0, 1800)}\n</page>`, 400);
  const host = new URL(o.url).hostname;
  const qs = (Array.isArray(j?.questions) ? j.questions : [])
    .map((q) => line(q, Q_MAX + 1))
    .filter((q, i, all) => [...q].length <= Q_MAX && !questionProblem(q, o.name, host) && !/https?:|<|>/.test(q) && all.indexOf(q) === i && (o.lang === "ko") === /[가-힣]/.test(q));
  return blank.map((_, i) => qs[i] ?? "");
}

// ── 점검 결과를 화면에 실어 보냈다가 그대로 돌려받기 ──
// 물어보지 않은 사람의 점검 결과는 저장하지 않으려고, 결과를 화면에 실어 보내고 우리가 만든 것인지 서명으로 확인한다.
export type Sealed = { result: FindCheckResult; site: string; at: number };
const b64 = (b: Uint8Array) => btoa(Array.from(b, (x) => String.fromCharCode(x)).join(""));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const sealKey = (secret: string) => crypto.subtle.importKey("raw", new TextEncoder().encode(`free-check-seal:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);

export async function seal(env: Env, v: Sealed): Promise<string> {
  const body = b64(new TextEncoder().encode(JSON.stringify(v)));
  return `${body}.${b64(new Uint8Array(await crypto.subtle.sign("HMAC", await sealKey(env.TURNSTILE_SECRET_KEY!), new TextEncoder().encode(body))))}`;
}
export async function unseal(env: Env, s: unknown, now = Date.now()): Promise<Sealed | null> {
  if (typeof s !== "string" || s.length > 200_000) return null;
  const [body, sign] = s.split(".");
  try {
    if (!body || !sign || !(await crypto.subtle.verify("HMAC", await sealKey(env.TURNSTILE_SECRET_KEY!), unb64(sign), new TextEncoder().encode(body)))) return null;
    const v = JSON.parse(new TextDecoder().decode(unb64(body))) as Sealed;
    return now - v.at < SEAL_MS ? v : null;
  } catch {
    return null;
  }
}

/** 30일에 한 번을 세는 이름: 같은 도메인은 하나로, 호스팅 회사가 준 주소와 GitHub 같은 곳은 그 주소마다 */
export async function siteKey(dns: Dns, url: string): Promise<string> {
  const shared = sharedHost(url);
  if (shared) return shared.key;
  const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  if (isHosted(host)) return host;
  // 앞에 아무 말이나 붙여 새 사이트인 척하지 못하게 뒤의 네 마디부터 찾고, 찾지 못하면 마지막 두 마디(co.kr 같은 곳은 세 마디)로 센다
  const parts = host.split(".").slice(-4), [second = "", top = ""] = parts.slice(-2);
  return (await mailDomain(dns, parts.join("."))) ?? parts.slice(top.length === 2 && second.length <= 3 ? -3 : -2).join(".");
}
/** 답과 질문에서 이 서비스로 볼 주소. github.com처럼 여럿이 쓰는 곳은 그 안의 주소까지 있어야 한다 */
export const ownAddress = (url: string) => sharedHost(url)?.key ?? new URL(url).hostname;

/** 사람 확인(Cloudflare Turnstile) */
export async function isPerson(env: Env, token: unknown, get: (url: string, init?: RequestInit) => Promise<Response> = (u, i) => fetch(u, i)): Promise<boolean> {
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  try {
    const res = await get("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: token }), signal: AbortSignal.timeout(8_000),
    });
    const r = (await res.json()) as { success?: boolean; hostname?: string };
    // 다른 사이트에서 받은 확인을 가져오지 못하게 한다(내 PC의 시험용 키는 사이트 이름이 다르다)
    return r.success === true && (isLocal(env) || r.hostname === new URL(env.PUBLIC_BASE_URL).hostname);
  } catch {
    return false;
  }
}

// ── 묻기 ──
export type AskStop = { why: "site"; again: string } | { why: "month"; again: string } | { why: "day" };
const month = (iso: string) => iso.slice(0, 7);
const nextMonth = (iso: string) => new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), 1)).toISOString();

/** 지금 물을 수 있나. 물을 수 없으면 언제부터인지 */
export async function askStop(db: D1Database, site: string, now = new Date()): Promise<AskStop | null> {
  const iso = now.toISOString();
  const last = await db.prepare("SELECT created_at FROM free_asks WHERE site = ? AND created_at > ? ORDER BY created_at DESC LIMIT 1").bind(site, plus(iso, -SITE_DAYS)).first<{ created_at: string }>();
  if (last) return { why: "site", again: plus(last.created_at, SITE_DAYS) };
  const full = async () => ((await db.prepare("SELECT micro FROM free_spend WHERE month = ?").bind(month(iso)).first<{ micro: number }>())?.micro ?? 0) + HOLD_MICRO > MONTH_MICRO;
  // 시작만 하고 떠난 사람 때문에 그달이 닫히지 않게, 닫기 전에 잡아 둔 돈을 돌려놓고 다시 본다
  return (await full()) && (await closeLeft(db, now), await full()) ? { why: "month", again: nextMonth(iso) } : null;
}
/** 묻다가 떠난 것을 끝낸다. 실제로 쓴 돈만 남긴다 */
export async function closeLeft(db: D1Database, now = new Date()): Promise<void> {
  const old = new Date(now.getTime() - LEFT_MS).toISOString();
  const { results } = await db.prepare("SELECT id, created_at FROM free_asks WHERE closing_at IS NULL AND created_at < ?1 AND NOT EXISTS (SELECT 1 FROM free_answers WHERE ask_id = free_asks.id AND started_at > ?1) LIMIT 200").bind(old).all<{ id: string; created_at: string }>();
  for (const a of results) {
    if (!(await db.prepare("UPDATE free_asks SET closing_at = ?1 WHERE id = ?2 AND closing_at IS NULL").bind(now.toISOString(), a.id).run()).meta.changes) continue;
    await db.prepare("UPDATE free_answers SET state = 'fail' WHERE ask_id = ? AND state = 'wait'").bind(a.id).run();
    const r = await db.prepare("SELECT COALESCE(SUM(micro), 0) AS used, SUM(state = 'ok') AS ok FROM free_answers WHERE ask_id = ?").bind(a.id).first<{ used: number; ok: number }>();
    await spend(db, month(a.created_at), (r?.used ?? 0) - HOLD_MICRO).run();
    await db.prepare("UPDATE free_asks SET done_at = ?, others = '[]', site = CASE WHEN ? THEN site ELSE '' END WHERE id = ?").bind(now.toISOString(), r?.ok ? 1 : 0, a.id).run();
  }
}

const spend = (db: D1Database, m: string, micro: number) => db.prepare("UPDATE free_spend SET micro = MAX(0, micro + ?) WHERE month = ?").bind(Math.round(micro), m);

/** 물어볼 자리를 만든다. 돌려주는 token은 결과 주소의 뒷부분이고 여기서만 알 수 있다 */
export async function startAsk(db: D1Database, o: { sealed: Sealed; lang: Lang; name: string; questions: string[]; ip?: string }, now = new Date()): Promise<{ token: string } | AskStop> {
  const iso = now.toISOString(), m = month(iso);
  const stop = await askStop(db, o.sealed.site, now);
  if (stop) return stop;
  if (!(await takeQuota(db, "repo_quota", "key", `ask:${await senderKeyFor(o.ip, iso.slice(0, 10))}`, ASKS_PER_DAY))) return { why: "day" };
  await db.prepare("INSERT OR IGNORE INTO free_spend (month) VALUES (?)").bind(m).run();
  const held = await db.prepare("UPDATE free_spend SET micro = micro + ?1 WHERE month = ?2 AND micro + ?1 <= ?3").bind(HOLD_MICRO, m, MONTH_MICRO).run();
  if (!held.meta.changes) return { why: "month", again: nextMonth(iso) };
  const token = randomToken(24), id = await sha256Hex(token);
  const questions = [...o.questions, aboutQuestion(o.lang, o.name)];
  const made = await db
    .prepare("INSERT INTO free_asks (id, site, url, lang, name, questions, result, created_at) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8 WHERE NOT EXISTS (SELECT 1 FROM free_asks WHERE site = ?2 AND created_at > ?9)")
    .bind(id, o.sealed.site, o.sealed.result.url, o.lang, o.name, JSON.stringify(questions), JSON.stringify(o.sealed.result), iso, plus(iso, -SITE_DAYS))
    .run();
  if (!made.meta.changes) {
    await spend(db, m, -HOLD_MICRO).run();
    return { why: "site", again: plus(iso, SITE_DAYS) };
  }
  await db.batch(ASK_AIS.flatMap((ai) => questions.map((_, q) => db.prepare("INSERT INTO free_answers (ask_id, ai, q) VALUES (?, ?, ?)").bind(id, ai, q))));
  return { token };
}

type AskRow = { id: string; site: string; url: string; lang: Lang; name: string; questions: string; result: string; others: string | null; created_at: string; closing_at: string | null; done_at: string | null };
export type AnswerRow = { ai: string; q: number; state: "wait" | "ok" | "fail"; text: string | null; sources: string | null; searched: number };
export type LoadedAsk = { id: string; url: string; lang: Lang; name: string; questions: string[]; result: FindCheckResult; others: string[][]; createdAt: string; done: boolean; released: boolean; answers: AnswerRow[] };

export async function loadAsk(db: D1Database, token: string, now = new Date()): Promise<LoadedAsk | null> {
  if (!/^[A-Za-z0-9]{24}$/.test(token)) return null;
  const a = await db.prepare("SELECT * FROM free_asks WHERE id = ? AND created_at > ?").bind(await sha256Hex(token), plus(now.toISOString(), -KEEP_DAYS)).first<AskRow>();
  if (!a) return null;
  const { results } = await db.prepare("SELECT ai, q, state, text, sources, searched FROM free_answers WHERE ask_id = ?").bind(a.id).all<AnswerRow>();
  const left = results.some((r) => r.state === "wait");
  return {
    id: a.id, url: a.url, lang: a.lang, name: a.name, questions: JSON.parse(a.questions), result: JSON.parse(a.result), others: a.others ? JSON.parse(a.others) : [], createdAt: a.created_at,
    // 마무리하던 요청이 끊겼으면 30초 뒤에는 이름 목록 없이 보여 준다
    done: !!a.done_at || (!left && !!a.closing_at && now.getTime() - Date.parse(a.closing_at) > 30_000),
    released: a.site === "", answers: results,
  };
}

/** idle: 이번에는 물을 것이 없었다(다른 요청이 받는 중) */
export type Step = { got: number[]; done: boolean; idle: boolean };
type Ask = (id: string, question: string, lang: Lang) => Promise<AiReply>;

const WORST_SQL = `CASE ai ${ASK_AIS.map((ai) => `WHEN '${ai}' THEN ${worstMicro(ai)}`).join(" ")} ELSE 0 END`;
/** 아직 묻지 않은 것 하나를 묻고 저장한다. 같은 것을 두 번 묻지 않게 먼저 차지하고 시작한다.
 *  가장 비싼 값을 먼저 적고 답이 오면 실제 값으로 고친다: 고객이 연결을 끊어 이 일이 중간에 멈춰도 쓴 돈이 상한에서 빠지지 않는다 */
export async function askNext(db: D1Database, token: string, ask: Ask, ai?: AiBinding, clock: () => Date = () => new Date()): Promise<Step | null> {
  const a = await loadAsk(db, token, clock());
  if (!a) return null;
  let idle = true;
  if (!a.done) {
    const stale = new Date(clock().getTime() - STALE_MS).toISOString();
    await db.prepare("UPDATE free_answers SET state = 'fail' WHERE ask_id = ? AND state = 'wait' AND tries >= ? AND started_at < ?").bind(a.id, TRIES, stale).run();
    const mine = await db
      .prepare(
        `UPDATE free_answers SET started_at = ?1, tries = tries + 1, micro = micro + ${WORST_SQL} WHERE ask_id = ?2 AND (ai, q) = (SELECT ai, q FROM free_answers WHERE ask_id = ?2 AND state = 'wait' AND tries < ?3 AND (started_at IS NULL OR started_at < ?4) ORDER BY ai DESC, q LIMIT 1) RETURNING ai, q, tries`,
      )
      .bind(clock().toISOString(), a.id, TRIES, stale)
      .first<{ ai: string; q: number; tries: number }>();
    if (mine) {
      idle = false;
      try {
        const r = await ask(mine.ai, a.questions[mine.q]!, a.lang);
        await db
          .prepare("UPDATE free_answers SET state = 'ok', text = ?, sources = ?, searched = ?, micro = micro + ? WHERE ask_id = ? AND ai = ? AND q = ?")
          .bind(r.text, JSON.stringify(r.sources), r.searched ? 1 : 0, Math.round(r.usd * 1e6) - worstMicro(mine.ai), a.id, mine.ai, mine.q)
          .run();
      } catch (e) {
        console.error("free_ask", mine.ai, e instanceof Error ? e.message : "error");
        const micro = e instanceof AskError && !e.billed ? -worstMicro(mine.ai) : 0;
        await db
          .prepare("UPDATE free_answers SET state = ?, started_at = NULL, micro = micro + ? WHERE ask_id = ? AND ai = ? AND q = ? AND state = 'wait'")
          .bind(mine.tries >= TRIES ? "fail" : "wait", micro, a.id, mine.ai, mine.q)
          .run();
      }
    }
    await finish(db, a, ai, clock);
  }
  const b = (await loadAsk(db, token, clock()))!;
  return { got: ASK_AIS.map((id) => b.answers.filter((x) => x.ai === id && x.state !== "wait").length), done: b.done, idle };
}

/** 답이 모두 왔으면 한 번만 마무리한다: 다른 서비스 이름 모으기, 실제로 쓴 돈으로 고쳐 적기 */
async function finish(db: D1Database, a: LoadedAsk, ai: AiBinding | undefined, clock: () => Date) {
  const won = await db
    .prepare("UPDATE free_asks SET closing_at = ?1 WHERE id = ?2 AND closing_at IS NULL AND NOT EXISTS (SELECT 1 FROM free_answers WHERE ask_id = ?2 AND state = 'wait')")
    .bind(clock().toISOString(), a.id)
    .run();
  if (!won.meta.changes) return;
  const { results } = await db.prepare("SELECT ai, q, state, text, sources, searched, micro FROM free_answers WHERE ask_id = ?").bind(a.id).all<AnswerRow & { micro: number }>();
  const used = results.reduce((s, r) => s + r.micro, 0), ok = results.filter((r) => r.state === "ok");
  await spend(db, month(a.createdAt), used - HOLD_MICRO).run();
  const host = ownAddress(a.url);
  const others = ok.length ? await Promise.all(a.questions.slice(0, -1).map((_, q) => otherNames(ai, ok.filter((r) => r.q === q).map((r) => r.text!), a.name, host))) : [];
  // 답을 하나도 받지 못했으면 이 사이트를 비워 두어 바로 다시 물을 수 있게 한다
  await db.prepare("UPDATE free_asks SET done_at = ?, others = ?, site = CASE WHEN ? THEN site ELSE '' END WHERE id = ?").bind(clock().toISOString(), JSON.stringify(others), ok.length ? 1 : 0, a.id).run();
}

const NAMES = ``; // 공개 사본에서는 비어 있다(운영 배포에서만 채움)

/** 답에 나온 다른 서비스 이름. AI가 고른 것 중 답에 글자 그대로 있는 것만 믿는다 */
export async function otherNames(ai: AiBinding | undefined, texts: string[], name: string, host: string): Promise<string[]> {
  if (!ai || !texts.length) return [];
  const all = texts.join("\n\n");
  const j = await think(ai, NAMES, `<answers>\n${all.slice(0, 9000)}\n</answers>`, 300);
  const out = new Map<string, string>();
  for (const raw of Array.isArray(j?.names) ? j.names : []) {
    const n = line(raw, 41);
    if (n.length < 2 || [...n].length > 40 || !all.includes(n) || mentions(n, name, host) || nameFinder(n).test(name) || /[<>]|https?:|\.\w{2,}$/.test(n)) continue;
    if (!out.has(n.toLowerCase())) out.set(n.toLowerCase(), n);
  }
  return [...out.values()].slice(0, 6);
}

/** 실제로 묻는 함수. 내 PC에서 화면을 볼 때는 지어낸 답을 돌려준다 */
export const askerFor = (env: Env): Ask =>
  askFake(env)
    ? async (id, q, lang) => {
        await new Promise((r) => setTimeout(r, 800 + Math.random() * 2500));
        const web = id.startsWith("gpt-");
        const text = lang === "ko" ? `내 PC에서 화면을 보려고 지어낸 답이에요.\n\n- 서비스 A: 많이 쓰여요.\n- ${web ? "MakerIndex" : "서비스 B"}: 이런 질문에 맞을 수 있어요.\n\n물은 것: ${q}` : `This is a made-up answer for viewing the screen on a local PC.\n\n- Service A: widely used.\n- ${web ? "MakerIndex" : "Service B"}: may fit this question.\n\nYou asked: ${q}`;
        return { text, sources: web ? ["https://example.com/guide", "https://makerindex.dev/"] : [], searched: web, usd: 0 };
      }
    : (id, q, lang) => askAi(id, q, lang, env);
