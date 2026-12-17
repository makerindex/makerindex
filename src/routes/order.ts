// AI 추천 조사의 신청과 결제 주소(개편안 5-5 · 할 일 35·72). 주소·이메일 → 결제 → MakerIndex AI가 사이트를 읽고 질문 쓰기 → 질문 확인 → 조사 시작 → 리포트.
// 주문 저장은 src/db/orders.ts, 결제 회사는 src/lib/pay.ts. 켜지 않은 언어에서는 모든 주소가 없는 페이지로 보인다.
import type { Context, Hono } from "hono";
import { getCookie } from "hono/cookie";
import { checkAddressInput, readHome } from "../db/find-check";
import { isPerson } from "../db/free-ask";
import {
  type Order, type Provider, canUpgrade, changeApply, claimRead, couponFor, createOrder, dueFor, finishOrder, fitQuestions, growQuestions, hasOrders, hostKey, listFor, listOrders, loadOrder, markPaid, markRefunded, markUpgraded, upgradeDue, mergeDraft,
  openCheckout, openTrouble, openUpgrade, orderById, orderByPayment, ordersFake, ordersReady, owesRefund, payHeld, prevFor, providerFor, questionProblem, readAbout, readApply, readLaunch, readQuestions, readWho, reading, redraft,
  saveAbout, saveOwner, saveOwnerLine, saveQuestions, saveRead, saveSearchToken, saveWho, seeTrouble, setCheckout, setStats, setTrouble, setUpCheckout, startOrder, takeStart, understand, unstartedOrders, writeDraft,
} from "../db/orders";
import { detectTold } from "../db/order-told";
import { takeQuota } from "../db/publish";
import { cleanEmail } from "../db/reports";
import { eraseReport, readUpload, saveReport, UPLOAD_MAX } from "../db/order-report";
import { createSearchLink, loadSearchLink } from "../db/search-link";
import { hasBrowserSignal, isSelfTest, recordUsage, webSource } from "../db/usage";
import { cardForSite, cardLinesFor, checkDns, checkFile, checkMeta, findSiteLine } from "../db/verify";
import type { Env } from "../env";
import { type Lang, pathFor } from "../i18n";
import { designLevel } from "../lib/design";
import { type Mail, sendMail, tellOperator } from "../lib/mail";
import { utcDay } from "../lib/time";
import { type Get, type Paid, PayError, polarCheckout, polarFind, polarPaid, polarSigned, refund, tossConfirm, tossState } from "../lib/pay";
import type { OrderAdmin } from "../views/admin";
import { couponMail, doneMail, operatorMail, paidMail, refundedMail, reminderMail, strayMail } from "../views/order-mail";
import { pick } from "../views/v2/layout";
import { ORDER_PATH, START_PATH, day, editPage, makingPage, orderNo, payPage, planName, startPage } from "../views/v2/order";
import { type OrderView, aboutPage, donePage, expiredPage, refundedPage, reviewPage, runningPage, waitingPage, whoPage } from "../views/v2/order-after";
import { SEARCH_PATH } from "../views/v2/search-link";
import { currentOwner, sameOrigin } from "./auth";
import { ownReport, sharedReport } from "./order-report";
import { searchOn } from "./search-link";

type App = Hono<{ Bindings: Env }>;
type C = Context<{ Bindings: Env }>;
const base = (env: Env) => env.PUBLIC_BASE_URL.replace(/\/$/, "");
export const ordersOn = (env: Env, lang: Lang) => designLevel(env) > 0 && ordersReady(env, lang);
const urlOf = (env: Env, o: Order) => `${base(env)}${pathFor(o.lang, `${ORDER_PATH}/${o.token}`)}`;
const adminUrl = (env: Env) => `${base(env)}/admin#orders`;
const later = (c: C, p: Promise<unknown>) => c.executionCtx.waitUntil(p.catch((err) => console.error("order", err instanceof Error ? err.message : err)));
/** 다음 조사 20% 할인으로 신청하는 주소(쿠폰을 준 주문 번호와 같은 사이트) */
const againUrl = (env: Env, o: Order) => `${base(env)}${pathFor(o.lang, START_PATH)}?coupon=${encodeURIComponent(o.id)}&site=${encodeURIComponent(o.site)}`;
const COUPON_ID = /^mi-\d{8}-[a-z0-9]{6}$/;
const SAID = ["about", "who", "upgraded", "drafts", "saved", "consent", "noconsent", "updown"] as const;

/** 어느 단계까지 오는지 횟수만 센다(날짜와 단계, 온 곳). 누가 왔는지와 주문 주소는 남기지 않는다 */
const tally = (c: C, what: string, source: string) => later(c, recordUsage(c.env.DB, utcDay(), "web", what, source));

/** 결제가 확인됐을 때: 한 번만 바꾸고, 바뀐 때만 메일을 보낸다 */
async function settle(c: C, order: Order, provider: Provider, paid: Paid): Promise<void> {
  const first = await markPaid(c.env.DB, order, provider, paid);
  const now = (await orderById(c.env.DB, order.id))!;
  if (first) tally(c, "order_paid", "pay");
  if (first) later(c, Promise.all([sendMail(c.env, now.email, paidMail(now, urlOf(c.env, now))), tellOperator(c.env, operatorMail(now, "paid", adminUrl(c.env)))]));
  else if (now.trouble && now.trouble !== order.trouble) later(c, tellOperator(c.env, operatorMail(now, "trouble", adminUrl(c.env))));
}

/** 결제한 뒤 처음 한 번: 사이트의 첫 페이지를 읽고 서비스를 정리한 다음 질문을 쓴다. 읽지 못해도 주소로 이름을 짐작하고 빈칸은 고객이 채운다 */
async function readSite(env: Env, o: Order, get: Get): Promise<void> {
  const home = await readHome(o.site, get).catch(() => null);
  const r = await understand(env, o, home?.read ?? null).catch(() => ({ name: hostKey(o.site), aliases: [], about: "", who: "", needs: [] }));
  const qs = await writeDraft(env, { ...o, ...r }).catch(() => fitQuestions([], o.plan));
  await saveRead(env.DB, o, r, qs);
}

/** 표준으로 올리는 차액이 확인됐을 때. 질문 20개로 늘리고(write: 새 초안을 쓸 시간이 있을 때), 이미 시작했거나 다른 결제가 있으면 대표가 확인한다 */
async function settleUpgrade(c: C, o: Order, paid: Paid, write: boolean): Promise<boolean> {
  const fresh = write ? await writeDraft(c.env, { ...o, plan: "standard" }).catch(() => []) : [];
  if (await markUpgraded(c.env.DB, o, paid, growQuestions(o, o.questions, fresh))) {
    tally(c, "order_upgraded", "pay");
    const now = (await orderById(c.env.DB, o.id))!;
    if (!write) later(c, fillBlanks(c.env, now));
    later(c, tellOperator(c.env, operatorMail(now, "upgraded", adminUrl(c.env))));
    return true;
  }
  const now = await orderById(c.env.DB, o.id);
  if (now && now.up_ref !== paid.ref) {
    const trouble = `표준으로 올리는 차액이 들어왔는데 주문에 반영하지 못했어요. 차액을 환불해 주세요: ${paid.ref}`;
    await setTrouble(c.env.DB, o.id, trouble);
    later(c, tellOperator(c.env, operatorMail({ ...now, trouble }, "trouble", adminUrl(c.env))));
  }
  return false;
}
/** 알림으로 먼저 올린 주문: 빈칸만 새 초안으로 채운다(초안 횟수는 쓰지 않는다) */
async function fillBlanks(env: Env, o: Order): Promise<void> {
  const fresh = await writeDraft(env, o);
  const now = await orderById(env.DB, o.id);
  if (now && now.state === "paid") await saveQuestions(env.DB, now, mergeDraft(now.questions, fresh));
}

/** get: 결제 회사와 사이트에 다녀오는 함수(시험에서 바꿔 끼운다) */
export function registerOrders(app: App, isBot: (ua: string | undefined) => boolean, get: Get = (u, i) => fetch(u, i)) {
  const count = (c: C, what: string) => {
    if (isBot(c.req.header("user-agent"))) return;
    const from = webSource(c.req.header("referer"), new URL(c.req.url));
    tally(c, what, isSelfTest(c.req, getCookie(c, "mi_self")) ? "self" : from === "direct" && !hasBrowserSignal(c.req) ? "nosignal" : from);
  };
  for (const lang of ["en", "ko"] as const) {
    const l = pick(lang), start = pathFor(lang, START_PATH), at = pathFor(lang, ORDER_PATH);
    const page = (c: C) => ({ lang, baseUrl: base(c.env) });
    const person = (c: C) => (c.env.TURNSTILE_SITE_KEY && c.env.TURNSTILE_SECRET_KEY ? c.env.TURNSTILE_SITE_KEY : undefined);
    const fields = async (c: C) => (await c.req.parseBody({ all: true })) as Record<string, unknown>;
    const want = (form: Record<string, unknown>) => readApply(form, checkAddressInput, cleanEmail);
    /** 할인 쿠폰 링크로 왔을 때: 쓸 수 있는 쿠폰이면 그 주문 번호(메일은 결제할 때 맞춰 본다) */
    const couponLink = async (c: C, v: unknown) => {
      const id = typeof v === "string" ? v.trim().toLowerCase() : "";
      return COUPON_ID.test(id) && (await couponFor(c.env.DB, "", new Date(), id)) ? id : null;
    };

    // ── 신청: 주소·이메일·상품만 받고 바로 결제로 ──
    app.get(start, async (c, next) => {
      // 한쪽 언어만 열었을 때: 다른 언어로 온 사람은 요금 페이지의 메일 신청으로
      if (!ordersOn(c.env, lang)) return ordersOn(c.env, lang === "ko" ? "en" : "ko") ? c.redirect(`${pathFor(lang, "/pricing")}#apply`, 302) : next();
      count(c, "audit-start");
      const typed = c.req.query("site") ? checkAddressInput(c.req.query("site")!) : null, coupon = await couponLink(c, c.req.query("coupon"));
      return c.html(startPage({ ...page(c), path: START_PATH, action: start, plan: c.req.query("plan") === "standard" ? "standard" : "basic", values: { site: typed ?? "" }, from: !!typed && c.req.query("from") === "check", coupon, siteKey: person(c), by: providerFor(c.env, lang) }));
    });
    app.post(start, async (c, next) => {
      if (!ordersOn(c.env, lang)) return next();
      if (!sameOrigin(c) || isBot(c.req.header("user-agent"))) return c.text("Forbidden", 403);
      c.header("Cache-Control", "no-store");
      const form = await fields(c), { apply: a, bad } = want(form), asked = await couponLink(c, form.coupon);
      const back = (o: { bad?: typeof bad; problem?: "person" | "day" | "coupon"; coupon?: string | null }, status: 400 | 422 | 429) => c.html(startPage({ ...page(c), path: START_PATH, action: start, plan: a.plan, values: a, siteKey: person(c), coupon: asked, by: providerFor(c.env, lang), ...o }), status);
      if (bad.length) return back({ bad }, 422);
      if (person(c) && !(await isPerson(c.env, form["cf-turnstile-response"], get))) return back({ problem: "person" }, 400);
      // 쿠폰은 받은 메일로 신청할 때만 쓴다. 맞지 않으면 할인 없는 금액을 먼저 보여 주고 다시 누르게 한다
      const coupon = asked ? ((await couponFor(c.env.DB, a.email, new Date(), asked))?.id ?? null) : null;
      if (asked && !coupon) return back({ problem: "coupon", coupon: null }, 422);
      if (!(await takeStart(c.env.DB, c.req.header("cf-connecting-ip")))) return back({ problem: "day" }, 429);
      const order = await createOrder(c.env.DB, lang, a, coupon);
      count(c, "order_made");
      return checkout(c, order);
    });

    // ── 주문 하나 ──
    /** 주문을 찾고, 다른 언어로 만든 주문이면 그 언어의 주소로 보낸다 */
    const find = async (c: C): Promise<Order | Response | null> => {
      if (designLevel(c.env) === 0) return null;
      c.header("Cache-Control", "no-store");
      c.header("X-Robots-Tag", "noindex");
      const o = await loadOrder(c.env.DB, c.req.param("token") ?? "");
      if (!o) return null;
      return o.lang === lang ? o : c.redirect(new URL(c.req.url).pathname.replace(at, pathFor(o.lang, ORDER_PATH)), 302);
    };
    const here = (o: Order, rest = "") => `${at}/${o.token}${rest}`;
    const view = (c: C, o: Order): OrderView => ({ ...page(c), path: `${ORDER_PATH}/${o.token}`, order: o, mail: !!c.env.EMAIL, search: searchOn(c.env) });
    const said = (c: C) => (SAID as readonly string[]).includes(c.req.query("said") ?? "") ? (c.req.query("said") as OrderView["said"]) : undefined;
    const show = async (c: C, o: Order, more: Partial<OrderView> = {}) => {
      const v = { ...view(c, o), said: said(c), ...more };
      if (o.state === "paid") {
        if (owesRefund(o)) return expiredPage(v);
        if (!o.read_at) return makingPage({ ...v, action: here(o, "/read"), busy: reading(o) });
        return reviewPage(v);
      }
      if (o.state === "started") return runningPage(v);
      if (o.state === "done") {
        const prev = o.prev_id ? await orderById(c.env.DB, o.prev_id) : null;
        return donePage({ ...v, prevDay: prev?.done_at ? day(lang, prev.done_at) : null });
      }
      return refundedPage(v);
    };
    const open = (path: string, run: (c: C, o: Order) => Promise<Response> | Response) =>
      app.get(`${at}/:token${path}`, async (c, next) => {
        const o = await find(c);
        return o instanceof Response ? o : o ? run(c, o) : next();
      });
    const send = (path: string, run: (c: C, o: Order) => Promise<Response> | Response) =>
      app.post(`${at}/:token${path}`, async (c, next) => {
        if (!sameOrigin(c)) return c.text("Forbidden", 403);
        const o = await find(c);
        return o instanceof Response ? o : o ? run(c, o) : next();
      });

    // ── 결제 ──
    /** 맞지 않는 결제가 들어와 확인하는 동안에는 결제 화면 대신 안내를 보인다 */
    const held = (c: C, o: Order) => c.html(waitingPage({ ...page(c), path: `${ORDER_PATH}/${o.token}`, order: o, held: true }));
    /** 결제 창을 연다: Polar는 그 결제 페이지로, 토스는 결제 창을 띄우는 화면으로, 내 PC의 시험 모드는 돈 없이 결제한 것으로 */
    const checkout = async (c: C, o: Order): Promise<Response> => {
      if (payHeld(o)) return held(c, o);
      const by = providerFor(c.env, lang), pay = await openCheckout(c.env.DB, o, by), fail = c.redirect(`${here(o)}?fail=down`, 303);
      if (!pay) return fail;
      if (ordersFake(c.env)) return c.redirect(`${here(o, "/paid")}?fake=1`, 303);
      if (by === "toss") return c.redirect(here(o, "/pay"), 303);
      try {
        const now = (await orderById(c.env.DB, o.id))!;
        const made = await polarCheckout(c.env, { lang, order: o.id, plan: now.plan, due: pay.due, list: listFor(now), alt: dueFor({ ...now, lang: lang === "ko" ? "en" : "ko" }), email: now.email, success: `${base(c.env)}${here(o, "/paid")}?checkout_id={CHECKOUT_ID}`, back: `${base(c.env)}${here(o)}` }, get);
        await setCheckout(c.env.DB, o.id, made.id);
        return c.redirect(made.url, 303);
      } catch (err) {
        console.error("polar checkout", err instanceof Error ? err.message : err);
        return fail;
      }
    };
    /** 결제를 마치지 않고 돌아왔을 때: 같은 신청 화면에서 고쳐 다시 결제한다. 쿠폰은 아직 쓸 수 있을 때만 */
    const draftPage = async (c: C, o: Order, more: { bad?: ReturnType<typeof want>["bad"]; values?: { site: string; email: string }; plan?: "basic" | "standard" } = {}, status: 200 | 422 = 200) => {
      const coupon = o.coupon_from && (await couponFor(c.env.DB, more.values?.email ?? o.email, new Date(), o.coupon_from, o.id)) ? o.coupon_from : null;
      const plan = more.plan ?? (c.req.query("plan") === "standard" ? "standard" : c.req.query("plan") === "basic" ? "basic" : o.plan);
      return c.html(startPage({ ...page(c), path: `${ORDER_PATH}/${o.token}`, action: here(o, "/pay"), plan, values: more.values ?? o, bad: more.bad, coupon, draft: true, problem: c.req.query("fail") === "down" ? "down" : undefined, by: providerFor(c.env, lang) }), status);
    };

    open("", async (c, o) => (o.state === "draft" ? (payHeld(o) ? held(c, o) : draftPage(c, o)) : c.html(await show(c, o))));
    open("/edit", (c, o) => c.redirect(here(o), 302));

    open("/pay", (c, o) => {
      if (payHeld(o)) return held(c, o);
      if (o.state !== "draft" || !ordersOn(c.env, lang) || providerFor(c.env, lang) !== "toss") return c.redirect(here(o), 302);
      // 토스에서 실패하고 돌아오면 code가 붙는다. 고객이 직접 닫은 것은 오류로 보이지 않게 한다
      const code = c.req.query("code"), fail = c.req.query("fail");
      const error = fail === "down" ? "down" : fail || (code && code !== "PAY_PROCESS_CANCELED") ? "no" : undefined;
      count(c, "order_pay");
      return c.html(payPage({ ...view(c, o), path: `${ORDER_PATH}/${o.token}/pay`, error, by: "toss" }));
    });
    send("/pay", async (c, o) => {
      const form = await fields(c);
      // 토스 결제 창: 화면의 스크립트가 JSON으로 묻는다
      if (form.js === "1") {
        const down = l("결제 회사에 연결하지 못했어요. 잠시 뒤에 다시 해 주세요.", "We couldn't reach the payment provider. Please try again in a moment.");
        if (o.state !== "draft") return c.json({ url: here(o) });
        if (payHeld(o)) return c.json({ url: here(o, "/pay") });
        if (!ordersOn(c.env, lang) || providerFor(c.env, lang) !== "toss") return c.json({ message: down }, 503);
        const pay = await openCheckout(c.env.DB, o, "toss");
        if (!pay) return c.json({ message: down }, 409);
        return c.json({ toss: { clientKey: c.env.TOSS_CLIENT_KEY, amount: pay.due, orderId: pay.ref, orderName: `AI 추천 조사 ${planName("ko", o.plan)}`, successUrl: `${base(c.env)}${here(o, "/paid")}`, failUrl: `${base(c.env)}${here(o, "/pay")}`, email: o.email } });
      }
      if (o.state !== "draft") return c.redirect(here(o), 303);
      if (payHeld(o)) return held(c, o);
      if (!ordersOn(c.env, lang)) return c.redirect(`${here(o)}?fail=down`, 303);
      const { apply: a, bad } = want(form);
      if (bad.length) return draftPage(c, o, { bad, values: a, plan: a.plan }, 422);
      const coupon = o.coupon_from && (await couponFor(c.env.DB, a.email, new Date(), o.coupon_from, o.id)) ? o.coupon_from : null;
      if (a.site !== o.site || a.email !== o.email || a.plan !== o.plan || coupon !== o.coupon_from) await changeApply(c.env.DB, o, a, coupon);
      return checkout(c, (await orderById(c.env.DB, o.id))!);
    });
    // 결제 화면에서 돌아온 곳. 화면의 값은 믿지 않고 결제 회사에 확인한다
    open("/paid", async (c, o) => {
      if (o.state !== "draft") return c.redirect(here(o), 303);
      if (payHeld(o)) return held(c, o);
      // 결제 창을 연 뒤 다른 창에서 내용을 바꿨거나 새 결제 창을 열었으면 번호가 다르다. 이 주문의 결제인지 확인하고, 아니면 다시 결제하게 하지 않고 기다리게 한다
      const from = c.req.query("checkout_id") ?? "", other = /^[\w-]{8,80}$/.test(from) && from !== o.checkout_ref;
      if (other) {
        const paid = await polarFind(c.env, { lang, checkout: from, due: o.due ?? dueFor(o), mine: { order: o.id, plan: o.plan } }, get).catch(() => null);
        if (!paid) return c.html(waitingPage({ ...page(c), path: `${ORDER_PATH}/${o.token}`, order: o }));
        await settle(c, o, "polar", paid);
        return c.redirect(here(o), 303);
      }
      if (!o.checkout_ref || !o.due) return c.redirect(here(o), 303);
      try {
        let paid: Paid | null = null;
        if (ordersFake(c.env) && c.req.query("fake") === "1") paid = { ref: `fake-${o.checkout_ref}`, amount: o.due, currency: lang === "ko" ? "KRW" : "USD", receipt: null, at: new Date().toISOString() };
        else if (o.provider === "toss") {
          const key = c.req.query("paymentKey") ?? "";
          if (!key || c.req.query("orderId") !== o.checkout_ref || Number(c.req.query("amount")) !== o.due) return c.redirect(here(o, "/pay?fail=no"), 303);
          paid = await tossConfirm(c.env, { key, ref: o.checkout_ref, due: o.due }, get);
        } else paid = await polarFind(c.env, { lang, checkout: o.checkout_ref, due: o.due }, get);
        if (paid) {
          await settle(c, o, o.provider!, paid);
          return c.redirect(here(o), 303);
        }
      } catch (err) {
        if (err instanceof PayError && err.kind === "no") return c.redirect(o.provider === "toss" ? here(o, "/pay?fail=no") : here(o), 303);
        console.error("order paid", err instanceof Error ? err.message : err);
      }
      // 답을 받지 못했거나 아직 확인되지 않음: 다시 결제하게 하지 않고 같은 주소를 몇 초마다 다시 연다
      return c.html(waitingPage({ ...page(c), path: `${ORDER_PATH}/${o.token}`, order: o }));
    });

    // ── 결제한 뒤: 사이트를 읽고 질문 쓰기 ──
    send("/read", async (c, o) => {
      if (o.state === "paid" && !o.read_at && (await claimRead(c.env.DB, o))) await readSite(c.env, o, get);
      return c.redirect(here(o), 303);
    });
    const ready = (o: Order) => o.state === "paid" && !!o.read_at && !owesRefund(o);
    open("/about", (c, o) => (ready(o) ? c.html(aboutPage({ ...view(c, o), path: `${ORDER_PATH}/${o.token}/about` })) : c.redirect(here(o), 302)));
    send("/about", async (c, o) => {
      if (!ready(o)) return c.redirect(here(o), 303);
      await saveAbout(c.env.DB, o, readAbout(await fields(c), o));
      return c.redirect(`${here(o)}?said=about`, 303);
    });
    open("/who", (c, o) => (ready(o) ? c.html(whoPage({ ...view(c, o), path: `${ORDER_PATH}/${o.token}/who` })) : c.redirect(here(o), 302)));
    send("/who", async (c, o) => {
      if (!ready(o)) return c.redirect(here(o), 303);
      const w = readWho(await fields(c));
      await saveWho(c.env.DB, o, w);
      return c.redirect(`${here(o)}?said=${(await redraft(c.env, { ...o, ...w })) ? "who" : "drafts"}`, 303);
    });

    // ── 질문 고치기 ──
    const edit = (c: C, o: Order, more: Parameters<typeof editPage>[0] extends infer P ? Partial<P> : never = {}) => editPage({ ...view(c, o), path: `${ORDER_PATH}/${o.token}/questions`, saved: c.req.query("saved") === "1", problem: c.req.query("drafts") === "0" ? "drafts" : null, ...more });
    open("/questions", (c, o) => (ready(o) ? c.html(edit(c, o)) : c.redirect(here(o), 302)));
    send("/questions", async (c, o) => {
      if (!ready(o)) return c.redirect(here(o), 303);
      const form = await fields(c), seen = here(o, "/questions");
      if (form.do === "draft") return c.redirect((await redraft(c.env, o)) ? seen : `${seen}?drafts=0`, 303);
      // 빈칸만 채우기(할 일 65): 적은 것은 두고 빈칸만 새 초안으로
      if (form.do === "fill") return c.redirect((await redraft(c.env, o, new Date(), readQuestions(form.q, o.plan))) ? seen : `${seen}?drafts=0`, 303);
      const qs = fitQuestions(readQuestions(form.q, o.plan), o.plan);
      if (!(await saveQuestions(c.env.DB, o, qs))) return c.redirect(here(o), 303);
      if (form.do !== "next") return c.redirect(`${seen}?saved=1`, 303);
      const problem = questionProblem(o, qs);
      if (problem) return c.html(edit(c, { ...o, questions: qs }, { problem, saved: false }), 422);
      return c.redirect(`${here(o)}?said=saved`, 303);
    });

    // ── 표준으로 올리기(시작하기 전, 차액만) ──
    send("/upgrade", async (c, o) => {
      if (!ready(o) || !canUpgrade(o) || !ordersOn(c.env, lang)) return c.redirect(here(o), 303);
      const due = await openUpgrade(c.env.DB, o);
      if (due === null) return c.redirect(here(o), 303);
      if (ordersFake(c.env)) return c.redirect(`${here(o, "/upgraded")}?fake=1`, 303);
      try {
        const made = await polarCheckout(c.env, { lang, order: o.id, plan: "standard", due, list: listFor({ ...o, plan: "standard" }), alt: upgradeDue({ ...o, lang: lang === "ko" ? "en" : "ko" }), kind: "upgrade", email: o.email, success: `${base(c.env)}${here(o, "/upgraded")}?checkout_id={CHECKOUT_ID}`, back: `${base(c.env)}${here(o)}` }, get);
        await setUpCheckout(c.env.DB, o.id, made.id);
        return c.redirect(made.url, 303);
      } catch (err) {
        console.error("polar upgrade", err instanceof Error ? err.message : err);
        return c.redirect(`${here(o)}?said=updown`, 303);
      }
    });
    open("/upgraded", async (c, o) => {
      if (o.up_ref) return c.redirect(`${here(o)}?said=upgraded`, 303);
      if (o.state !== "paid" || !o.up_due) return c.redirect(here(o), 303);
      let paid: Paid | null = null;
      if (ordersFake(c.env) && c.req.query("fake") === "1") paid = { ref: `fake-up-${o.id}`, amount: o.up_due, currency: lang === "ko" ? "KRW" : "USD", receipt: null, at: new Date().toISOString() };
      else if (o.up_checkout) paid = await polarFind(c.env, { lang, checkout: o.up_checkout, due: o.up_due }, get).catch(() => null);
      if (!paid) return c.html(waitingPage({ ...page(c), path: `${ORDER_PATH}/${o.token}`, order: o }));
      return c.redirect(`${here(o)}${(await settleUpgrade(c, o, paid, true)) ? "?said=upgraded" : ""}`, 303);
    });

    // ── 조사 시작 ──
    send("/start", async (c, o) => {
      if (!ready(o)) return c.redirect(here(o), 303);
      if (questionProblem(o, o.questions)) return c.html(await show(c, o, { problem: true }), 422);
      const form = await fields(c);
      // Google·Bing 등록은 묻지 않고 사이트에서 찾는다(못 찾으면 모름). 같은 메일·같은 사이트로 1년 안에 받은 리포트가 있으면 전후 비교
      const [told, prev] = await Promise.all([detectTold(o.site, get).catch(() => ({ google: "unknown", bing: "unknown", brave: "unknown" }) as const), prevFor(c.env.DB, o)]);
      if (await startOrder(c.env.DB, o, new Date(), { told, launched: readLaunch(form.launch_y, form.launch_m), prev })) {
        count(c, "order_run");
        const now = (await orderById(c.env.DB, o.id))!;
        later(c, tellOperator(c.env, operatorMail(now, "started", adminUrl(c.env))));
      }
      return c.redirect(here(o), 303);
    });
    // 조사에서 주인 확인을 마쳤으면 MakerIndex 카드 소유자 확인으로: 카드가 있으면 그 확인 화면, 없으면 올리기(주소 채움)
    open("/card", async (c, o) => {
      if (!o.owner_proof) return c.redirect(here(o), 302);
      const slug = await cardForSite(c.env.DB, o.site);
      return c.redirect(slug ? pathFor(o.lang, `/dashboard/tools/${slug}/verify`) : `${pathFor(o.lang, "/submit")}?url=${encodeURIComponent(o.site)}`, 302);
    });
    send("/owner", async (c, o) => {
      if (o.state !== "paid" || !o.owner_token) return c.redirect(here(o), 303);
      if ((await fields(c)).agree !== "1") return c.html(await show(c, o, { owner: "agree" }), 422);
      const host = new URL(o.site).hostname.toLowerCase();
      if (await takeQuota(c.env.DB, "repo_quota", "key", `owner:${o.id}`, 30)) {
        for (const [how, check] of [["file", checkFile], ["meta", checkMeta], ["dns", checkDns]] as const)
          if ((await check(host, o.owner_token)) === null) {
            await saveOwner(c.env.DB, o.id, how, true);
            return c.redirect(`${here(o)}#owner-title`, 303);
          }
        // 카드 소유자 확인을 마친 주인이 로그인해 있으면, 그때 넣은 줄로도 확인한다(고객 행동 지도 7번)
        const me = await currentOwner(c);
        if (me)
          for (const token of (await cardLinesFor(c.env.DB, me.id, host)).slice(0, 3)) {
            const hit = await findSiteLine(host, token);
            if (hit) {
              await saveOwnerLine(c.env.DB, o.id, token, hit.proof);
              return c.redirect(`${here(o)}#owner-title`, 303);
            }
          }
      }
      return c.html(await show(c, o, { owner: "fail" }), 422);
    });
    send("/search", async (c, o) => {
      if ((o.state !== "paid" && o.state !== "started") || !searchOn(c.env)) return c.redirect(here(o), 303);
      let token = o.search_token;
      if (!token || !(await loadSearchLink(c.env.DB, token))) {
        token = await createSearchLink(c.env.DB, { label: orderNo(o), site: o.site, lang });
        await saveSearchToken(c.env.DB, o.id, token);
      }
      return c.redirect(pathFor(lang, `${SEARCH_PATH}/${token}`), 303);
    });

    // ── 리포트를 받은 뒤: 연구 사용 동의(다음 조사 20% 할인 쿠폰) ──
    send("/consent", async (c, o) => {
      if (o.state !== "done" || !o.report_url) return c.redirect(here(o), 303);
      const on = (await fields(c)).on === "1";
      if (await setStats(c.env.DB, o, on)) later(c, sendMail(c.env, o.email, couponMail((await orderById(c.env.DB, o.id))!, againUrl(c.env, o))));
      return c.redirect(`${here(o)}?said=${on ? "consent" : "noconsent"}#consent`, 303);
    });
    ownReport(open, send);
    sharedReport(app, lang);
  }

  // ── 결제 회사의 알림. 고객이 화면을 닫아도 결제가 빠지지 않게 한다 ──
  app.post("/webhooks/toss", async (c) => {
    const body = (await c.req.json().catch(() => null)) as { data?: { orderId?: unknown; paymentKey?: unknown } } | null;
    const ref = String(body?.data?.orderId ?? ""), key = String(body?.data?.paymentKey ?? ""), id = /^(mi-\d{8}-[a-z0-9]{6})-\d{1,2}$/.exec(ref)?.[1];
    if (!id || !key || key.length > 300) return c.text("ignored");
    // 설정이 잠시 빠져도 알림을 잃지 않게 다시 보내 달라고 한다
    if (!c.env.TOSS_SECRET_KEY) return c.text("off", 503);
    const o = await orderById(c.env.DB, id);
    if (!o || o.provider !== "toss") return c.text("ignored");
    try {
      // 알림의 글은 믿지 않고 비밀 키로 실제 상태를 조회한다(서명 확인보다 확실하다)
      const r = await tossState(c.env, { key, ref, due: o.amount ?? o.due ?? dueFor(o) }, get);
      if (r.paid && o.payment_ref !== key) await settle(c, o, "toss", r.paid);
      if (r.canceled && o.payment_ref === key) await refunded(c, o);
      if (r.odd) {
        const now = { ...o, trouble: `결제한 금액이 주문과 달라요: ${key}` };
        await setTrouble(c.env.DB, o.id, now.trouble);
        later(c, tellOperator(c.env, operatorMail(now, "trouble", adminUrl(c.env))));
      }
      return c.text("ok");
    } catch {
      return c.text("retry", 503);
    }
  });
  app.post("/webhooks/polar", async (c) => {
    if (!c.env.POLAR_WEBHOOK_SECRET) return c.text("off", 503);
    const raw = await c.req.text();
    if (!(await polarSigned(c.env.POLAR_WEBHOOK_SECRET, { id: c.req.header("webhook-id"), at: c.req.header("webhook-timestamp"), sign: c.req.header("webhook-signature") }, raw))) return c.text("bad signature", 403);
    const e = JSON.parse(raw) as { type?: string; data?: Record<string, unknown> }, d = e.data ?? {}, meta = (d.metadata ?? {}) as { order?: string; plan?: string; kind?: string };
    // 환불을 요청한 뒤 카드 회사에서 거절된 경우: 고객에게는 이미 환불했다고 알렸으므로 대표가 바로 알아야 한다
    if (e.type === "refund.updated" && (d.status === "failed" || d.status === "canceled") && typeof d.order_id === "string") {
      const late = await orderByPayment(c.env.DB, d.order_id);
      if (late) {
        const trouble = `환불이 되지 않았어요. Polar 화면에서 확인해 주세요: ${String(d.id)}`;
        await setTrouble(c.env.DB, late.id, trouble);
        later(c, tellOperator(c.env, operatorMail({ ...late, trouble }, "trouble", adminUrl(c.env))));
      }
      return c.text("ok");
    }
    const o = meta.order ? await orderById(c.env.DB, meta.order) : null;
    if (!o) {
      // 우리 신청을 거치지 않고 결제됐다(예: Polar의 결제 링크). 돈을 받았으면 대표가 알아야 한다
      if (e.type === "order.paid" && Number(d.total_amount) > 0) later(c, tellOperator(c.env, strayMail(String(d.id))));
      return c.text("ignored");
    }
    // 기본에서 표준으로 올리는 차액: 화면으로 돌아오지 않아도 올린다. 새 질문은 나중에 채운다
    if (meta.kind === "upgrade") {
      if (e.type === "order.paid" && o.up_ref !== d.id) {
        const paid = o.up_due ? polarPaid(d, { lang: o.lang, due: o.up_due }) : null;
        if (paid && meta.plan === "standard") await settleUpgrade(c, o, paid, false);
        else {
          await setTrouble(c.env.DB, o.id, `표준으로 올리는 차액이 주문과 달라요: ${String(d.id)}`);
          later(c, tellOperator(c.env, operatorMail({ ...o, trouble: "표준으로 올리는 차액이 주문과 달라요." }, "trouble", adminUrl(c.env))));
        }
      }
      return c.text("ok");
    }
    if (e.type === "order.paid") {
      const paid = polarPaid(d, { lang: o.lang, due: o.due ?? dueFor(o) });
      if (paid && meta.plan === o.plan) await settle(c, o, "polar", paid);
      else if (o.payment_ref !== d.id) {
        await setTrouble(c.env.DB, o.id, `결제한 금액이나 상품이 주문과 달라요: ${String(d.id)}`);
        later(c, tellOperator(c.env, operatorMail({ ...o, trouble: "결제한 금액이나 상품이 주문과 달라요." }, "trouble", adminUrl(c.env))));
      }
    }
    if (e.type === "order.refunded" && d.status === "refunded" && o.payment_ref === d.id) await refunded(c, o);
    return c.text("ok");
  });
}

/** 돈을 돌려준 뒤: 환불했다고 적는다. 이미 적었으면 null */
const settleRefund = async (env: Env, o: Order) => ((await markRefunded(env.DB, o.id)) ? orderById(env.DB, o.id) : null);
const tellRefunded = (env: Env, o: Order) => sendMail(env, o.email, refundedMail(o, urlOf(env, o)));
async function refunded(c: C, o: Order): Promise<void> {
  const now = await settleRefund(c.env, o);
  if (now) later(c, tellRefunded(c.env, now));
}
/** 결제 회사에 전액 환불을 요청한다. 표준으로 올린 차액도 함께 돌려준다. 성공하지 않으면 던진다(이미 돌려준 결제는 건너뛰어 다시 불러도 된다) */
async function giveBack(env: Env, o: Order, get: Get): Promise<void> {
  if (!o.payment_ref || !o.provider) throw new Error("no payment");
  const why = o.lang === "ko" ? "고객 요청 또는 환불 안내에 따른 환불" : "Refund under our refund policy";
  for (const ref of [o.payment_ref, o.up_ref]) if (ref && !(ordersFake(env) && ref.startsWith("fake-"))) await refund(env, { provider: ref === o.up_ref ? "polar" : o.provider, ref, why }, get);
}

// ── 관리 화면에서 부르는 것 ──
/** 처리할 것이 있나: 새 주문을 받고 있거나, 받지 않더라도 남은 주문이 있을 때 */
const working = async (env: Env) => ordersOn(env, "ko") || ordersOn(env, "en") || hasOrders(env.DB);
/** 주문 목록과 할 일. 주문을 받은 적이 없으면 칸을 보이지 않는다. find: 주문 번호로 찾기 */
export async function adminOrders(env: Env, find?: string): Promise<OrderAdmin | undefined> {
  if (!(await working(env))) return undefined;
  const id = (find ?? "").trim().toLowerCase().slice(0, 40), { orders, drafts } = await listOrders(env.DB, id);
  return { drafts, find: id.toUpperCase(), list: orders.map((order) => ({ order, url: urlOf(env, order), why: orderWhy(order) })) };
}
/** 리포트를 올려 끝내기, 고객이 부탁한 리포트 지우기, 전액 환불, 확인한 문제 지우기. 대표인지는 부르는 쪽(routes/trust.ts)에서 확인한다 */
export async function adminOrder(c: C, id: string, op: string, form: Record<string, unknown>, get: Get = (u, i) => fetch(u, i)): Promise<{ said: string; bad?: boolean }> {
  const o = await orderById(c.env.DB, id), no = o ? orderNo(o) : id;
  if (!o) return { said: "주문을 찾을 수 없어요.", bad: true };
  if (op === "done") {
    if (o.state !== "started" && o.state !== "done") return { said: `${no} 주문은 조사 중이 아니라서 바꾸지 않았어요.`, bad: true };
    if (!(form.file instanceof File) || !form.file.size) return { said: "리포트 파일을 골라 주세요. 조사 폴더의 report/upload.ndjson이에요.", bad: true };
    if (form.file.size > UPLOAD_MAX) return { said: "파일이 너무 커요. 8MB까지 올릴 수 있어요.", bad: true };
    const up = readUpload(await form.file.text(), o);
    if (typeof up === "string") return { said: up, bad: true };
    await saveReport(c.env.DB, id, up);
    const r = await finishOrder(c.env.DB, id, `${urlOf(c.env, o)}/report`), short = up.missing ? ` 답이 ${up.missing}개 모자란 리포트예요.` : "";
    if (!r) return { said: `${no} 주문은 조사 중이 아니라서 바꾸지 않았어요.`, bad: true };
    const now = (await orderById(c.env.DB, id))!, sent = r === "new" && (await sendMail(c.env, now.email, doneMail(now, urlOf(c.env, now))));
    return { said: (r === "changed" ? `${no} 주문의 리포트를 바꿨어요.` : sent ? `${no} 주문을 끝내고 고객에게 메일을 보냈어요.` : `${no} 주문을 끝냈어요. 메일은 보내지 못했으니 고객에게 주문 주소를 직접 알려 주세요.`) + short };
  }
  if (op === "erase") {
    if (form.sure !== "1") return { said: "지우려면 확인 칸을 눌러 주세요.", bad: true };
    if (o.state !== "done" && o.state !== "refunded") return { said: `${no} 주문은 아직 끝나지 않아서 지우지 않았어요.`, bad: true };
    await eraseReport(c.env.DB, id);
    return { said: `${no} 주문의 리포트와 조사 내용을 지웠어요. 결제 기록은 법에 따라 5년 남아요.` };
  }
  if (op === "refund") {
    if (form.sure !== "1") return { said: "환불하려면 확인 칸을 눌러 주세요.", bad: true };
    if (!o.payment_ref || !o.provider || o.state === "draft" || o.state === "refunded") return { said: `${no} 주문은 환불할 결제가 없어요.`, bad: true };
    try {
      await giveBack(c.env, o, get);
    } catch (err) {
      console.error("refund", err instanceof Error ? err.message : err);
      return { said: `${no} 주문을 환불하지 못했어요. ${o.provider === "toss" ? "토스 상점관리자" : "Polar 화면"}에서 결제 상태를 확인해 주세요.`, bad: true };
    }
    await refunded(c, o);
    return { said: `${no} 주문을 전액 환불했어요.` };
  }
  if (op === "seen") {
    await seeTrouble(c.env.DB, id);
    return { said: `${no} 주문의 문제를 확인했다고 적었어요.` };
  }
  return { said: "모르는 일이에요.", bad: true };
}
const OWES = { unstarted: "30일 동안 시작하지 않았어요. 하루 한 번 자동으로 환불해요. 하루가 지나도 남아 있으면 직접 환불해 주세요.", late: "시작하고 24시간이 지났어요. 전액 환불해 주세요." };
export function orderWhy(o: Order): string | null {
  const owes = owesRefund(o);
  return [openTrouble(o), owes && OWES[owes]].filter(Boolean).join(" ") || null;
}

/** 환불 안내의 약속: 30일 동안 시작하지 않은 주문은 전액 돌려준다. 실패하면 그대로 두어 대표에게 알린다 */
async function refundUnstarted(env: Env, get: Get): Promise<void> {
  for (const o of await unstartedOrders(env.DB))
    try {
      await giveBack(env, o, get);
      const now = await settleRefund(env, o);
      if (now) await tellRefunded(env, now);
    } catch (err) {
      console.error("auto refund", o.id, err instanceof Error ? err.message : err);
    }
}
/** 하루 한 번(예약 작업): 시작하지 않은 주문을 환불하고, 남은 일을 대표에게 메일로 */
export async function remindOrders(env: Env, get: Get = (u, i) => fetch(u, i)): Promise<number> {
  if (!(await working(env))) return 0;
  await refundUnstarted(env, get);
  const rows = (await listOrders(env.DB)).orders.flatMap((o) => { const why = orderWhy(o); return why ? [{ no: orderNo(o), why }] : []; });
  const mail: Mail | null = rows.length ? reminderMail(rows, adminUrl(env)) : null;
  if (mail) await tellOperator(env, mail);
  return rows.length;
}
