// 결제 회사와 주고받는 부분: 처음에는 두 언어 모두 Polar(세금 신고까지 대신하는 판매자)로 받고, 토스페이먼츠는 만들어만 두었다(src/lib/plans.ts의 KO_PAY).
// 확인한 문서(2026-12-16): docs.tosspayments.com(결제창, 승인, 취소, 웹훅), polar.sh/docs(checkouts, orders, refunds, webhooks).
// 돈을 받았는지는 화면에서 온 값이 아니라 결제 회사에 직접 물은 답으로만 정한다.
import type { Env } from "../env";
import type { Lang } from "../i18n";
import { safeEqual } from "./crypto";
import { isLocal } from "./local";

export type Get = (url: string, init?: RequestInit) => Promise<Response>;
export type Paid = { ref: string; amount: number; currency: "KRW" | "USD"; receipt: string | null; at: string };

/** kind: no = 결제가 되지 않음(고객이 다시 하면 됨), down = 결제 회사에 닿지 못함, setup = 우리 설정이 잘못됨 */
export class PayError extends Error {
  constructor(public kind: "no" | "down" | "setup", public code = "") {
    super(`${kind}${code ? `: ${code}` : ""}`);
  }
}

const TIMEOUT = 12_000;
async function call(get: Get, url: string, init: RequestInit): Promise<{ status: number; body: Record<string, unknown> }> {
  let res: Response;
  try {
    res = await get(url, { ...init, signal: AbortSignal.timeout(TIMEOUT) });
  } catch {
    throw new PayError("down");
  }
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: res.status, body };
}
const str = (v: unknown) => (typeof v === "string" ? v : "");

// ── 토스페이먼츠 ──
const TOSS = "https://api.tosspayments.com/v1/payments";
const tossHead = (env: Env) => ({ authorization: `Basic ${btoa(`${env.TOSS_SECRET_KEY}:`)}`, "content-type": "application/json" });

/** 승인이 끝난 결제만 돌려준다. 주문 번호와 금액이 우리 것과 같아야 한다 */
function tossPaid(p: Record<string, unknown>, want: { ref: string; due: number }): Paid | null {
  if (p.status !== "DONE" || p.orderId !== want.ref || p.totalAmount !== want.due || (p.currency ?? "KRW") !== "KRW") return null;
  return { ref: str(p.paymentKey), amount: want.due, currency: "KRW", receipt: str((p.receipt as { url?: string } | null)?.url) || null, at: new Date(str(p.approvedAt) || Date.now()).toISOString() };
}
const tossLook = async (env: Env, key: string, get: Get) => {
  const r = await call(get, `${TOSS}/${encodeURIComponent(key)}`, { headers: tossHead(env) });
  if (r.status >= 500 || r.status === 401) throw new PayError(r.status === 401 ? "setup" : "down", str(r.body.code));
  return r.status === 200 ? r.body : null;
};

/** 고객이 카드 확인을 마치고 돌아왔을 때: 우리가 승인해야 실제로 결제된다. 답을 못 받으면 결제를 조회해서 정한다 */
export async function tossConfirm(env: Env, o: { key: string; ref: string; due: number }, get: Get = fetch): Promise<Paid> {
  let code = "", lost = false;
  try {
    const r = await call(get, `${TOSS}/confirm`, { method: "POST", headers: { ...tossHead(env), "idempotency-key": o.ref }, body: JSON.stringify({ paymentKey: o.key, orderId: o.ref, amount: o.due }) });
    const paid = r.status === 200 ? tossPaid(r.body, o) : null;
    if (paid) return paid;
    code = str(r.body.code);
    lost = r.status >= 500;
    if (r.status === 401) throw new PayError("setup", code);
  } catch (err) {
    if (err instanceof PayError && err.kind === "setup") throw err;
    lost = true;
  }
  const now = await tossLook(env, o.key, get);
  const paid = now && tossPaid(now, o);
  if (paid) return paid;
  // 승인 답을 못 받았으면 안 됐다고 말하지 않는다. 같은 번호로 다시 물으면 두 번 결제되지 않는다
  throw new PayError(lost ? "down" : "no", code);
}

/** 웹훅이 왔을 때 실제 상태를 묻는다. 웹훅의 글은 믿지 않는다. odd: 우리 주문인데 금액이 다름 */
export async function tossState(env: Env, o: { key: string; ref: string; due: number }, get: Get = fetch): Promise<{ paid: Paid | null; canceled: boolean; odd: boolean }> {
  const p = await tossLook(env, o.key, get), paid = p && tossPaid(p, o), ours = p?.orderId === o.ref;
  return { paid, canceled: ours && p?.status === "CANCELED", odd: ours && p?.status === "DONE" && !paid };
}

async function tossRefund(env: Env, key: string, why: string, get: Get): Promise<void> {
  const r = await call(get, `${TOSS}/${encodeURIComponent(key)}/cancel`, { method: "POST", headers: { ...tossHead(env), "idempotency-key": `refund-${key}`.slice(0, 300) }, body: JSON.stringify({ cancelReason: why }) });
  if (r.status === 200 && r.body.status === "CANCELED") return;
  if (r.body.code === "ALREADY_CANCELED_PAYMENT") return;
  throw new PayError(r.status >= 500 ? "down" : r.status === 401 ? "setup" : "no", str(r.body.code));
}

// ── Polar ──
/** 내 PC에서 POLAR_SANDBOX를 켰을 때만 시험 환경으로 간다. 실제 주소에서는 켜도 듣지 않는다 */
const polar = (env: Env) => (env.POLAR_SANDBOX === "1" && isLocal(env) ? "https://sandbox-api.polar.sh/v1" : "https://api.polar.sh/v1");
/** 한국어는 원, 영어는 달러로 받는다. 원은 소수점이 없어서 29000이 29,000원이다 */
const COIN = { ko: "krw", en: "usd" } as const;
const polarHead = (env: Env) => ({ authorization: `Bearer ${env.POLAR_ACCESS_TOKEN}`, "content-type": "application/json", "polar-version": "2026-10" });
const product = (env: Env, plan: "basic" | "standard") => (plan === "basic" ? env.POLAR_PRODUCT_BASIC : env.POLAR_PRODUCT_STANDARD) ?? "";

/** 결제 페이지를 새로 만든다. Polar에 등록한 가격이 우리 화면의 가격과 다르면 열지 않는다.
 *  list: 정가. 낼 금액(due)이 정가와 다르면(연구 사용 동의 쿠폰 20% 할인, 표준으로 올리는 차액) 그 결제에만 쓰는 가격을 함께 보낸다(Polar checkouts의 prices).
 *  alt: 같은 금액의 다른 통화 값(원 주문이면 달러). Polar는 그 결제에만 쓰는 가격에 조직의 기본 통화가 꼭 있어야 받아서(12/17 시험 환경에서 422) 두 통화를 함께 보낸다
 *  kind: upgrade면 기본에서 표준으로 올리는 차액 결제 */
export async function polarCheckout(env: Env, o: { lang: Lang; order: string; plan: "basic" | "standard"; due: number; list?: number; alt?: number; kind?: "upgrade"; email: string; success: string; back: string }, get: Get = fetch): Promise<{ id: string; url: string }> {
  const id0 = product(env, o.plan), own = o.list !== undefined && o.list !== o.due;
  const r = await call(get, `${polar(env)}/checkouts/`, {
    method: "POST",
    headers: polarHead(env),
    body: JSON.stringify({
      products: [id0], success_url: o.success, return_url: o.back, customer_email: o.email, allow_discount_codes: false, currency: COIN[o.lang], locale: o.lang,
      ...(own ? { prices: { [id0]: [{ amount_type: "fixed", price_amount: o.due, price_currency: COIN[o.lang] }, ...(o.alt ? [{ amount_type: "fixed", price_amount: o.alt, price_currency: COIN[o.lang === "ko" ? "en" : "ko"] }] : [])] } } : {}),
      metadata: { order: o.order, plan: o.plan, ...(o.kind ? { kind: o.kind } : {}) },
    }),
  });
  if (r.status >= 500 || r.status === 429) throw new PayError("down", String(r.status));
  const { id, url, amount, total_amount, currency } = r.body;
  // 422면 Polar가 알려 준 까닭(어느 칸이 왜 틀렸는지)을 기록에 남긴다. 비밀값은 들어 있지 않다
  if (r.status !== 201 || !str(id) || !/^https:\/\/([\w-]+\.)?polar\.sh\//.test(str(url))) throw new PayError("setup", `checkout ${r.status}${r.status === 422 ? ` ${JSON.stringify(r.body.detail ?? "").slice(0, 400)}` : ""}`);
  // 세금이 들어 있는 가격(원화)은 낼 금액(total_amount)이 우리 가격과 같다
  if ((amount !== o.due && total_amount !== o.due) || str(currency).toLowerCase() !== COIN[o.lang]) throw new PayError("setup", `price ${String(amount)} ${str(currency)}`);
  return { id: str(id), url: str(url) };
}

/** Polar의 주문 기록 하나를 우리가 쓰는 모양으로. 나라에 따라 세금이 더해지기도 하고 가격 안에 들어 있기도 해서, 세금을 뺀 금액과 낸 금액 중 하나가 우리 가격과 같으면 된다(할인 코드는 막아 두었다) */
export function polarPaid(p: Record<string, unknown>, o: { lang: Lang; due: number }): Paid | null {
  if (p.paid !== true || p.status !== "paid" || ![p.net_amount, p.subtotal_amount, p.total_amount].includes(o.due) || str(p.currency).toLowerCase() !== COIN[o.lang]) return null;
  return { ref: str(p.id), amount: typeof p.total_amount === "number" ? p.total_amount : o.due, currency: o.lang === "ko" ? "KRW" : "USD", receipt: null, at: new Date(str(p.created_at) || Date.now()).toISOString() };
}
/** mine: 우리가 적어 둔 결제 창이 아닐 때(주소로 받은 번호) 그 결제가 이 주문의 것인지 함께 확인한다 */
export async function polarFind(env: Env, o: { lang: Lang; checkout: string; due: number; mine?: { order: string; plan: string } }, get: Get = fetch): Promise<Paid | null> {
  const r = await call(get, `${polar(env)}/orders/?checkout_id=${encodeURIComponent(o.checkout)}`, { headers: polarHead(env) });
  if (r.status !== 200) throw new PayError(r.status === 401 || r.status === 403 ? "setup" : "down", String(r.status));
  const items = Array.isArray(r.body.items) ? (r.body.items as Record<string, unknown>[]) : [];
  const ours = (p: Record<string, unknown>) => { const m = (p.metadata ?? {}) as { order?: string; plan?: string }; return !o.mine || (m.order === o.mine.order && m.plan === o.mine.plan); };
  for (const p of items) if (p.checkout_id === o.checkout && ours(p)) {
    const paid = polarPaid(p, o);
    if (paid) return paid;
  }
  return null;
}

async function polarRefund(env: Env, id: string, why: string, get: Get): Promise<void> {
  const one = await call(get, `${polar(env)}/orders/${encodeURIComponent(id)}`, { headers: polarHead(env) });
  if (one.status !== 200) throw new PayError(one.status >= 500 ? "down" : "setup", String(one.status));
  if (one.body.status === "refunded") return;
  const left = Number(one.body.net_amount ?? 0) - Number(one.body.refunded_amount ?? 0);
  if (!(left > 0)) throw new PayError("no", "nothing left");
  const r = await call(get, `${polar(env)}/refunds/`, { method: "POST", headers: polarHead(env), body: JSON.stringify({ order_id: id, reason: "customer_request", amount: left, comment: why }) });
  if ((r.status === 200 || r.status === 201) && (r.body.status === "succeeded" || r.body.status === "pending")) return;
  throw new PayError(r.status >= 500 ? "down" : "no", String(r.status));
}

const bytes = (s: string) => new TextEncoder().encode(s);
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
/** Polar 웹훅의 서명(Standard Webhooks). 5분 넘게 지난 것은 받지 않는다. 2026-09-08 뒤에 만든 비밀값은 whsec_ 뒤를 풀어 쓰고, 그 앞의 것은 글자 그대로 쓴다 */
export async function polarSigned(secret: string, h: { id?: string; at?: string; sign?: string }, body: string, now = Date.now()): Promise<boolean> {
  if (!secret || !h.id || !h.at || !h.sign || !/^\d{9,11}$/.test(h.at) || Math.abs(now / 1000 - Number(h.at)) > 300) return false;
  const keys: Uint8Array[] = [bytes(secret)];
  try {
    if (secret.startsWith("whsec_")) keys.push(unb64(secret.slice(6)));
  } catch {
    // 풀리지 않으면 글자 그대로만 본다
  }
  for (const raw of keys) {
    const key = await crypto.subtle.importKey("raw", raw as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const sum = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", key, bytes(`${h.id}.${h.at}.${body}`)))));
    if (h.sign.split(" ").some((s) => s.startsWith("v1,") && safeEqual(s.slice(3), sum))) return true;
  }
  return false;
}

/** 전액 환불. 대표가 관리 화면에서 누를 때만 부른다 */
export const refund = (env: Env, o: { provider: "toss" | "polar"; ref: string; why: string }, get: Get = fetch) => (o.provider === "toss" ? tossRefund(env, o.ref, o.why, get) : polarRefund(env, o.ref, o.why, get));
