// 조사 고객의 Google·Bing 연결 주소: 고객 페이지 → 로그인 화면으로 → 돌아와서 읽기. 저장과 세기는 src/db/search-link.ts.
// 돌아올 주소는 12/14에 등록한 /auth/google/callback, /auth/bing/callback.
import type { Context, Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { type GoogleRead, type SearchLink, beginGoogle, createSearchLink, loadSearchLink, readBing, saveBing, saveGoogle, searchFake, searchReady } from "../db/search-link";
import type { Env } from "../env";
import { type Lang, pathFor } from "../i18n";
import { randomToken, safeEqual } from "../lib/crypto";
import { designLevel } from "../lib/design";
import { type Get, type Provider, authorizeUrl, exchange, revokeGoogle } from "../lib/search-api";
import { READ_FOR, fakeGoogle, hold, pokeReading, startReading, unhold } from "../lib/search-reader";
import { SEARCH_PATH, searchExpiredPage, searchLinkPage } from "../views/v2/search-link";
import { hasSession } from "./auth";

type App = Hono<{ Bindings: Env }>;
type C = Context<{ Bindings: Env }>;
const STATE = "mi_search";
const PROVIDERS: Provider[] = ["google", "bing"];
const base = (c: C) => c.env.PUBLIC_BASE_URL.replace(/\/$/, "");
const https = (c: C) => new URL(c.req.url).protocol === "https:";
export const searchOn = (env: Env) => designLevel(env) > 0 && searchReady(env);

export { hold, unhold } from "../lib/search-reader";

export function registerSearchLink(app: App) {
  const open: Get = (u, i) => fetch(u, i);
  /** 고객 사이트를 여는 함수. Worker는 자기 도메인을 바깥으로 부를 수 없어 우리 주소는 안에서 연다 */
  const siteGet = (c: C): Get => (u, i) => (new URL(u).host === new URL(base(c)).host ? Promise.resolve(app.fetch(new Request(u, i), c.env, c.executionCtx)) : fetch(u, i));
  const apiGet = (c: C, link: SearchLink): Get => (searchFake(c.env) ? fakeGoogle(link.site) : open);
  const redirectUri = (c: C, p: Provider) => `${base(c)}/auth/${p}/callback`;
  const ids = (c: C, p: Provider) => (p === "google" ? { clientId: c.env.GOOGLE_CLIENT_ID!, secret: c.env.GOOGLE_CLIENT_SECRET! } : { clientId: c.env.BING_CLIENT_ID!, secret: c.env.BING_CLIENT_SECRET! });
  const pageOf = (lang: Lang, token: string) => pathFor(lang, `${SEARCH_PATH}/${token}`);
  // OAuth state 뒤에 붙이는 돌아갈 곳(언어와 링크를 암호로). 쿠키가 없을 때 연결 페이지 버튼만 만들고, 연결은 잇지 않는다
  const BACK = "search-link-back";
  /** 서버가 읽다가 멈춘 채 남은 것(알람이 끝내 돌지 않음)은 끊긴 것으로 적는다. 토큰은 그 전에 이미 쓸 수 없다 */
  const settle = async (c: C, link: SearchLink): Promise<SearchLink> => {
    const g = link.google;
    if (g?.state !== "reading" || Date.now() - Date.parse(g.at) < READ_FOR + 5 * 60_000) return link;
    await saveGoogle(c.env.DB, link.id, { state: "down", at: g.at });
    return { ...link, google: { state: "down", at: g.at } };
  };
  /** 서버에 읽기를 맡긴다. 맡기지 못하면 토큰을 바로 해제하고 끊긴 것으로 적는다 */
  const handOff = async (c: C, link: SearchLink, token: string, g: GoogleRead) => {
    if (g.state !== "reading" || (await startReading(c.env, link.id, token))) return;
    if (!searchFake(c.env)) await revokeGoogle(token);
    await saveGoogle(c.env.DB, link.id, { state: "down", at: g.at });
  };

  for (const lang of ["en", "ko"] as const) {
    const at = pathFor(lang, SEARCH_PATH);
    app.get(`${at}/:token`, async (c, next) => {
      if (!searchOn(c.env)) return next();
      c.header("Cache-Control", "no-store");
      c.header("X-Robots-Tag", "noindex");
      const token = c.req.param("token"), found = await loadSearchLink(c.env.DB, token), link = found && (await settle(c, found));
      return link ? c.html(searchLinkPage({ lang, baseUrl: base(c), loggedIn: hasSession(c), link, path: `${SEARCH_PATH}/${token}` })) : next();
    });

    app.get(`${at}/:token/:provider{google|bing}`, async (c, next) => {
      if (!searchOn(c.env)) return next();
      c.header("Cache-Control", "no-store");
      const token = c.req.param("token"), p = c.req.param("provider") as Provider, link = await loadSearchLink(c.env.DB, token);
      if (!link) return next();
      if (searchFake(c.env)) {
        if (p === "google") {
          await handOff(c, link, "fake", await beginGoogle(c.env.DB, link, "fake", apiGet(c, link), siteGet(c)));
        } else await saveBing(c.env.DB, link.id, { state: "done", at: new Date().toISOString(), date: new Date().toISOString().slice(0, 10), inIndex: 23, robots: 0, errors: 2 });
        return c.redirect(pageOf(lang, token), 303);
      }
      const state = `${randomToken(32)}.${await hold(c.env, BACK, `${lang}|${token}`)}`;
      setCookie(c, STATE, [p, state, lang, token].join("|"), { path: "/auth", httpOnly: true, secure: https(c), sameSite: "Lax", maxAge: 600 });
      return c.redirect(authorizeUrl(p, { clientId: ids(c, p).clientId, redirect: redirectUri(c, p), state }), 302);
    });

    app.post(`${at}/:token/next`, async (c, next) => {
      if (!searchOn(c.env)) return next();
      c.header("Cache-Control", "no-store");
      // 읽기는 서버가 한다(lib/search-reader.ts). 이 주소는 진행 상황만 알려 준다
      const found = await loadSearchLink(c.env.DB, c.req.param("token")), link = found && (await settle(c, found));
      if (!link) return c.json({ error: "not_found" }, 404);
      let g = link.google;
      if (g?.state === "reading") {
        // 장치를 깨운다(알람이 빠졌으면 다시 건다). 일감이 아예 없으면 더 읽을 수 없으니 끊긴 것으로 적는다
        const s = await pokeReading(c.env, link.id);
        console.log("search_reader poke", JSON.stringify(s));
        if (s && !s.job) {
          g = { state: "down", at: g.at };
          await saveGoogle(c.env.DB, link.id, g);
        }
      }
      return c.json({ checked: g?.checked ?? 0, picked: g?.picked ?? 0, done: g?.state !== "reading" });
    });
  }

  for (const p of PROVIDERS)
    app.get(`/auth/${p}/callback`, async (c, next) => {
      if (!searchOn(c.env)) return next();
      c.header("Cache-Control", "no-store");
      const [kind, saved, lang, token] = (getCookie(c, STATE) ?? "").split("|");
      deleteCookie(c, STATE, { path: "/auth" });
      const asked = c.req.query("state") ?? "";
      // Bing은 오류(error=...)일 때 state를 돌려주지 않는다. 그때는 이 브라우저의 쿠키로만 링크를 찾아 실패로 적는다(자료는 읽지 않음)
      const failedHere = !asked && !!c.req.query("error") && !c.req.query("code") && kind === p && !!token;
      const link = kind === p && token && ((saved && safeEqual(saved, asked)) || failedHere) ? await loadSearchLink(c.env.DB, token) : null;
      // 시작한 브라우저의 확인 쿠키가 없다(앱 안 브라우저에서 시작하고 다른 브라우저로 돌아옴, 10분 지남). 쿠키 없이는 이어 주지 않는다
      if (!link) {
        const [, iv, box] = asked.split("."), [bl, bt] = ((iv && box && (await unhold(c.env, BACK, `${iv}.${box}`))) || "").split("|");
        const lang: Lang = bl === "ko" || bl === "en" ? bl : /^ko\b/i.test(c.req.header("accept-language") ?? "") ? "ko" : "en";
        const again = bt && (await loadSearchLink(c.env.DB, bt)) ? pageOf(lang, bt) : null;
        const why = !kind ? "N" : kind !== p ? "P" : !asked ? "Q" : !saved || !token || !safeEqual(saved, asked) ? "M" : "L";
        console.error("search_link_lost", p, why);
        return c.html(searchExpiredPage({ lang, baseUrl: base(c), loggedIn: hasSession(c), again, code: `${p === "google" ? "G" : "B"}${why}` }), 400);
      }
      const back = pageOf(lang === "ko" ? "ko" : "en", token!), code = c.req.query("code"), at = new Date().toISOString();
      const fail = async (state: "denied" | "down") => {
        // 전에 읽어 둔 결과가 있으면 지우지 않는다
        if (p === "google" && link.google?.state !== "done") await saveGoogle(c.env.DB, link.id, { state, at });
        if (p === "bing" && link.bing?.state !== "done") await saveBing(c.env.DB, link.id, { state, at });
        return c.redirect(back, 303);
      };
      if (!code) return fail(!c.req.query("error") || c.req.query("error") === "access_denied" ? "denied" : "down");
      let key: string;
      try {
        key = await exchange(p, { ...ids(c, p), redirect: redirectUri(c, p), code }, open);
      } catch (e) {
        console.error("search_link", p, e instanceof Error ? e.message : "error");
        return fail((e as { kind?: string }).kind === "denied" ? "denied" : "down");
      }
      if (p === "bing") await readBing(c.env.DB, link, key, open);
      else {
        const g = await beginGoogle(c.env.DB, link, key, open, siteGet(c));
        if (g.state === "reading") await handOff(c, link, key, g);
        else await revokeGoogle(key);
      }
      return c.redirect(back, 303);
    });
}

/** 관리 화면에서 주문마다 만드는 링크. 사이트 주소는 공개 https만 */
export async function newSearchLink(c: C, form: Record<string, unknown>, address: (v: string) => string | null): Promise<string | null> {
  const site = typeof form.site === "string" ? address(form.site.trim()) : null, label = typeof form.label === "string" ? form.label.replace(/\s+/g, " ").trim().slice(0, 60) : "";
  if (!site || !label) return null;
  const lang: Lang = form.lang === "en" ? "en" : "ko";
  return `${base(c)}${pathFor(lang, `${SEARCH_PATH}/${await createSearchLink(c.env.DB, { label, site, lang })}`)}`;
}
