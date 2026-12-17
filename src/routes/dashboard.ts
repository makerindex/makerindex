// 주인 대시보드(/dashboard, /ko/dashboard)와 그 안의 단추들(POST). 로그인하지 않았으면 GitHub 로그인으로 보낸다.
import { Hono } from "hono";
import type { Context } from "hono";
import {
  approveEdit,
  approveTool,
  rejectEdit,
  changeAgent,
  createAgent,
  listAgents,
  myTools,
  pendingTools,
  recentActivity,
  rejectTool,
  verifiedToolCount,
} from "../db/owners";
import type { Env } from "../env";
import { type Lang, pathFor } from "../i18n";
import { type DashboardData, dashboardPage } from "../views/dashboard";
import { designLevel } from "../lib/design";
import { ordersOfOwner } from "../db/orders";
import { ordersOn } from "./order";
import { loginPageV2 } from "../views/v2/docs-pages";
import { currentOwner, loginPath, safeNext, sameOrigin } from "./auth";
import { ownerTool, parsePeriod, toolStats } from "../db/stats";
import { utcDay } from "../lib/time";
import { notFoundPage } from "../views/policy";
import { statsPage } from "../views/stats";

type C = Context<{ Bindings: Env }>;
type Owner = NonNullable<Awaited<ReturnType<typeof currentOwner>>>;

async function render(c: C, lang: Lang, owner: Owner, extra: Pick<DashboardData, "newKey" | "error"> = {}) {
  const db = c.env.DB;
  // 「내 조사」는 조사 주문을 받는 언어에서만 보인다(켜기 전에는 대시보드가 그대로)
  const [orders, pending, agents, tools, activity, verifiedCount] = await Promise.all([
    ordersOn(c.env, lang) ? ordersOfOwner(db, owner.id) : null,
    pendingTools(db, owner.id),
    listAgents(db, owner.id),
    myTools(db, owner.id),
    recentActivity(db, owner.id),
    verifiedToolCount(db),
  ]);
  c.header("Cache-Control", "no-store");
  return c.html(dashboardPage({ lang, baseUrl: c.env.PUBLIC_BASE_URL.replace(/\/$/, ""), owner, orders, pending, agents, tools, activity, verifiedCount, ...extra }));
}

const formLang = (v: unknown): Lang => (v === "ko" ? "ko" : "en");

export function registerDashboard(app: Hono<{ Bindings: Env }>) {
  for (const lang of ["en", "ko"] as const) {
    // 새 디자인 2단계: GitHub로 보내기 전에 무엇을 읽는지 먼저 보여 주는 로그인 화면
    app.get(pathFor(lang, "/login"), async (c) => {
      const asked = safeNext(c.req.query("next"));
      const next = asked === "/dashboard" ? pathFor(lang, asked) : asked;
      c.header("Cache-Control", "no-store");
      if (await currentOwner(c)) return c.redirect(next, 302);
      if (designLevel(c.env) !== 2) return c.redirect(`/auth/github?next=${encodeURIComponent(next)}`, 302);
      return c.html(loginPageV2({ lang, baseUrl: c.env.PUBLIC_BASE_URL.replace(/\/$/, ""), next }));
    });

    app.get(pathFor(lang, "/dashboard"), async (c) => {
      const owner = await currentOwner(c);
      if (!owner) return c.redirect(loginPath(c, pathFor(lang, "/dashboard")), 302);
      const err = c.req.query("err");
      return render(c, lang, owner, err === "limit" || err === "bad_name" ? { error: err } : {});
    });

    // 도구 효과 화면(PLAN.md 18장). 내 도구가 아니면 없는 것처럼 404
    app.get(pathFor(lang, "/dashboard/tools/:slug/stats"), async (c) => {
      const slug = c.req.param("slug") ?? "";
      const here = pathFor(lang, `/dashboard/tools/${slug}/stats`);
      const owner = await currentOwner(c);
      if (!owner) return c.redirect(loginPath(c, here), 302);
      const base = c.env.PUBLIC_BASE_URL.replace(/\/$/, "");
      c.header("Cache-Control", "no-store");
      const tool = await ownerTool(c.env.DB, owner.id, slug);
      if (!tool) return c.html(notFoundPage({ lang, loggedIn: true, baseUrl: base, path: here }), 404);
      const period = parsePeriod(c.req.query("period")) ?? "30d";
      const stats = await toolStats(c.env.DB, tool, period, utcDay());
      return c.html(statsPage({ lang, baseUrl: base, owner, tool, stats }));
    });
  }

  // 단추 POST: 우리 사이트에서 온 요청 + 로그인한 주인만
  const guard = async (c: C) => {
    if (!sameOrigin(c)) return { res: c.text("Forbidden", 403) } as const;
    const owner = await currentOwner(c);
    if (!owner) return { res: c.redirect("/auth/github?next=/dashboard", 303) } as const;
    const form = await c.req.parseBody();
    return { owner, form, lang: formLang(form.hl) } as const;
  };

  app.post("/dashboard/agents", async (c) => {
    const g = await guard(c);
    if ("res" in g) return g.res;
    const result = await createAgent(c.env.DB, g.owner, String(g.form.name ?? ""), String(g.form.client_hint ?? ""));
    if (!result.ok) {
      if (result.reason === "suspended") return c.text("Forbidden", 403);
      return c.redirect(`${pathFor(g.lang, "/dashboard")}?err=${result.reason}`, 303);
    }
    // 키는 이 응답에서 한 번만 보여 준다(저장하지 않으니 다시 볼 수 없음)
    return render(c, g.lang, g.owner, { newKey: { name: result.agent.name, key: result.key } });
  });

  app.post("/dashboard/agents/:id/:op{pause|resume|revoke}", async (c) => {
    const g = await guard(c);
    if ("res" in g) return g.res;
    await changeAgent(c.env.DB, g.owner, c.req.param("id") ?? "", c.req.param("op") as "pause" | "resume" | "revoke");
    return c.redirect(`${pathFor(g.lang, "/dashboard")}#agents`, 303);
  });

  app.post("/dashboard/tools/:id/:op{approve|reject}", async (c) => {
    const g = await guard(c);
    if ("res" in g) return g.res;
    const id = c.req.param("id") ?? "";
    if (c.req.param("op") === "approve") await approveTool(c.env.DB, g.owner, id);
    else await rejectTool(c.env.DB, g.owner, id);
    return c.redirect(`${pathFor(g.lang, "/dashboard")}#pending`, 303);
  });

  // 공개된 도구의 고침(승인 대기 판) 승인·거절
  app.post("/dashboard/tools/:id/edits/:rev{[0-9]+}/:op{approve|reject}", async (c) => {
    const g = await guard(c);
    if ("res" in g) return g.res;
    const id = c.req.param("id") ?? "";
    const rev = Number(c.req.param("rev"));
    if (c.req.param("op") === "approve") await approveEdit(c.env.DB, g.owner, id, rev);
    else await rejectEdit(c.env.DB, g.owner, id, rev);
    return c.redirect(`${pathFor(g.lang, "/dashboard")}#pending`, 303);
  });
}
