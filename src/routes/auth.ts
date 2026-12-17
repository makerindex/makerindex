// 주인 로그인(PLAN.md 9·11장): GitHub OAuth를 Worker에서 직접. 구글은 선택이라 나중에.
// 로그인 쿠키에는 무작위 값만 담고, DB에는 그 해시만 둔다(src/db/owners.ts).
import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { Context } from "hono";
import { designLevel } from "../lib/design";
import { SESSION_COOKIE, type GithubProfile, createSession, deleteSession, ownerFromSession, upsertGithubOwner } from "../db/owners";
import type { Env } from "../env";
import { randomToken, safeEqual } from "../lib/crypto";

type C = Context<{ Bindings: Env }>;
const STATE_COOKIE = "mi_oauth";
const UA = "MakerIndex";

const isHttps = (c: C) => new URL(c.req.url).protocol === "https:";
const isLocalHost = (c: C) => ["localhost", "127.0.0.1", "[::1]"].includes(new URL(c.req.url).hostname);

/** 로그인 뒤 돌아갈 곳: 우리 사이트 안의 주소만(남의 사이트로 튀는 것 방지) */
export function safeNext(next: string | undefined | null): string {
  return next && /^\/(?!\/)[\w\-./?=&%]*$/.test(next) && !next.includes("\\") ? next : "/dashboard";
}

/** 로그인한 적이 있는 브라우저인지(상단 메뉴의 「로그인/마이페이지」만 가른다. 권한 확인은 currentOwner로) */
export const hasSession = (c: C) => Boolean(getCookie(c, SESSION_COOKIE));

/** 로그인이 필요한 화면에서 보낼 곳. 새 디자인 2단계는 무엇을 읽는지 먼저 보여 주는 /login을 거친다 */
export function loginPath(c: C, next: string): string {
  const q = `?next=${encodeURIComponent(next)}`;
  return designLevel(c.env) === 2 ? `${/^\/ko(\/|$)/.test(next) ? "/ko" : ""}/login${q}` : `/auth/github${q}`;
}

export async function currentOwner(c: C) {
  return ownerFromSession(c.env.DB, getCookie(c, SESSION_COOKIE));
}

async function startSession(c: C, ownerId: string, provider: "github" | "dev", next: string) {
  const { token, maxAge } = await createSession(c.env.DB, ownerId, provider);
  setCookie(c, SESSION_COOKIE, token, { path: "/", httpOnly: true, secure: isHttps(c), sameSite: "Lax", maxAge });
  c.header("Cache-Control", "no-store");
  return c.redirect(safeNext(next), 302);
}

function notReady(c: C) {
  return c.text("Login is not set up yet. / 로그인이 아직 준비되지 않았어요.", 503);
}

export const auth = new Hono<{ Bindings: Env }>();

auth.get("/github", (c) => {
  if (!c.env.GITHUB_CLIENT_ID || !c.env.GITHUB_CLIENT_SECRET) {
    return c.env.DEV_LOGIN === "1" && isLocalHost(c) ? c.redirect(`/auth/dev?next=${encodeURIComponent(safeNext(c.req.query("next")))}`, 302) : notReady(c);
  }
  const state = randomToken(32);
  const next = safeNext(c.req.query("next"));
  setCookie(c, STATE_COOKIE, `${state}|${next}`, { path: "/auth", httpOnly: true, secure: isHttps(c), sameSite: "Lax", maxAge: 600 });
  const base = c.env.PUBLIC_BASE_URL.replace(/\/$/, "");
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", c.env.GITHUB_CLIENT_ID);
  url.searchParams.set("redirect_uri", `${base}/auth/github/callback`);
  url.searchParams.set("scope", "read:user user:email");
  url.searchParams.set("state", state);
  c.header("Cache-Control", "no-store");
  return c.redirect(url.toString(), 302);
});

auth.get("/github/callback", async (c) => {
  if (!c.env.GITHUB_CLIENT_ID || !c.env.GITHUB_CLIENT_SECRET) return notReady(c);
  const [savedState, next] = (getCookie(c, STATE_COOKIE) ?? "").split("|");
  deleteCookie(c, STATE_COOKIE, { path: "/auth" });
  const code = c.req.query("code");
  const state = c.req.query("state") ?? "";
  if (!code || !savedState || !safeEqual(savedState, state)) {
    return c.text("Login failed: please try again. / 로그인에 실패했어요. 다시 시도해 주세요.", 400);
  }
  const base = c.env.PUBLIC_BASE_URL.replace(/\/$/, "");
  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json", "user-agent": UA },
    body: JSON.stringify({ client_id: c.env.GITHUB_CLIENT_ID, client_secret: c.env.GITHUB_CLIENT_SECRET, code, redirect_uri: `${base}/auth/github/callback` }),
  });
  const tokenJson = (await tokenRes.json().catch(() => ({}))) as { access_token?: string };
  if (!tokenJson.access_token) return c.text("Login failed: GitHub did not accept the code. / GitHub가 로그인을 받아 주지 않았어요.", 400);
  const gh = { authorization: `Bearer ${tokenJson.access_token}`, accept: "application/vnd.github+json", "user-agent": UA };
  const [userRes, emailsRes] = await Promise.all([fetch("https://api.github.com/user", { headers: gh }), fetch("https://api.github.com/user/emails", { headers: gh })]);
  if (!userRes.ok) return c.text("Login failed: could not read your GitHub profile. / GitHub 정보를 읽지 못했어요.", 502);
  const user = (await userRes.json()) as { id: number; login: string; name: string | null; created_at: string };
  const emails = emailsRes.ok ? ((await emailsRes.json()) as { email: string; primary: boolean; verified: boolean }[]) : [];
  const email = emails.find((e) => e.primary && e.verified)?.email ?? null;
  const profile: GithubProfile = { id: user.id, login: user.login, name: user.name, created_at: user.created_at, email };
  const owner = await upsertGithubOwner(c.env.DB, profile);
  if (owner.status === "suspended") return c.text("This account is suspended. / 이용이 막힌 계정이에요.", 403);
  return startSession(c, owner.id, "github", next ?? "/dashboard");
});

// 내 PC 시험용 가짜 로그인: .dev.vars의 DEV_LOGIN=1 + localhost에서만. 배포된 사이트에서는 늘 404
auth.get("/dev", async (c) => {
  if (c.env.DEV_LOGIN !== "1" || !isLocalHost(c)) return c.notFound();
  const owner = await upsertGithubOwner(c.env.DB, { id: 1, login: "dev-maker", name: "Dev Maker", created_at: "2020-01-01T00:00:00Z", email: null });
  return startSession(c, owner.id, "dev", c.req.query("next") ?? "/dashboard");
});

/** 로그인한 사람의 화면에서 보내는 POST는 우리 사이트에서 온 것만 받는다(다른 사이트가 몰래 보내는 요청 막기) */
export function sameOrigin(c: C): boolean {
  const origin = c.req.header("origin");
  return !!origin && origin === new URL(c.req.url).origin;
}

auth.post("/logout", async (c) => {
  if (!sameOrigin(c)) return c.text("Forbidden", 403);
  await deleteSession(c.env.DB, getCookie(c, SESSION_COOKIE));
  deleteCookie(c, SESSION_COOKIE, { path: "/" });
  return c.redirect("/", 303);
});
