// 웹 등록 화면(/submit, /ko/submit). 시안 design/mockup-v1/WebSubmit.html. 단추는 우리 사이트에서 온 POST + 로그인한 주인만.
import type { Context, Hono } from "hono";
import { githubAppAuth } from "../db/outside";
import { CHECKS_PER_DAY, checkRepo, draftCard, draftFromForm, submitFromWeb } from "../db/submit";
import { takeQuota } from "../db/publish";
import type { Env } from "../env";
import { type Lang, pathFor } from "../i18n";
import { reviewCard } from "../lib/review";
import { type SubmitView, submitPage } from "../views/submit";
import { currentOwner, sameOrigin } from "./auth";

type C = Context<{ Bindings: Env }>;
type App = Hono<{ Bindings: Env }>;

const baseUrl = (c: C) => c.env.PUBLIC_BASE_URL.replace(/\/$/, "");
const formLang = (v: unknown): Lang => (v === "ko" ? "ko" : "en");
const str = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 2000) : "");

async function render(c: C, lang: Lang, view: SubmitView, status: 200 | 422 = 200) {
  const owner = view.kind === "login" ? null : await currentOwner(c);
  c.header("Cache-Control", "no-store");
  return c.html(submitPage({ lang, baseUrl: baseUrl(c), owner, view }), status);
}

export function registerSubmit(app: App) {
  for (const lang of ["en", "ko"] as const) {
    app.get(pathFor(lang, "/submit"), async (c) => {
      const owner = await currentOwner(c);
      return render(c, lang, owner ? { kind: "start" } : { kind: "login" });
    });
  }

  // 확인하기(그리고 「초안 다시 쓰기」): 저장소 확인 → AI 카드 초안
  app.post("/submit/check", async (c) => {
    if (!sameOrigin(c)) return c.text("Forbidden", 403);
    const form = (await c.req.parseBody()) as Record<string, unknown>;
    const lang = formLang(form.hl);
    const owner = await currentOwner(c);
    if (!owner) return c.redirect(`/auth/github?next=${encodeURIComponent(pathFor(lang, "/submit"))}`, 303);
    const repo = str(form.repo);
    if (!(await takeQuota(c.env.DB, "repo_quota", "key", `submit:${owner.id}`, CHECKS_PER_DAY))) return render(c, lang, { kind: "stop", repo, code: "too_many_checks" }, 422);
    const auth = githubAppAuth(c.env.GITHUB_CLIENT_ID, c.env.GITHUB_CLIENT_SECRET);
    const check = await checkRepo(c.env.DB, owner, repo, { githubAuth: auth, withReadme: true });
    if (!check.ok) return render(c, lang, { kind: "stop", repo, code: check.code, ...(check.slug ? { slug: check.slug } : {}) }, 422);
    const draft = await draftCard(c.env.AI, check.facts);
    return render(c, lang, { kind: "draft", facts: check.facts, draft });
  });

  // 공개하기
  app.post("/submit/publish", async (c) => {
    if (!sameOrigin(c)) return c.text("Forbidden", 403);
    const form = (await c.req.parseBody()) as Record<string, unknown>;
    const lang = formLang(form.hl);
    const owner = await currentOwner(c);
    if (!owner) return c.redirect(`/auth/github?next=${encodeURIComponent(pathFor(lang, "/submit"))}`, 303);
    const clean: Record<string, unknown> = {};
    for (const k of ["repo", "name", "kind", "tagline", "what_it_does", "who_for", "pricing", "url", "tags", "by_ai"]) clean[k] = str(form[k]);
    const r = await submitFromWeb(c.env.DB, owner, clean, {
      review: (card) => reviewCard(c.env.AI, card),
      githubAuth: githubAppAuth(c.env.GITHUB_CLIENT_ID, c.env.GITHUB_CLIENT_SECRET),
    });
    if (r.ok) return render(c, lang, { kind: "done", slug: r.slug, state: r.state });
    if ("stop" in r) return render(c, lang, { kind: "stop", repo: str(form.repo), code: r.stop.code, ...(r.stop.slug ? { slug: r.stop.slug } : {}) }, 422);
    return render(c, lang, { kind: "draft", facts: r.facts, draft: draftFromForm(clean, r.facts), error: { code: r.code, ...(r.fields ? { fields: r.fields } : {}), ...(r.slug ? { slug: r.slug } : {}) } }, 422);
  });
}
