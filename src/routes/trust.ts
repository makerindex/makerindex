// 8단계 화면: 도구 관리(/dashboard/tools/{slug}), 주인 증명·넘겨받기(/dashboard/tools/{slug}/verify, /claim/{slug}),
// 신고·내림 요청(/report), 대표 관리(/admin). 단추는 모두 우리 사이트에서 온 POST만 받는다.
import type { Context, Hono } from "hono";
import { archiveNotice, markStillUsing, recentlyClicked, recheckLink } from "../db/archive";
import { adminOverview, decideHeld, resolveReport, suspendOwner, unsuspendOwner } from "../db/admin";
import { ownerHide, ownerSaveCard, ownerToolBySlug, ownerUnhide, revertTo, toolRevisions } from "../db/manage";
import { createReport, senderKeyFor } from "../db/reports";
import { badgeClicks } from "../db/stats";
import { CHECK_METHODS, type CheckMethod, findVerifyTool, githubRepoOf, runVerification, siteHost, verificationToken, verifyState } from "../db/verify";
import type { Env } from "../env";
import { type Lang, pathFor, t } from "../i18n";
import { adminSetCautions } from "../db/cautions";
import { reviewCard } from "../lib/review";
import { utcDay } from "../lib/time";
import { adminPage } from "../views/admin";
import { type ManageNotice, managePage } from "../views/manage";
import { notFoundPage } from "../views/policy";
import { reportPage } from "../views/report";
import { claimIntroPage, verifyPage } from "../views/verify";
import { currentOwner, sameOrigin } from "./auth";

type C = Context<{ Bindings: Env }>;
type App = Hono<{ Bindings: Env }>;
type Owner = NonNullable<Awaited<ReturnType<typeof currentOwner>>>;

const baseUrl = (c: C) => c.env.PUBLIC_BASE_URL.replace(/\/$/, "");
const formLang = (v: unknown): Lang => (v === "ko" ? "ko" : "en");
const NOTICES: ManageNotice[] = ["saved", "unchanged", "held", "reverted", "hidden", "unhidden", "failed", "verified", "claimed", "still_using", "link_ok", "link_bad"];

function notFound(c: C, lang: Lang) {
  c.header("Cache-Control", "no-store");
  return c.html(notFoundPage({ lang, baseUrl: baseUrl(c), path: new URL(c.req.url).pathname }), 404);
}

const toLogin = (c: C, next: string) => c.redirect(`/auth/github?next=${encodeURIComponent(next)}`, 302);

/** 단추 POST: 우리 사이트에서 온 요청 + 로그인한 주인만 */
async function guard(c: C): Promise<{ res: Response } | { owner: Owner; form: Record<string, unknown>; lang: Lang }> {
  if (!sameOrigin(c)) return { res: c.text("Forbidden", 403) };
  const owner = await currentOwner(c);
  if (!owner) return { res: c.redirect("/auth/github?next=/dashboard", 303) };
  const form = (await c.req.parseBody()) as Record<string, unknown>;
  return { owner, form, lang: formLang(form.hl) };
}

async function renderManage(c: C, lang: Lang, owner: Owner, slug: string, extra: { notice?: ManageNotice; form?: Record<string, unknown>; errors?: { field: string; code: string; message: string }[] } = {}, status: 200 | 422 = 200) {
  const tool = await ownerToolBySlug(c.env.DB, owner.id, slug);
  if (!tool) return notFound(c, lang);
  const [revisions, clicked, badge] = await Promise.all([
    toolRevisions(c.env.DB, tool),
    recentlyClicked(c.env.DB, [tool.id]),
    tool.ownership === "verified" && tool.status === "published" ? badgeClicks(c.env.DB, tool.id, utcDay()) : Promise.resolve(0),
  ]);
  const archive = archiveNotice({ status: tool.status, ...tool.life }, clicked.has(tool.id));
  c.header("Cache-Control", "no-store");
  return c.html(managePage({ lang, baseUrl: baseUrl(c), owner, tool, revisions, archive, badgeClicks: badge, ...extra }), status);
}

async function renderVerify(c: C, lang: Lang, owner: Owner, slug: string, claimHint: boolean, result?: Parameters<typeof verifyPage>[0]["result"], posted = false) {
  const tool = await findVerifyTool(c.env.DB, slug);
  if (!tool) return notFound(c, lang);
  const state = verifyState(tool, owner.id);
  const host = siteHost(tool.url);
  const repo = githubRepoOf(tool);
  const needToken = (state === "verify" || state === "claim") && host && result?.ok !== true;
  const token = needToken ? await verificationToken(c.env.DB, owner.id, tool.id) : null;
  c.header("Cache-Control", "no-store");
  return c.html(
    verifyPage({ lang, baseUrl: baseUrl(c), owner, tool, state, host, repo: repo ? `${repo.owner}/${repo.repo}` : null, token, result, claim: claimHint || state === "claim", posted }),
  );
}

async function reportTool(c: C, slug: string) {
  return c.env.DB.prepare("SELECT slug, name, ownership, source FROM tools WHERE slug = ? AND status IN ('published', 'hidden')")
    .bind(slug)
    .first<{ slug: string; name: string; ownership: string; source: string }>();
}

export function registerTrust(app: App) {
  for (const lang of ["en", "ko"] as const) {
    const p = (path: string) => pathFor(lang, path);

    app.get(p("/dashboard/tools/:slug"), async (c) => {
      const slug = c.req.param("slug") ?? "";
      const owner = await currentOwner(c);
      if (!owner) return toLogin(c, p(`/dashboard/tools/${slug}`));
      const done = c.req.query("done") as ManageNotice | undefined;
      return renderManage(c, lang, owner, slug, done && NOTICES.includes(done) ? { notice: done } : {});
    });

    app.get(p("/dashboard/tools/:slug/verify"), async (c) => {
      const slug = c.req.param("slug") ?? "";
      const owner = await currentOwner(c);
      if (!owner) return toLogin(c, p(`/dashboard/tools/${slug}/verify`));
      return renderVerify(c, lang, owner, slug, c.req.query("claim") === "1", undefined, c.req.query("posted") === "1");
    });

    // 공개 페이지의 「내 도구예요」·「넘겨받기」: 로그인한 뒤 주인 증명 화면으로
    app.get(p("/claim/:slug"), async (c) => {
      const slug = c.req.param("slug") ?? "";
      const owner = await currentOwner(c);
      if (!owner) {
        // 로그인 전: GitHub로 보내기 전에 무엇을 확인하고 무엇을 하지 않는지 한 화면(12/12 시안)
        const tool = await findVerifyTool(c.env.DB, slug);
        if (!tool || tool.status !== "published") return notFound(c, lang);
        c.header("Cache-Control", "no-store");
        return c.html(claimIntroPage({ lang, baseUrl: baseUrl(c), tool }));
      }
      return c.redirect(`${p(`/dashboard/tools/${slug}/verify`)}?claim=1`, 302);
    });

    app.get(p("/report"), async (c) => {
      const tool = await reportTool(c, c.req.query("tool") ?? "");
      if (!tool) return notFound(c, lang);
      const kind = c.req.query("kind");
      c.header("Cache-Control", "no-store");
      // 대시보드 「표시가 틀렸어요」: 잘못된 정보 신고에 이의 머리말을 미리 넣는다(관리자 신고함에서 알아보게)
      // 「받기 전에 볼 것」의 「기록이 틀렸어요」도 같은 식으로 머리말을 넣는다
      const note = c.req.query("caution") === "1" ? t(lang).caution.appealNote : c.req.query("check") === "1" ? t(lang).tool.before.wrongNote : undefined;
      return c.html(reportPage({ lang, baseUrl: baseUrl(c), tool, values: { ...(kind ? { kind } : {}), ...(note ? { note } : {}) } }));
    });
  }

  // ── 도구 관리 단추 ──
  app.post("/dashboard/tools/:slug/edit", async (c) => {
    const g = await guard(c);
    if ("res" in g) return g.res;
    const slug = c.req.param("slug") ?? "";
    const r = await ownerSaveCard(c.env.DB, g.owner, slug, g.form, (card) => reviewCard(c.env.AI, card));
    if (r.ok) return c.redirect(`${pathFor(g.lang, `/dashboard/tools/${slug}`)}?done=${r.state === "held_for_review" ? "held" : r.state}`, 303);
    if (r.code === "not_found") return notFound(c, g.lang);
    const errors =
      r.fields ??
      (r.code === "duplicate_link"
        ? [{ field: "url", code: "duplicate_link", message: g.lang === "ko" ? `이 링크는 이미 다른 도구(${r.existing_slug ?? ""})로 올라와 있어요.` : `This link is already listed as ${r.existing_slug ?? "another tool"}.` }]
        : [{ field: "", code: r.code, message: r.code }]);
    return renderManage(c, g.lang, g.owner, slug, { form: g.form, errors }, 422);
  });

  app.post("/dashboard/tools/:slug/revert/:rev{[0-9]+}", async (c) => {
    const g = await guard(c);
    if ("res" in g) return g.res;
    const slug = c.req.param("slug") ?? "";
    const ok = await revertTo(c.env.DB, g.owner, slug, Number(c.req.param("rev")));
    return c.redirect(`${pathFor(g.lang, `/dashboard/tools/${slug}`)}?done=${ok ? "reverted" : "failed"}#history`, 303);
  });

  // 보관 안내의 단추(PLAN.md 21장): 「아직 쓰고 있어요」, 「지금 다시 확인」
  app.post("/dashboard/tools/:slug/still-using", async (c) => {
    const g = await guard(c);
    if ("res" in g) return g.res;
    const slug = c.req.param("slug") ?? "";
    const tool = await ownerToolBySlug(c.env.DB, g.owner.id, slug);
    if (!tool) return notFound(c, g.lang);
    await markStillUsing(c.env.DB, tool.id);
    return c.redirect(`${pathFor(g.lang, `/dashboard/tools/${slug}`)}?done=still_using`, 303);
  });

  app.post("/dashboard/tools/:slug/recheck-link", async (c) => {
    const g = await guard(c);
    if ("res" in g) return g.res;
    const slug = c.req.param("slug") ?? "";
    const tool = await ownerToolBySlug(c.env.DB, g.owner.id, slug);
    if (!tool) return notFound(c, g.lang);
    const ok = await recheckLink(c.env.DB, tool.id, tool.card.url);
    return c.redirect(`${pathFor(g.lang, `/dashboard/tools/${slug}`)}?done=${ok ? "link_ok" : "link_bad"}#life`, 303);
  });

  app.post("/dashboard/tools/:slug/:op{hide|unhide}", async (c) => {
    const g = await guard(c);
    if ("res" in g) return g.res;
    const slug = c.req.param("slug") ?? "";
    const hide = c.req.param("op") === "hide";
    const ok = hide ? await ownerHide(c.env.DB, g.owner, slug) : await ownerUnhide(c.env.DB, g.owner, slug);
    return c.redirect(`${pathFor(g.lang, `/dashboard/tools/${slug}`)}?done=${ok ? (hide ? "hidden" : "unhidden") : "failed"}`, 303);
  });

  app.post("/dashboard/tools/:slug/verify/:method", async (c) => {
    const g = await guard(c);
    if ("res" in g) return g.res;
    const slug = c.req.param("slug") ?? "";
    const method = c.req.param("method") as CheckMethod;
    if (!CHECK_METHODS.includes(method)) return notFound(c, g.lang);
    const r = await runVerification(c.env.DB, c.env, g.owner, slug, method);
    return renderVerify(c, g.lang, g.owner, slug, g.form.claim === "1", r.ok ? { ok: true, claimed: r.claimed } : r);
  });

  // ── 신고 보내기(로그인 없이) ──
  app.post("/report", async (c) => {
    if (!sameOrigin(c)) return c.text("Forbidden", 403);
    const form = (await c.req.parseBody()) as Record<string, unknown>;
    const lang = formLang(form.hl);
    const slug = typeof form.tool === "string" ? form.tool : "";
    const tool = await reportTool(c, slug);
    if (!tool) return notFound(c, lang);
    const values = { kind: String(form.kind ?? ""), note: String(form.note ?? ""), email: String(form.email ?? "") };
    const r = await createReport(c.env.DB, { slug, kind: form.kind, note: form.note, email: form.email }, await senderKeyFor(c.req.header("cf-connecting-ip"), utcDay()));
    c.header("Cache-Control", "no-store");
    if (!r.ok) return c.html(reportPage({ lang, baseUrl: baseUrl(c), tool, values, error: r.code }), r.code === "too_many_reports" ? 429 : 422);
    return c.html(reportPage({ lang, baseUrl: baseUrl(c), tool, sent: { code: r.code, autoHidden: r.autoHidden, email: values.email.trim() || null } }));
  });

  // ── 대표 관리 화면: 대표가 아니면 없는 화면 ──
  const admin = async (c: C) => {
    const owner = await currentOwner(c);
    return owner?.is_admin ? owner : null;
  };
  for (const path of ["/admin", "/ko/admin"]) {
    app.get(path, async (c) => {
      const owner = await currentOwner(c);
      if (!owner) return toLogin(c, "/admin");
      if (!owner.is_admin) return notFound(c, "ko");
      c.header("Cache-Control", "no-store");
      return c.html(adminPage({ baseUrl: baseUrl(c), admin: owner, data: await adminOverview(c.env.DB) }));
    });
  }
  const adminPost = async (c: C) => {
    if (!sameOrigin(c)) return { res: c.text("Forbidden", 403) } as const;
    const owner = await admin(c);
    if (!owner) return { res: notFound(c, "ko") } as const;
    return { owner, form: (await c.req.parseBody()) as Record<string, unknown> } as const;
  };
  app.post("/admin/reports/:id/:op{remove|dismiss}", async (c) => {
    const g = await adminPost(c);
    if ("res" in g) return g.res;
    await resolveReport(c.env.DB, g.owner, c.req.param("id") ?? "", c.req.param("op") as "remove" | "dismiss");
    return c.redirect("/admin#reports", 303);
  });
  app.post("/admin/held/:id/:op{approve|reject}", async (c) => {
    const g = await adminPost(c);
    if ("res" in g) return g.res;
    const rev = typeof g.form.rev === "string" && /^\d+$/.test(g.form.rev) ? Number(g.form.rev) : null;
    await decideHeld(c.env.DB, g.owner, c.req.param("id") ?? "", rev, c.req.param("op") as "approve" | "reject");
    return c.redirect("/admin#held", 303);
  });
  // 주의·경고 표시: 관리자가 지우기(AI가 다시 붙이지 않음) 또는 AI에게 다시 맡기기
  app.post("/admin/tools/:slug/cautions/:op{clear|recheck}", async (c) => {
    const g = await adminPost(c);
    if ("res" in g) return g.res;
    await adminSetCautions(c.env.DB, c.req.param("slug") ?? "", c.req.param("op") as "clear" | "recheck");
    return c.redirect("/admin#reports", 303);
  });
  app.post("/admin/owners/:id/:op{suspend|unsuspend}", async (c) => {
    const g = await adminPost(c);
    if ("res" in g) return g.res;
    const id = c.req.param("id") ?? "";
    if (c.req.param("op") === "suspend") await suspendOwner(c.env.DB, g.owner, id, typeof g.form.note === "string" ? g.form.note : "");
    else await unsuspendOwner(c.env.DB, g.owner, id);
    return c.redirect("/admin#suspended", 303);
  });
}
