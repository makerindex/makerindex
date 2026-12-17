// AI 추천 조사의 주문(표 0020·0023): 주소·이메일 → 결제 → MakerIndex AI가 사이트를 읽고 질문 쓰기 → 질문 확인 → 조사 시작 → 결과.
// 로그인 없이 주문 주소를 아는 사람만 본다. 결제 회사와 통신하는 일은 src/lib/pay.ts, 화면과 주소는 src/routes/order.ts.
import { ORDER_DRAFT, ORDER_MIX, ORDER_READ } from "../data/question-drafts";
import type { Env } from "../env";
import type { Lang } from "../i18n";
import { randomToken } from "../lib/crypto";
import { isLocal } from "../lib/local";
import { mentions } from "../lib/mention";
import type { Paid } from "../lib/pay";
import { KO_PAY, PLANS } from "../lib/plans";
import type { Told } from "../lib/report";
import type { AiBinding } from "../lib/review";
import type { PageRead } from "./find-check";
import { aboutQuestion, guessName, think } from "./free-ask";
import { takeQuota } from "./publish";
import { senderKeyFor } from "./reports";

export type OrderPlan = "basic" | "standard";
export type OrderState = "draft" | "paid" | "started" | "done" | "refunded";
export type Provider = "toss" | "polar";
export const ORDER_PLANS: OrderPlan[] = ["basic", "standard"];
/** 결제한 뒤 이 날수 안에 시작하지 않으면 돌려준다 · 시작한 뒤 이 시간 안에 결과를 준다(환불 안내에 적은 것과 같게) */
export const START_DAYS = 30, DONE_HOURS = 24;
export const DRAFTS = 3;
/** 연구 사용에 동의하면 주는 쿠폰: 다음 조사 20% 할인, 리포트를 보관하는 1년 동안. 전후 비교도 1년 안에 다시 맡긴 주문까지 */
export const COUPON_PCT = 20, KEEP_YEAR_DAYS = 365;
const STARTS_PER_DAY = 5, DRAFTS_PER_DAY = 200;
export const Q_MIN = 6, Q_MAX = 160, NAME_MAX = 60, ABOUT_MAX = 80, WHO_MAX = 120, NEEDS_MAX = 5;

// ── 켜져 있나 ──
export const ordersFake = (env: Env) => env.ORDERS === "fake" && isLocal(env);
export const providerFor = (env: Env, lang: Lang): Provider => (lang === "ko" && (env.KO_PAY ?? KO_PAY) === "toss" ? "toss" : "polar");
const keys = (env: Env, lang: Lang) => (providerFor(env, lang) === "toss" ? env.TOSS_CLIENT_KEY && env.TOSS_SECRET_KEY : env.POLAR_ACCESS_TOKEN && env.POLAR_WEBHOOK_SECRET && env.POLAR_PRODUCT_BASIC && env.POLAR_PRODUCT_STANDARD);
/** 사람 확인 장치가 없으면 로봇이 하루치 질문 초안을 다 써 버릴 수 있어서, 실제로 받을 때는 함께 있어야 켜진다 */
export const ordersReady = (env: Env, lang: Lang): boolean => ordersFake(env) || ((env.ORDERS ?? "").split(",").map((x) => x.trim()).includes(lang) && !!keys(env, lang) && !!(env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY));

// ── 금액 ──
type Priced = { lang: Lang; plan: OrderPlan; coupon_from?: string | null };
/** 정가. 한국어는 원(부가세 포함), 영어는 센트(세금 빼고) */
export const listFor = (o: Priced) => (o.lang === "ko" ? PLANS[o.plan].won : PLANS[o.plan].usd * 100);
/** 받을 금액. 쿠폰을 쓰면 20% 할인하고, 원은 100원 단위로 내린다 */
export function dueFor(o: Priced): number {
  const list = listFor(o);
  if (!o.coupon_from) return list;
  const off = (list * (100 - COUPON_PCT)) / 100;
  return o.lang === "ko" ? Math.floor(off / 100) * 100 : Math.floor(off);
}
/** 표준으로 올릴 때 낼 차액. 쿠폰으로 산 주문은 차액도 같은 비율로 할인한다 */
export const upgradeDue = (o: Priced) => dueFor({ ...o, plan: "standard" }) - dueFor({ ...o, plan: "basic" });

export type Order = {
  id: string; token: string; state: OrderState; lang: Lang; plan: OrderPlan; site: string; name: string; aliases: string[]; about: string; who: string; needs: string[]; rivals: string[]; questions: string[];
  drafts: number; email: string; stats_ok: number; stats_at: string | null; created_at: string; updated_at: string; agreed_at: string | null; provider: Provider | null; tries: number; checkout_ref: string | null; due: number | null;
  payment_ref: string | null; currency: string | null; amount: number | null; receipt_url: string | null; paid_at: string | null; read_at: string | null; started_at: string | null; done_at: string | null; report_url: string | null;
  refunded_at: string | null; owner_token: string | null; owner_proof: string | null; owner_agreed_at: string | null; search_token: string | null; trouble: string | null; told: { google?: Told; bing?: Told; brave?: Told };
  launched: string | null; prev_id: string | null; coupon_from: string | null; up_checkout: string | null; up_due: number | null; up_ref: string | null; up_amount: number | null; up_at: string | null;
};
type Row = { [K in keyof Order]: Order[K] extends string[] | object ? string : Order[K] };
const read = (r: Row): Order => ({ ...r, aliases: JSON.parse(r.aliases), needs: JSON.parse(r.needs), rivals: JSON.parse(r.rivals), questions: JSON.parse(r.questions), told: JSON.parse(r.told) }) as Order;
const plus = (iso: string, ms: number) => new Date(Date.parse(iso) + ms).toISOString();

export const startBy = (o: Order) => plus(o.paid_at!, START_DAYS * 864e5);
export const doneBy = (o: Order) => plus(o.started_at!, DONE_HOURS * 36e5);
/** 쿠폰을 쓸 수 있는 마지막 때(리포트를 받은 날부터 1년) */
export const couponUntil = (o: Pick<Order, "done_at">) => plus(o.done_at!, KEEP_YEAR_DAYS * 864e5);
/** 환불해야 하는 주문인지와 그 까닭 */
export function owesRefund(o: Order, now = new Date()): "unstarted" | "late" | null {
  const t = now.toISOString();
  if (o.state === "paid" && startBy(o) <= t) return "unstarted";
  return o.state === "started" && doneBy(o) <= t ? "late" : null;
}

// ── 글 다듬기 ──
const line = (v: unknown, max: number) => (typeof v === "string" ? v.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
/** 쉼표나 줄로 나눈 목록(배열도 받는다). 같은 말은 한 번만 */
const list = (v: unknown, max: number, each: number) => {
  const parts = Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x : "")) : (typeof v === "string" ? v : "").split(/[,\n、，]/);
  return [...new Map(parts.map((x) => line(x, each)).filter(Boolean).map((x) => [x.toLowerCase(), x])).values()].slice(0, max);
};
/** 같은 사이트인지 견줄 때 쓰는 주소(www 뺌) */
export const hostKey = (site: string) => new URL(site).hostname.toLowerCase().replace(/^www\./, "");

// ── 신청(주소·이메일·상품) ──
export type Apply = { plan: OrderPlan; site: string; email: string };
export type ApplyError = "site" | "email" | "agree";
/** 신청 양식을 읽는다. 틀리면 적은 글을 그대로 돌려 다시 보여 준다 */
export function readApply(form: Record<string, unknown>, address: (v: string) => string | null, email: (v: unknown) => string | null | false): { apply: Apply; bad: ApplyError[] } {
  const plan: OrderPlan = form.plan === "standard" ? "standard" : "basic";
  const typed = line(form.site, 300), site = typed ? address(typed) : null, mail = email(form.email);
  const apply: Apply = { plan, site: site ?? typed, email: mail || line(form.email, 254) };
  const bad: ApplyError[] = [];
  if (!site || !/^https?:/.test(site)) bad.push("site");
  if (!mail) bad.push("email");
  if (form.agree !== "1") bad.push("agree");
  return { apply, bad };
}

const KST = 9 * 36e5;
/** 주문 번호. 조사 프로그램의 폴더 이름으로도 써서 영어 소문자와 숫자만 쓴다 */
const newId = (now: Date) => `mi-${new Date(now.getTime() + KST).toISOString().slice(0, 10).replace(/-/g, "")}-${randomToken(12).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 6).padEnd(6, "0")}`;

/** 같은 곳에서 하루 5번까지 */
export const takeStart = async (db: D1Database, ip: string | undefined, now = new Date()) => takeQuota(db, "repo_quota", "key", `order:${await senderKeyFor(ip, now.toISOString().slice(0, 10))}`, STARTS_PER_DAY);

/** 서비스 이름은 결제한 뒤 사이트를 읽고 정한다. 그때까지는 주소를 이름 자리에 둔다 */
export async function createOrder(db: D1Database, lang: Lang, a: Apply, coupon: string | null = null, now = new Date()): Promise<Order> {
  const id = newId(now), token = randomToken(32), iso = now.toISOString();
  await db
    .prepare("INSERT INTO orders (id, token, lang, plan, site, name, aliases, who, needs, rivals, email, coupon_from, stats_ok, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, '[]', '', '[]', '[]', ?, ?, 0, ?, ?)")
    .bind(id, token, lang, a.plan, a.site, hostKey(a.site), a.email, coupon, iso, iso)
    .run();
  return (await loadOrder(db, token))!;
}
/** 결제 전에만 고친다(결제를 마치지 않고 돌아왔을 때). 열려 있던 결제 창은 더 쓰지 않는다 */
export async function changeApply(db: D1Database, o: Order, a: Apply, coupon: string | null, now = new Date()): Promise<boolean> {
  const r = await db
    .prepare("UPDATE orders SET plan = ?, site = ?, name = ?, email = ?, coupon_from = ?, updated_at = ?, checkout_ref = NULL, due = NULL WHERE id = ? AND state = 'draft'")
    .bind(a.plan, a.site, hostKey(a.site), a.email, coupon, now.toISOString(), o.id)
    .run();
  return !!r.meta.changes;
}
export async function loadOrder(db: D1Database, token: string): Promise<Order | null> {
  if (!/^[A-Za-z0-9]{32}$/.test(token)) return null;
  const r = await db.prepare("SELECT * FROM orders WHERE token = ?").bind(token).first<Row>();
  return r ? read(r) : null;
}
export async function orderById(db: D1Database, id: string): Promise<Order | null> {
  const r = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(id).first<Row>();
  return r ? read(r) : null;
}

/** 결제 회사의 번호로 찾기(환불이 실패했다는 알림에는 우리 주문 번호가 없다) */
export async function orderByPayment(db: D1Database, ref: string): Promise<Order | null> {
  const r = await db.prepare("SELECT * FROM orders WHERE payment_ref = ? OR up_ref = ?").bind(ref, ref).first<Row>();
  return r ? read(r) : null;
}

// ── 쿠폰과 전후 비교 ──
/** 쓸 수 있는 쿠폰: 같은 메일로 리포트를 받고 연구 사용에 동의한 주문(받은 날부터 1년 안), 아직 결제에 쓰지 않은 것.
 *  email이 빈 글이면 메일은 보지 않는다(쿠폰 링크로 왔을 때 화면에 할인 금액을 보이려고). from을 주면 그 주문의 쿠폰만 본다 */
export async function couponFor(db: D1Database, email: string, now = new Date(), from = "", except = ""): Promise<{ id: string; until: string } | null> {
  const r = await db
    .prepare(
      `SELECT o.id, o.done_at FROM orders o WHERE (?1 = '' OR lower(o.email) = lower(?1)) AND (?3 = '' OR o.id = ?3) AND o.state = 'done' AND o.stats_ok = 1 AND o.stats_at IS NOT NULL AND o.done_at > ?2
       AND NOT EXISTS (SELECT 1 FROM orders u WHERE u.coupon_from = o.id AND u.id != ?4 AND u.state IN ('paid', 'started', 'done')) ORDER BY o.done_at LIMIT 1`,
    )
    .bind(email, plus(now.toISOString(), -KEEP_YEAR_DAYS * 864e5), from, except)
    .first<{ id: string; done_at: string }>();
  return r ? { id: r.id, until: couponUntil(r) } : null;
}
/** 전후 비교할 주문: 같은 메일·같은 사이트로 1년 안에 리포트를 받은 가장 최근 주문 */
export async function prevFor(db: D1Database, o: Pick<Order, "id" | "email" | "site">, now = new Date()): Promise<string | null> {
  const { results } = await db
    .prepare("SELECT id, site FROM orders WHERE lower(email) = lower(?1) AND id != ?2 AND state = 'done' AND report_url IS NOT NULL AND done_at > ?3 ORDER BY done_at DESC LIMIT 20")
    .bind(o.email, o.id, plus(now.toISOString(), -KEEP_YEAR_DAYS * 864e5))
    .all<{ id: string; site: string }>();
  const host = hostKey(o.site);
  return results.find((r) => hostKey(r.site) === host)?.id ?? null;
}
/** 연구 사용 동의(리포트를 받은 뒤). on이면 처음 동의한 때만 true(쿠폰 메일을 한 번만 보내려고) */
export async function setStats(db: D1Database, o: Order, on: boolean, now = new Date()): Promise<boolean> {
  const r = on
    ? await db.prepare("UPDATE orders SET stats_ok = 1, stats_at = ?1, updated_at = ?1 WHERE id = ?2 AND state = 'done' AND stats_at IS NULL").bind(now.toISOString(), o.id).run()
    : await db.prepare("UPDATE orders SET stats_ok = 0, stats_at = NULL, updated_at = ?1 WHERE id = ?2 AND state = 'done'").bind(now.toISOString(), o.id).run();
  return on && !!r.meta.changes;
}

// ── 질문 ──
const said = (o: { name: string; aliases: string[]; rivals: string[]; site: string }, text: string) => mentions(text, o.name, new URL(o.site).hostname) || [...o.aliases, ...o.rivals].some((n) => mentions(text, n));
/** 이름(서비스·다른 이름·비교 서비스)이 들어간 질문인지 */
export const namedQuestion = said;
/** 물어도 되는 질문 목록인지. at은 고칠 질문의 번호(0부터) */
export type QuestionProblem = { why: "count" | "short" | "same" | "named"; at?: number };
export function questionProblem(o: Pick<Order, "plan" | "name" | "aliases" | "rivals" | "site">, qs: string[]): QuestionProblem | null {
  const need = PLANS[o.plan].questions;
  const short = Array.from({ length: need }, (_, i) => qs[i] ?? "").findIndex((q) => [...q].length < Q_MIN);
  if (short >= 0) return { why: "short", at: short };
  if (qs.length !== need) return { why: "count" };
  const low = qs.map((q) => q.toLowerCase()), same = low.findIndex((q, i) => low.indexOf(q) !== i);
  if (same >= 0) return { why: "same", at: same };
  return qs.filter((q) => !said(o, q)).length < need / 2 ? { why: "named" } : null;
}
export const readQuestions = (v: unknown, plan: OrderPlan) => (Array.isArray(v) ? v : [v]).slice(0, PLANS[plan].questions).map((q) => line(q, Q_MAX));

/** 이름이 들어간 질문: AI가 이 서비스를 알고 있는지 본다 */
export function nameQuestions(o: Pick<Order, "lang" | "name" | "rivals">, n: number): string[] {
  const [a, b] = o.rivals;
  const all = o.lang === "ko"
    ? [aboutQuestion("ko", o.name), a ? `${o.name} 말고 ${a} 쓰는 게 나을까?` : `${o.name} 써도 괜찮아?`, b ? `${b} 대신 쓸 만한 서비스 알려 줘` : `${o.name}의 장점과 단점이 뭐야?`]
    : [aboutQuestion("en", o.name), a ? `Should I use ${o.name} or ${a}?` : `Is ${o.name} any good?`, b ? `What can I use instead of ${b}?` : `What are the pros and cons of ${o.name}?`];
  return all.slice(0, n);
}
type DraftInput = Pick<Order, "lang" | "plan" | "name" | "aliases" | "who" | "needs" | "rivals" | "site">;
/** 질문 초안. AI가 쓰지 못한 자리는 빈칸으로 두고 고객이 쓴다 */
export async function draftOrder(env: Env, o: DraftInput): Promise<string[]> {
  const mix = ORDER_MIX[o.plan], open = mix.need + mix.compare, blank = (n: number) => Array<string>(n).fill("");
  const named = nameQuestions(o, mix.name);
  const allowed = env.AI && ORDER_DRAFT[o.lang] && o.needs.length && (await takeQuota(env.DB, "repo_quota", "key", "order-drafts", DRAFTS_PER_DAY));
  if (!allowed) return [...blank(open), ...named];
  const clean = (s: string) => s.replace(/[<>]/g, " ");
  const j = await think(env.AI as AiBinding, ORDER_DRAFT[o.lang].replace("#N", String(mix.need)).replace("#C", String(mix.compare)), `<order>\nname: ${clean(o.name)}\nwho: ${clean(o.who)}\nneeds: ${clean(o.needs.join(" / "))}\nrivals: ${clean(o.rivals.join(", ")) || "-"}\n</order>`, 2400, 30_000);
  const seen = new Set<string>();
  const take = (v: unknown, n: number) => {
    const ok = (Array.isArray(v) ? v : []).map((q) => line(q, Q_MAX + 1)).filter((q) => {
      const low = q.toLowerCase();
      if ([...q].length < Q_MIN || [...q].length > Q_MAX || seen.has(low) || said(o, q) || /https?:|<|>/.test(q) || (o.lang === "ko") !== /[가-힣]/.test(q)) return false;
      return !!seen.add(low);
    });
    return Array.from({ length: n }, (_, i) => ok[i] ?? "");
  };
  return [...take(j?.need, mix.need), ...take(j?.compare, mix.compare), ...named];
}
/** 섞기: 고객이 적은 질문은 그 자리에 두고, 빈칸만 새 초안으로 채운다. 이미 적은 것과 같은 초안은 넣지 않는다 */
export const mergeDraft = (keep: string[], fresh: string[]) => {
  const have = new Set(keep.filter(Boolean).map((q) => q.toLowerCase()));
  return fresh.map((q, i) => keep[i] || (q && !have.has(q.toLowerCase()) ? q : ""));
};
/** 초안을 새로 쓴다. 한 주문에 세 번까지(사이트를 읽고 처음 쓴 것도 한 번). keep이 있으면 적은 것은 두고 빈칸만 채운다(섞기) */
export async function redraft(env: Env, o: Order, now = new Date(), keep?: string[]): Promise<string[] | null> {
  const got = await env.DB.prepare("UPDATE orders SET drafts = drafts + 1, updated_at = ?1 WHERE id = ?2 AND drafts < ?3 AND state IN ('draft', 'paid')").bind(now.toISOString(), o.id, DRAFTS).run();
  if (!got.meta.changes) return null;
  const fresh = await writeDraft(env, o);
  const qs = keep ? mergeDraft(fitQuestions(keep, o.plan), fresh) : fresh;
  await saveQuestions(env.DB, o, qs, now);
  return qs;
}
/** 질문 초안 한 벌. 내 PC의 시험 모드에서 AI가 없으면 예시 질문을 쓴다 */
export const writeDraft = async (env: Env, o: DraftInput): Promise<string[]> => (ordersFake(env) && !env.AI ? fakeDraft(o) : draftOrder(env, o));
/** 시작하기 전에만 바꾼다 */
export async function saveQuestions(db: D1Database, o: Order, qs: string[], now = new Date()): Promise<boolean> {
  return !!(await db.prepare("UPDATE orders SET questions = ?, updated_at = ? WHERE id = ? AND state IN ('draft', 'paid')").bind(JSON.stringify(qs), now.toISOString(), o.id).run()).meta.changes;
}
/** 상품을 바꿔 질문 수가 달라졌을 때: 이미 쓴 것을 살리고 남으면 뒤를 자르고 모자라면 빈칸을 둔다 */
export const fitQuestions = (qs: string[], plan: OrderPlan) => Array.from({ length: PLANS[plan].questions }, (_, i) => qs[i] ?? "");
function fakeDraft(o: DraftInput): string[] {
  const mix = ORDER_MIX[o.plan], needs = o.needs.length ? o.needs : [o.lang === "ko" ? "일 정리" : "getting organized"], need = (i: number) => needs[i % needs.length]!;
  const ko = ["추천해 줘", "쉽게 하는 방법 있어?", "도와주는 앱 알려 줘", "무료로 할 수 있는 서비스 있어?"], en = ["Recommend a tool for", "Is there an easy way to handle", "Which app helps with", "Is there a free service for"];
  const at = (i: number, t: string[]) => t[Math.floor(i / needs.length) % t.length]!;
  return [
    ...Array.from({ length: mix.need }, (_, i) => (o.lang === "ko" ? `${need(i)} ${at(i, ko)} (예시 ${i + 1})` : `${at(i, en)} ${need(i)}? (example ${i + 1})`)),
    ...Array.from({ length: mix.compare }, (_, i) => (o.lang === "ko" ? `${need(i)} 서비스들을 비교해 줘 (예시 ${i + 1})` : `Compare services for ${need(i)} (example ${i + 1})`)),
    ...nameQuestions(o, mix.name),
  ];
}

// ── 결제한 뒤: 사이트를 읽고 서비스를 정리한다 ──
export type Reading = { name: string; aliases: string[]; about: string; who: string; needs: string[] };
/** 읽기를 맡는다. 두 창에서 함께 열어도 한 번만 읽고, 읽다가 끊겼으면(90초) 다시 맡을 수 있다. 처음 쓴 질문도 초안 한 번으로 센다 */
export async function claimRead(db: D1Database, o: Order, now = new Date()): Promise<boolean> {
  const iso = now.toISOString();
  return !!(await db.prepare("UPDATE orders SET drafts = 1, updated_at = ?1 WHERE id = ?2 AND state = 'paid' AND read_at IS NULL AND (drafts = 0 OR updated_at <= ?3)").bind(iso, o.id, plus(iso, -90_000)).run()).meta.changes;
}
/** 다른 창에서 읽는 중인지(맡은 지 90초가 안 됨) */
export const reading = (o: Order, now = new Date()) => o.state === "paid" && !o.read_at && o.drafts > 0 && Date.parse(o.updated_at) > now.getTime() - 90_000;
/** 페이지를 읽고 서비스 이름·하는 일·고객·상황을 정리한다. 알 수 없는 칸은 비워 두고 고객이 채운다(지어내지 않게) */
export async function understand(env: Env, o: Pick<Order, "lang" | "site">, page: PageRead | null): Promise<Reading> {
  const host = hostKey(o.site), guess = line(page ? guessName(o.site, page.title, page.siteName) : host, NAME_MAX) || host;
  const base: Reading = { name: guess, aliases: [], about: "", who: "", needs: [] };
  if (!page || !(page.desc || page.text)) return base;
  if (ordersFake(env) && !env.AI) return o.lang === "ko" ? { ...base, about: "시험용 서비스", who: "시험용 고객", needs: ["회비 관리", "미납 알림", "모임 장부"] } : { ...base, about: "A test product", who: "Test customers", needs: ["tracking dues", "payment reminders", "shared ledgers"] };
  if (!env.AI || !ORDER_READ[o.lang] || !(await takeQuota(env.DB, "repo_quota", "key", "order-drafts", DRAFTS_PER_DAY))) return base;
  const clean = (s: string) => s.replace(/[<>]/g, " ");
  const j = await think(env.AI as AiBinding, ORDER_READ[o.lang], `<page>\naddress: ${host}\nname guess: ${clean(guess)}\ntitle: ${clean(page.title)}\ndescription: ${clean(page.desc.slice(0, 500))}\ntext: ${clean(page.text.slice(0, 2400))}\n</page>`, 700, 20_000);
  const ko = o.lang === "ko", fits = (s: string) => !!s && !/https?:|<|>/.test(s) && (!ko || /[가-힣]/.test(s));
  const name = line(j?.name, NAME_MAX), about = line(j?.about, ABOUT_MAX), who = line(j?.who, WHO_MAX);
  const named = name && !/https?:|<|>/.test(name) ? name : guess;
  return {
    name: named,
    aliases: list(j?.aliases, 3, NAME_MAX).filter((x) => x.toLowerCase() !== named.toLowerCase() && !/https?:|<|>/.test(x)),
    about: fits(about) ? about : "",
    who: fits(who) ? who : "",
    needs: list(j?.needs, NEEDS_MAX, 60).filter(fits),
  };
}
/** 읽은 내용과 처음 쓴 질문을 한 번에 적는다 */
export async function saveRead(db: D1Database, o: Order, r: Reading, questions: string[], now = new Date()): Promise<boolean> {
  const iso = now.toISOString();
  return !!(await db
    .prepare("UPDATE orders SET name = ?, aliases = ?, about = ?, who = ?, needs = ?, questions = ?, read_at = ?, updated_at = ? WHERE id = ? AND state = 'paid' AND read_at IS NULL")
    .bind(r.name, JSON.stringify(r.aliases), r.about, r.who, JSON.stringify(r.needs), JSON.stringify(questions), iso, iso, o.id)
    .run()).meta.changes;
}

/** 「이해한 내용 고치기」 양식 */
export type About = { name: string; aliases: string[]; about: string; who: string; rivals: string[] };
export function readAbout(form: Record<string, unknown>, o: Order): About {
  const name = line(form.name, NAME_MAX), own = (name || o.name).toLowerCase();
  return {
    name: /[\p{L}\p{N}]/u.test(name) ? name : o.name,
    aliases: list(form.aliases, 5, NAME_MAX).filter((x) => x.toLowerCase() !== own),
    about: line(form.about, ABOUT_MAX),
    who: line(form.who, WHO_MAX),
    rivals: list(form.rivals, PLANS[o.plan].rivals, NAME_MAX).filter((x) => x.toLowerCase() !== own),
  };
}
/** 이름이나 비교 서비스를 고치면, MakerIndex AI가 써 둔 이름 질문도 새 이름으로 바꾼다(고객이 고친 질문은 그대로) */
export async function saveAbout(db: D1Database, o: Order, a: About, now = new Date()): Promise<boolean> {
  const n = ORDER_MIX[o.plan].name, before = nameQuestions(o, n), after = nameQuestions({ ...o, ...a }, n);
  const qs = o.questions.map((q) => { const i = before.indexOf(q); return i >= 0 ? after[i]! : q; });
  return !!(await db
    .prepare("UPDATE orders SET name = ?, aliases = ?, about = ?, who = ?, rivals = ?, questions = ?, updated_at = ? WHERE id = ? AND state = 'paid'")
    .bind(a.name, JSON.stringify(a.aliases), a.about, a.who, JSON.stringify(a.rivals), JSON.stringify(qs), now.toISOString(), o.id)
    .run()).meta.changes;
}
/** 「고객이 누구인지 더 알려 주기」: 고객과 상황을 적고 질문을 다시 쓴다(초안 횟수를 쓴다) */
export function readWho(form: Record<string, unknown>): { who: string; needs: string[] } {
  return { who: line(form.who, WHO_MAX), needs: list(form.needs, NEEDS_MAX, 60) };
}
export async function saveWho(db: D1Database, o: Order, w: { who: string; needs: string[] }, now = new Date()): Promise<boolean> {
  return !!(await db.prepare("UPDATE orders SET who = ?, needs = ?, updated_at = ? WHERE id = ? AND state = 'paid'").bind(w.who, JSON.stringify(w.needs), now.toISOString(), o.id).run()).meta.changes;
}
/** 서비스를 처음 연 달. 저장하는 모양은 세 가지: "YYYY-MM", 달을 모르면 "YYYY", 2017년 이전이면 "old".
 *  고르지 않았거나 모양이 틀리면 없음. 아직 오지 않은 달은 달을 버리고 연도만 둔다.
 *  학습 계산에 쓸 때는 "YYYY"와 "old"를 따로 다뤄야 한다(달을 모르면 1월·12월로 각각 계산, old는 2017년) */
export function readLaunch(y: unknown, m: unknown, now = new Date()): string | null {
  if (y === "old") return "old";
  const year = Number(y), month = Number(m);
  if (!Number.isInteger(year) || year < 2018 || year > now.getUTCFullYear()) return null;
  if (!Number.isInteger(month) || month < 1 || month > 12 || (year === now.getUTCFullYear() && month > now.getUTCMonth() + 1)) return `${year}`;
  return `${year}-${String(month).padStart(2, "0")}`;
}

// ── 결제 ──
/** 결제 창을 연다고 적어 둔다. 결제 회사에 줄 번호를 돌려준다 */
export async function openCheckout(db: D1Database, o: Order, provider: Provider, now = new Date()): Promise<{ ref: string; due: number } | null> {
  const due = dueFor(o), iso = now.toISOString();
  const r = await db
    .prepare("UPDATE orders SET tries = tries + 1, agreed_at = ?1, provider = ?2, due = ?3, checkout_ref = id || '-' || (tries + 1), updated_at = ?1 WHERE id = ?4 AND state = 'draft' AND tries < 50 RETURNING checkout_ref")
    .bind(iso, provider, due, o.id)
    .first<{ checkout_ref: string }>();
  return r ? { ref: r.checkout_ref, due } : null;
}
export const setCheckout = (db: D1Database, id: string, ref: string) => db.prepare("UPDATE orders SET checkout_ref = ? WHERE id = ? AND state = 'draft'").bind(ref, id).run();

/** 결제가 확인됐을 때 한 번만 바뀐다. 화면과 웹훅이 함께 와도 처음 것만 true */
export async function markPaid(db: D1Database, o: Order, provider: Provider, p: Paid): Promise<boolean> {
  const r = await db
    .prepare("UPDATE orders SET state = 'paid', provider = ?, payment_ref = ?, currency = ?, amount = ?, receipt_url = ?, paid_at = ?, updated_at = ?, owner_token = ? WHERE id = ? AND state = 'draft'")
    .bind(provider, p.ref, p.currency, p.amount, p.receipt, p.at, p.at, `mi_v_${randomToken(24)}`, o.id)
    .run();
  if (r.meta.changes) return true;
  const now = await orderById(db, o.id);
  if (now?.payment_ref && now.payment_ref !== p.ref && now.up_ref !== p.ref) await setTrouble(db, o.id, `두 번 결제됨: ${p.ref}`);
  return false;
}

// ── 표준으로 올리기(시작하기 전, 차액만) ──
export const canUpgrade = (o: Order) => o.state === "paid" && o.plan === "basic" && !o.up_ref && o.provider === "polar" && !openTrouble(o);
/** 차액 결제 창을 연다고 적는다 */
export async function openUpgrade(db: D1Database, o: Order, now = new Date()): Promise<number | null> {
  const due = upgradeDue(o);
  const r = await db.prepare("UPDATE orders SET up_due = ?1, up_checkout = NULL, updated_at = ?2 WHERE id = ?3 AND state = 'paid' AND plan = 'basic' AND up_ref IS NULL").bind(due, now.toISOString(), o.id).run();
  return r.meta.changes ? due : null;
}
export const setUpCheckout = (db: D1Database, id: string, ref: string) => db.prepare("UPDATE orders SET up_checkout = ? WHERE id = ? AND up_ref IS NULL").bind(ref, id).run();
/** 표준의 질문 20개로 늘린다: 고객이 쓴 질문은 모두 살리고, 새 초안으로 빈자리를 채우고, 이름 질문은 표준의 세 개로 맞춘다 */
export function growQuestions(o: Pick<Order, "lang" | "name" | "rivals">, old: string[], fresh: string[]): string[] {
  const named = nameQuestions(o, ORDER_MIX.standard.name), room = PLANS.standard.questions - named.length;
  const isNamed = new Set(named.map((q) => q.toLowerCase())), seen = new Set<string>(isNamed), open: string[] = [];
  const add = (q: string) => { const k = q.toLowerCase(); if (q && !seen.has(k) && open.length < room) { seen.add(k); open.push(q); } };
  old.filter((q) => !isNamed.has(q.toLowerCase())).forEach(add);
  fresh.forEach(add);
  return [...open, ...Array<string>(room - open.length).fill(""), ...named];
}
/** 차액 결제가 확인됐을 때 한 번만. 화면과 웹훅이 함께 와도 처음 것만 true */
export async function markUpgraded(db: D1Database, o: Order, p: Paid, questions: string[]): Promise<boolean> {
  return !!(await db
    .prepare("UPDATE orders SET plan = 'standard', up_ref = ?, up_amount = ?, up_at = ?, questions = ?, updated_at = ? WHERE id = ? AND state = 'paid' AND plan = 'basic' AND up_ref IS NULL")
    .bind(p.ref, p.amount, p.at, JSON.stringify(questions), p.at, o.id)
    .run()).meta.changes;
}

/** 대표가 확인한 문제는 지우지 않고 앞에 이 말을 붙인다(결제 기록이라 5년 남긴다) */
const SEEN = "확인함: ";
export const openTrouble = (o: Pick<Order, "trouble">): string | null => (o.trouble && !o.trouble.startsWith(SEEN) ? o.trouble : null);
const CALM = `(trouble IS NULL OR trouble LIKE '${SEEN}%')`;
/** 돈이 들어왔는데 주문과 맞지 않아 확인하는 중: 그동안은 다시 결제하지 못하게 한다 */
export const payHeld = (o: Order) => o.state === "draft" && !!openTrouble(o);
export const seeTrouble = async (db: D1Database, id: string) => !!(await db.prepare(`UPDATE orders SET trouble = substr('${SEEN}' || trouble, 1, 620) WHERE id = ? AND NOT ${CALM}`).bind(id).run()).meta.changes;
/** 처리할 주문이 하나라도 있나. 새 주문을 받지 않는 동안에도 관리 화면과 매일 환불이 멈추지 않게 본다 */
export const hasOrders = async (db: D1Database): Promise<boolean> => !!(await db.prepare("SELECT 1 AS y FROM orders WHERE state != 'draft' OR trouble IS NOT NULL LIMIT 1").first().catch(() => null));
/** 같은 알림이 다시 오면 그대로 두고(이미 확인한 것이 다시 열리지 않게), 다른 문제면 앞에 덧붙인다 */
export const setTrouble = (db: D1Database, id: string, what: string) =>
  db.prepare("UPDATE orders SET trouble = CASE WHEN trouble IS NULL THEN ?1 WHEN instr(trouble, ?1) THEN trouble ELSE substr(?1 || ' / ' || trouble, 1, 600) END WHERE id = ?2").bind(what.slice(0, 200), id).run();

/** told: Google·Bing에 등록했는지(사이트의 확인 태그와 DNS로 찾은 것, 못 찾으면 모름) · launched: 서비스를 처음 연 달 · prev: 전후 비교할 지난 주문 */
export async function startOrder(db: D1Database, o: Order, now = new Date(), x: { told?: Order["told"]; launched?: string | null; prev?: string | null } = {}): Promise<boolean> {
  // 시작할 수 있는 날이 지난 주문은 자동 환불 차례라 시작하지 않는다
  const iso = now.toISOString();
  return !!(await db
    .prepare("UPDATE orders SET state = 'started', started_at = ?1, updated_at = ?1, told = ?4, launched = ?5, prev_id = ?6 WHERE id = ?2 AND state = 'paid' AND paid_at > ?3")
    .bind(iso, o.id, plus(iso, -START_DAYS * 864e5), JSON.stringify(x.told ?? {}), x.launched ?? null, x.prev ?? null)
    .run()).meta.changes;
}
export async function finishOrder(db: D1Database, id: string, url: string, now = new Date()): Promise<"new" | "changed" | null> {
  const iso = now.toISOString();
  if ((await db.prepare("UPDATE orders SET state = 'done', report_url = ?1, done_at = ?2, updated_at = ?2 WHERE id = ?3 AND state = 'started'").bind(url, iso, id).run()).meta.changes) return "new";
  return (await db.prepare("UPDATE orders SET report_url = ?1, updated_at = ?2 WHERE id = ?3 AND state = 'done'").bind(url, iso, id).run()).meta.changes ? "changed" : null;
}
export async function markRefunded(db: D1Database, id: string, now = new Date()): Promise<boolean> {
  const iso = now.toISOString();
  return !!(await db.prepare("UPDATE orders SET state = 'refunded', refunded_at = ?1, updated_at = ?1 WHERE id = ?2 AND state IN ('paid', 'started', 'done')").bind(iso, id).run()).meta.changes;
}
/** 30일 동안 시작하지 않아 자동으로 환불할 주문. 문제가 적힌 주문은 대표가 먼저 본다 */
export async function unstartedOrders(db: D1Database, now = new Date()): Promise<Order[]> {
  const { results } = await db.prepare(`SELECT * FROM orders WHERE state = 'paid' AND ${CALM} AND payment_ref IS NOT NULL AND paid_at <= ? ORDER BY paid_at LIMIT 20`).bind(plus(now.toISOString(), -START_DAYS * 864e5)).all<Row>();
  return results.map(read);
}
export const saveOwner = (db: D1Database, id: string, proof: string, agreed: boolean, now = new Date()) => db.prepare("UPDATE orders SET owner_proof = ?, owner_agreed_at = ? WHERE id = ? AND state = 'paid'").bind(proof, agreed ? now.toISOString() : null, id).run();
/** 카드 소유자 확인 때 사이트에 넣은 줄로 확인했을 때: 조사 프로그램도 그 줄을 다시 보도록 확인 문자를 바꾼다(12/17) */
export const saveOwnerLine = (db: D1Database, id: string, token: string, proof: string, now = new Date()) => db.prepare("UPDATE orders SET owner_token = ?, owner_proof = ?, owner_agreed_at = ? WHERE id = ? AND state = 'paid'").bind(token, proof, now.toISOString(), id).run();
export const saveSearchToken = (db: D1Database, id: string, token: string) => db.prepare("UPDATE orders SET search_token = ? WHERE id = ?").bind(token, id).run();

// ── 대표 화면과 조사 프로그램 ──
/** 결제한 주문을 할 일이 급한 순서로: 문제 있음 → 조사할 것 → 시작 전 → 끝난 것 */
/** find: 주문 번호로 하나만 찾는다(목록은 최근 60개까지) */
export async function listOrders(db: D1Database, find = ""): Promise<{ orders: Order[]; drafts: number }> {
  const [paid, drafts] = await Promise.all([
    db.prepare(`SELECT * FROM orders WHERE (state != 'draft' OR trouble IS NOT NULL) AND (?1 = '' OR id = ?1) ORDER BY ${CALM}, CASE state WHEN 'started' THEN 0 WHEN 'paid' THEN 1 WHEN 'draft' THEN 1 WHEN 'done' THEN 2 ELSE 3 END, updated_at DESC LIMIT 60`).bind(find).all<Row>(),
    db.prepare("SELECT COUNT(*) AS n FROM orders WHERE state = 'draft'").first<{ n: number }>(),
  ]);
  return { orders: paid.results.map(read), drafts: drafts?.n ?? 0 };
}
/** 마이페이지 「내 조사」: 로그인한 GitHub 계정의 확인된 대표 메일과 같은 메일로 신청한 주문. 그 메일로 주문 주소를 이미 받았으니 같은 사람으로 본다 */
export async function ordersOfOwner(db: D1Database, ownerId: string): Promise<Order[]> {
  const r = await db
    .prepare("SELECT o.* FROM orders o JOIN owners w ON w.id = ? AND w.email IS NOT NULL AND w.email != '' WHERE lower(o.email) = lower(w.email) ORDER BY o.created_at DESC LIMIT 30")
    .bind(ownerId)
    .all<Row>();
  return r.results.map(read);
}
/** 조사 프로그램(scripts/measure/audit)에 그대로 넣는 주문 파일. 비교 서비스의 주소는 조사하기 전에 사람이 적는다(없으면 출처와 AI의 검색을 판단할 수 없다).
 *  launched: 서비스를 처음 연 달(고객이 골랐을 때만) · prev: 전후 비교할 지난 주문 번호 */
export function jobOf(o: Order) {
  const owner = o.owner_token && o.owner_proof && o.owner_agreed_at ? { owner: { token: o.owner_token, agreed: `${o.owner_agreed_at.slice(0, 10)} 주문 페이지에서 동의` } } : {};
  return {
    id: o.id, plan: o.plan, lang: o.lang, service: { name: o.name, aliases: o.aliases, url: o.site, ...(o.about ? { about: o.about } : {}) }, competitors: o.rivals.map((name) => ({ name, url: "" })), told: o.told,
    questions: o.questions.map((text, i) => ({ id: `q${String(i + 1).padStart(2, "0")}`, text })), ...(o.launched ? { launched: o.launched } : {}), ...(o.prev_id ? { prev: o.prev_id } : {}), ...owner,
  };
}
