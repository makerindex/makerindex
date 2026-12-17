// 웹 등록 화면(/submit, /ko/submit). 시안 design/mockup-v1/WebSubmit.html + SubmitDoor.dc.html(12/12: 주소 한 줄, 세 갈래).
// 단추는 우리 사이트에서 온 POST + 로그인한 주인만. AI·첫 화면이 건네는 미리 채운 링크 /submit?url=… 은 칸만 채운다(사람이 눌러야 진행).
import type { Context, Hono } from "hono";
import { githubAppAuth } from "../db/outside";
import { CHECKS_PER_DAY, checkAddress, draftCard, draftFromForm, submitFromWeb } from "../db/submit";
import { takeQuota } from "../db/publish";
import type { Env } from "../env";
import { type Lang, pathFor } from "../i18n";
import { reviewCard } from "../lib/review";
import { designLevel } from "../lib/design";
import { type SubmitView, submitPage } from "../views/submit";
import { submitPageV2 } from "../views/v2/join";
import { currentOwner, sameOrigin } from "./auth";

type C = Context<{ Bindings: Env }>;
type App = Hono<{ Bindings: Env }>;

const baseUrl = (c: C) => c.env.PUBLIC_BASE_URL.replace(/\/$/, "");
const formLang = (v: unknown): Lang => (v === "ko" ? "ko" : "en");
const str = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 2000) : "");

async function render(c: C, lang: Lang, view: SubmitView, status: 200 | 422 = 200) {
  const owner = view.kind === "login" ? null : await currentOwner(c);
  c.header("Cache-Control", "no-store");
  // 새 디자인 2단계: 첫 화면(로그인 전·후)은 안내를 겸한 새 페이지, 초안 고치기부터는 아래 화면
  if (designLevel(c.env) === 2 && (view.kind === "login" || view.kind === "start"))
    return c.html(submitPageV2({ lang, baseUrl: baseUrl(c), loggedIn: Boolean(owner), signedIn: Boolean(owner), who: owner ? `GitHub @${owner.github_login ?? owner.display_name ?? ""}` : "", repo: view.repo ?? "" }), status);
  return c.html(submitPage({ lang, baseUrl: baseUrl(c), owner, view }), status);
}

export function registerSubmit(app: App) {
  for (const lang of ["en", "ko"] as const) {
    app.get(pathFor(lang, "/submit"), async (c) => {
      const owner = await currentOwner(c);
      const prefill = str(c.req.query("url") ?? c.req.query("repo")).slice(0, 500);
      return render(c, lang, owner ? { kind: "start", repo: prefill } : { kind: "login", repo: prefill });
    });
  }

  // 확인하기(그리고 「초안 다시 쓰기」): 저장소 확인 → AI 카드 초안
  app.post("/submit/check", async (c) => {
    if (!sameOrigin(c)) return c.text("Forbidden", 403);
    const form = (await c.req.parseBody()) as Record<string, unknown>;
    const lang = formLang(form.hl);
    const owner = await currentOwner(c);
    if (!owner) return c.redirect(`/auth/github?next=${encodeURIComponent(pathFor(lang, "/submit"))}`, 303);
    const repo = str(form.repo).slice(0, 500);
    if (!(await takeQuota(c.env.DB, "repo_quota", "key", `submit:${owner.id}`, CHECKS_PER_DAY))) return render(c, lang, { kind: "stop", repo, code: "too_many_checks" }, 422);
    const auth = githubAppAuth(c.env.GITHUB_CLIENT_ID, c.env.GITHUB_CLIENT_SECRET);
    const check = await checkAddress(c.env.DB, owner, repo, { githubAuth: auth, withReadme: true });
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
    // 확인 전(직접 올림)으로 공개됐으면 바로 주인 확인 화면으로: 확인 한 줄만 남았다고 알린다
    if (r.ok && !r.verified && r.state === "published") return c.redirect(`${pathFor(lang, `/dashboard/tools/${r.slug}/verify`)}?posted=1`, 303);
    if (r.ok) return render(c, lang, { kind: "done", slug: r.slug, state: r.state, verified: r.verified, ...(clean.url ? { url: String(clean.url) } : {}) });
    if ("stop" in r) return render(c, lang, { kind: "stop", repo: str(form.repo), code: r.stop.code, ...(r.stop.slug ? { slug: r.stop.slug } : {}) }, 422);
    return render(c, lang, { kind: "draft", facts: r.facts, draft: draftFromForm(clean, r.facts), error: { code: r.code, ...(r.fields ? { fields: r.fields } : {}), ...(r.slug ? { slug: r.slug } : {}) } }, 422);
  });
}
