// 무료 점검의 AI 답 주소 3개(개편안 할 일 55 ⑤): 묻기 시작 → 결과 주소 → 다음 답 하나 받기. 저장과 한도는 src/db/free-ask.ts.
import { type Context, Hono } from "hono";
import { NAME_MAX, OPEN_QUESTIONS, Q_MAX, type LoadedAsk, type Sealed, askNext, askReady, askStop, askerFor, draftQuestions, guessName, isPerson, loadAsk, ownAddress, questionProblem, seal, sharedHost, siteKey, startAsk, unseal } from "../db/free-ask";
import type { FindCheckResult, PageRead } from "../db/find-check";
import { KEEP_DAYS } from "../db/keep";
import { dnsOver } from "../db/security-check";
import { hasBrowserSignal, isSelfTest, recordUsage } from "../db/usage";
import type { Env } from "../env";
import { type Lang, pathFor } from "../i18n";
import { designLevel } from "../lib/design";
import { utcDay } from "../lib/time";
import { CHECK_PATH } from "../views/find-check";
import { type AskError, type AskView, type Asked, USED } from "../views/v2/ask-parts";
import { checkPageV2 } from "../views/v2/check";
import { checkedPage } from "../views/v2/checked";

type App = Hono<{ Bindings: Env }>;
type Ctx = Context<{ Bindings: Env }>;

/** 새 디자인이고 물어볼 준비가 됐을 때만 */
export const asksOn = (env: Env) => designLevel(env) > 0 && askReady(env);

/** 페이지를 읽자마자 질문 초안을 쓰기 시작한다(점검과 함께 돌려 기다리는 시간을 줄인다) */
export function drafter(env: Env, lang: Lang, url: string) {
  let read: { name: string; questions: Promise<string[]> } | null = null;
  return {
    onRead: (r: PageRead) => {
      const name = guessName(url, r.title, r.siteName);
      read ??= { name, questions: draftQuestions(env.AI, { lang, name, url, title: r.title, desc: r.desc, text: r.text }) };
    },
    /** 점검이 끝난 뒤 화면에 보일 질문 확인 칸. 페이지를 읽지 못했으면 없다 */
    view: async (result: FindCheckResult): Promise<AskView | undefined> => {
      if (!read) return undefined;
      const site = await siteKey(dnsOver(fetch), result.url);
      // 공개 목록에서 가져온 이름은 「만든 사람/저장소」 모양이라 AI가 부르는 이름(뒤쪽)만 쓴다
      const listed = sharedHost(result.url) ? result.name?.split("/").pop()?.trim() : result.name;
      const name = (listed || read.name).slice(0, NAME_MAX), stop = await askStop(env.DB, site);
      if (stop && stop.why !== "day") return { stage: "closed", name, why: stop.why, again: stop.again };
      const host = ownAddress(result.url);
      const questions = (await read.questions).map((q) => (q && questionProblem(q, name, host) ? "" : q));
      return { stage: "ready", name, questions, seal: await seal(env, { result, site, at: Date.now() }), siteKey: env.TURNSTILE_SITE_KEY! };
    },
  };
}

/** 저장한 것을 화면이 쓰는 모양으로 */
export function askView(a: LoadedAsk, link: string): AskView {
  const answersOf = (q: number): Asked["answers"] =>
    USED.map((m) => {
      const r = a.answers.find((x) => x.ai === m.id && x.q === q);
      const ok = r?.state === "ok";
      return { ai: m.ai, searched: !!r?.searched, text: ok ? r.text : null, sources: ok && r.sources ? (JSON.parse(r.sources) as string[]) : [] };
    });
  if (!a.done) return { stage: "asking", name: a.name, got: USED.map((m) => a.answers.filter((x) => x.ai === m.id && x.state !== "wait").length), next: `${new URL(link).pathname}/next` };
  const all = a.questions.map((q, i) => ({ q, answers: answersOf(i), others: a.others[i] ?? [] }));
  const again = new Date(Date.parse(a.createdAt) + KEEP_DAYS * 864e5).toISOString();
  return {
    stage: "done", name: a.name, link, failed: !a.answers.some((x) => x.state === "ok"),
    asked: { name: a.name, host: ownAddress(a.url).replace(/^www\./, ""), date: a.createdAt, again, questions: all.slice(0, -1), about: all[all.length - 1]! },
  };
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");

export function registerFreeAsk(app: App, lang: Lang, opt: (c: Ctx) => { lang: Lang; baseUrl: string; loggedIn?: boolean }, isBot: (ua: string | undefined) => boolean) {
  const at = pathFor(lang, CHECK_PATH);

  app.post(`${at}/ask`, async (c, next) => {
    if (!asksOn(c.env)) return next();
    c.header("Cache-Control", "no-store");
    const form = (await c.req.parseBody({ all: true })) as Record<string, unknown>;
    const sealed: Sealed | null = await unseal(c.env, form.seal);
    if (!sealed) return c.html(checkPageV2({ ...opt(c), error: "expired", asks: true }), 400);
    const name = text(form.name, NAME_MAX);
    const raw = Array.isArray(form.q) ? form.q : [form.q];
    const questions = Array.from({ length: OPEN_QUESTIONS }, (_, i) => text(raw[i], Q_MAX));
    const page = (ask: AskView, status: 400 | 409 | 429) => c.html(checkedPage({ ...opt(c), result: sealed.result, ask }), status);
    const back = (error: AskError, status: 400 | 429) => page({ stage: "ready", name, questions, seal: form.seal as string, siteKey: c.env.TURNSTILE_SITE_KEY!, error }, status);
    if (!/[\p{L}\p{N}]/u.test(name)) return back("name", 400);
    const host = ownAddress(sealed.result.url), bad = questions.map((q) => questionProblem(q, name, host)).find(Boolean);
    if (bad) return back(bad === "name" ? "named" : "short", 400);
    if (!(await isPerson(c.env, form["cf-turnstile-response"]))) return back("person", 400);
    const r = await startAsk(c.env.DB, { sealed, lang, name, questions, ip: c.req.header("cf-connecting-ip") });
    if (!("token" in r)) return r.why === "day" ? back("day", 429) : page({ stage: "closed", name, why: r.why, again: r.again }, 409);
    const ua = c.req.header("user-agent");
    if (!isBot(ua)) {
      const source = isSelfTest(c.req, undefined) ? "self" : hasBrowserSignal(c.req) ? "browser" : "nosignal";
      c.executionCtx.waitUntil(recordUsage(c.env.DB, utcDay(), "web", "check_ask", source).catch((err) => console.error("usage", err)));
    }
    return c.redirect(`${at}/r/${r.token}#ai`, 303);
  });

  app.get(`${at}/r/:token`, async (c, next) => {
    if (!asksOn(c.env)) return next();
    c.header("Cache-Control", "no-store");
    c.header("X-Robots-Tag", "noindex");
    const token = c.req.param("token"), a = await loadAsk(c.env.DB, token);
    if (!a) return c.html(checkPageV2({ ...opt(c), error: "gone", asks: true }), 404);
    return c.html(checkedPage({ ...opt(c), result: a.result, path: `${CHECK_PATH}/r/${token}`, ask: askView(a, `${opt(c).baseUrl}${at}/r/${token}`) }));
  });

  app.post(`${at}/r/:token/next`, async (c, next) => {
    if (!asksOn(c.env)) return next();
    c.header("Cache-Control", "no-store");
    const step = askNext(c.env.DB, c.req.param("token"), askerFor(c.env), c.env.AI);
    // 받는 동안 화면을 닫아도 온 답은 저장한다
    c.executionCtx.waitUntil(step.catch(() => undefined));
    const r = await step;
    return r ? c.json(r) : c.json({ error: "not_found" }, 404);
  });
}
