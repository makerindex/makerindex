// 사람용 공개 화면. 영어는 주소 앞에 아무것도 없고, 한국어는 /ko/… (PLAN.md 17장: 언어별 주소)
import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { isSelfTest, pageKind, recordUsage, webSource } from "../db/usage";
import type { Env } from "../env";
import { KINDS, PLATFORMS, PRICINGS, type Kind, type Platform, type Pricing, getPublishedTool, outboundUrl, recentTools, searchTools, toolCounts } from "../db/tools";
import { type Lang, pathFor, preferredFromHeader, splitLangPath } from "../i18n";
import { aiVisitKind, isAiVisit, recordBadgeClick, recordEmptySearch, recordPageAiRead } from "../db/stats";
import { type BadgeState, badgeSvg } from "../views/badge";
import { utcDay } from "../lib/time";
import { homePage } from "../views/home";
import { type ListFilters, PAGE_SIZE, listPage } from "../views/list";
import { connectPage } from "../views/connect";
import { alternativesWithAny, getAlternatives, listAlternatives } from "../db/alternatives";
import { collectionsForTool, getCollection, listCollections, recentChanges, verifiedDates } from "../db/collections";
import { alternativesPage, alternativesTooFewPage } from "../views/alternatives";
import { agentGuide } from "../lib/agent-guide";
import { collectionPage, collectionsIndexPage } from "../views/collections";
import { docsApiPage } from "../views/docs";
import { makersPage } from "../views/makers";
import { POLICY_SLUGS, notFoundPage, policyPage } from "../views/policy";
import { oneRowPage } from "../views/one-row";
import { toolPage } from "../views/tool";
import { RESEARCH_DATA_PATH, RESEARCH_PATH, researchPage } from "../views/research";
import { READABILITY_DATA, READABILITY_DATA_PATH, READABILITY_PATH, readabilityPage } from "../views/research-readability";
import { LAUNCH_PATH, launchPage } from "../views/launch";
import { CHECK_PATH, findCheckPage } from "../views/find-check";
import { checkAddressInput, runFindCheck, takeCheckQuota } from "../db/find-check";
import researchData from "../data/research-claude-tool-directory.json";

type App = Hono<{ Bindings: Env }>;

// 로봇·링크 미리보기·자동 프로그램(사람 클릭만 세려고). 이름 없는(빈) 것도 로봇으로 본다
const BOT_UA =
  /bot|crawl|spider|slurp|preview|fetch|curl|wget|python|headless|scrape|http-client|monitor|facebookexternalhit|whatsapp|iframely|embedly|axios|undici|okhttp|java\/|libwww|go-http|lighthouse|pagespeed|pingdom|uptime|statuscake|postman|insomnia|^node\b|^deno\b|^bun\//i;
export function isBot(ua: string | undefined): boolean {
  return !ua || BOT_UA.test(ua);
}

function pick<T extends string>(values: string[], allowed: readonly T[]): T[] {
  return [...new Set(values.filter((v): v is T => (allowed as readonly string[]).includes(v)))];
}

export function parseFilters(url: URL): ListFilters {
  const sp = url.searchParams;
  const pageNum = Number.parseInt(sp.get("page") ?? "1", 10);
  const os = sp.get("os") ?? "";
  return {
    q: (sp.get("q") ?? "").trim().slice(0, 200),
    kinds: pick<Kind>(sp.getAll("kind"), KINDS),
    pricings: pick<Pricing>(sp.getAll("pricing"), PRICINGS),
    platform: (PLATFORMS as readonly string[]).includes(os) ? (os as Platform) : null,
    verifiedOnly: sp.get("verified") === "1",
    openSourceOnly: sp.get("oss") === "1",
    includeArchived: sp.get("archived") === "1",
    page: Number.isFinite(pageNum) && pageNum > 0 ? Math.min(pageNum, 500) : 1,
  };
}

function registerPages(app: App, lang: Lang) {
  const p = (path: string) => pathFor(lang, path);
  const base = (c: { env: Env }) => c.env.PUBLIC_BASE_URL.replace(/\/$/, "");

  app.get(p("/"), async (c) => {
    const [recent, counts] = await Promise.all([recentTools(c.env.DB, 6), toolCounts(c.env.DB)]);
    return c.html(homePage({ lang, baseUrl: base(c), recent, counts }));
  });

  app.get(p("/tools"), async (c) => {
    const filters = parseFilters(new URL(c.req.url));
    const { tools, total } = await searchTools(c.env.DB, {
      q: filters.q || undefined,
      kinds: filters.kinds,
      pricings: filters.pricings,
      platform: filters.platform ?? undefined,
      verifiedOnly: filters.verifiedOnly,
      openSourceOnly: filters.openSourceOnly,
      includeArchived: filters.includeArchived,
      offset: (filters.page - 1) * PAGE_SIZE,
      limit: PAGE_SIZE,
    });
    if (filters.q && filters.page === 1 && total === 0 && !isBot(c.req.header("user-agent")) && !isSelfTest(c.req, getCookie(c, "mi_self"))) {
      const filtered = filters.kinds.length > 0 || filters.pricings.length > 0 || Boolean(filters.platform) || filters.verifiedOnly || filters.openSourceOnly;
      c.executionCtx.waitUntil(recordEmptySearch(c.env.DB, "web", filters.q, filtered, utcDay()).catch((err) => console.error("empty search", err)));
    }
    return c.html(listPage({ lang, baseUrl: base(c), filters, tools, total }));
  });

  app.get(p("/tools/:slug"), async (c) => {
    const tool = await getPublishedTool(c.env.DB, c.req.param("slug") ?? "");
    if (!tool) return c.html(notFoundPage({ lang, baseUrl: base(c), path: new URL(c.req.url).pathname }), 404);
    // AI 봇이 읽었거나 AI 답변의 링크로 왔으면 「AI가 페이지를 읽은 횟수」 +1(응답 뒤에 센다)
    if (isAiVisit(c.req.header("user-agent"), c.req.header("referer"), new URL(c.req.url))) {
      c.executionCtx.waitUntil(recordPageAiRead(c.env.DB, tool.slug, utcDay()).catch((err) => console.error("page stats", err)));
      c.executionCtx.waitUntil(recordUsage(c.env.DB, utcDay(), "web", "ai_read", aiVisitKind(c.req.header("user-agent"))).catch((err) => console.error("usage", err)));
    }
    // 주인 확인 배지를 눌러 온 사람(로봇은 세지 않음)
    if (c.req.query("ref") === "badge" && !isBot(c.req.header("user-agent"))) {
      c.executionCtx.waitUntil(recordBadgeClick(c.env.DB, tool.slug, utcDay()).catch((err) => console.error("badge stats", err)));
    }
    const [collections, verified, alternatives] = await Promise.all([
      collectionsForTool(c.env.DB, tool.tags),
      tool.ownership === "verified" ? verifiedDates(c.env.DB, [tool.slug]) : Promise.resolve({} as Record<string, string>),
      tool.ownership === "verified" && tool.alternative_to.length ? listAlternatives(c.env.DB) : Promise.resolve([]),
    ]);
    return c.html(toolPage({ lang, baseUrl: base(c), tool, collections, verifiedAt: verified[tool.slug] ?? null, alternatives }));
  });

  app.get(p(RESEARCH_PATH), (c) => c.html(researchPage({ lang, baseUrl: base(c) })));
  app.get(p(READABILITY_PATH), (c) => c.html(readabilityPage({ lang, baseUrl: base(c) })));
  app.get(p("/collections"), async (c) => c.html(collectionsIndexPage({ lang, baseUrl: base(c), list: await listCollections(c.env.DB) })));
  app.get(p("/collections/:tag"), async (c) => {
    const coll = await getCollection(c.env.DB, c.req.param("tag") ?? "");
    if (!coll) return c.html(notFoundPage({ lang, baseUrl: base(c), path: new URL(c.req.url).pathname }), 404);
    const slugs = coll.tools.map((x) => x.slug);
    const [all, verified, changes, alts] = await Promise.all([
      listCollections(c.env.DB),
      verifiedDates(c.env.DB, slugs),
      recentChanges(c.env.DB, slugs),
      listAlternatives(c.env.DB),
    ]);
    const related = all
      .filter((x) => x.tag !== coll.tag)
      .sort((a, b) => Number(b.grp === coll.grp) - Number(a.grp === coll.grp) || b.count - a.count)
      .slice(0, 4);
    return c.html(collectionPage({ lang, baseUrl: base(c), coll, related, verified, changes, alternatives: alternativesWithAny(alts, slugs).slice(0, 4) }));
  });
  // 「X 대신 쓸 작은 도구」(같은 이름을 적은 주인 확인 도구가 3개 이상일 때만)
  app.get(p("/alternatives/:key"), async (c) => {
    const key = c.req.param("key") ?? "";
    const found = await getAlternatives(c.env.DB, key);
    if (!found.page) {
      if (found.count > 0) return c.html(alternativesTooFewPage({ lang, baseUrl: base(c), key, name: found.name, count: found.count }), 404);
      return c.html(notFoundPage({ lang, baseUrl: base(c), path: new URL(c.req.url).pathname }), 404);
    }
    const alt = found.page;
    const slugs = alt.tools.map((x) => x.slug);
    const [verified, changes, colls, alts] = await Promise.all([verifiedDates(c.env.DB, slugs), recentChanges(c.env.DB, slugs), listCollections(c.env.DB), listAlternatives(c.env.DB)]);
    const inColls = colls.filter((k) => alt.tools.some((x) => x.tags.includes(k.tag))).slice(0, 4);
    return c.html(alternativesPage({ lang, baseUrl: base(c), alt, verified, changes, collections: inColls, others: alternativesWithAny(alts, slugs, alt.key).slice(0, 4) }));
  });
  app.get(p("/makers"), (c) => c.html(makersPage({ lang, baseUrl: base(c) })));
  app.get(p(LAUNCH_PATH), (c) => c.html(launchPage({ lang, baseUrl: base(c) })));
  // AI가 내 도구를 찾을 수 있을까? 점검(12/12 확정). 주소·결과는 저장하지 않고, 같은 곳에서 1분 10번·하루 50번까지
  app.get(p(CHECK_PATH), (c) => c.html(findCheckPage({ lang, baseUrl: base(c) })));
  app.post(p(CHECK_PATH), async (c) => {
    const form = (await c.req.parseBody()) as Record<string, unknown>;
    const input = typeof form.url === "string" ? form.url.trim().slice(0, 2000) : "";
    const url = checkAddressInput(input);
    if (!url) return c.html(findCheckPage({ lang, baseUrl: base(c), input, error: "bad_url" }), 400);
    const over = await takeCheckQuota(c.env.DB, c.req.header("cf-connecting-ip"));
    if (over) return c.html(findCheckPage({ lang, baseUrl: base(c), input, error: over === "minute" ? "too_many_minute" : "too_many_day" }), 429);
    // Worker는 자기 도메인을 바깥으로 다시 부를 수 없다(522): 우리 주소는 안에서 바로 연다
    const own = new URL(base(c)).host;
    const fetcher = (u: string, init?: RequestInit) => (new URL(u).host === own ? Promise.resolve(app.fetch(new Request(u, init), c.env, c.executionCtx)) : fetch(u, init));
    const result = await runFindCheck(c.env.DB, url, { fetcher });
    c.header("Cache-Control", "no-store");
    return c.html(findCheckPage({ lang, baseUrl: base(c), input: url, result }));
  });
  app.get(p("/connect"), (c) => c.html(connectPage({ lang, baseUrl: base(c) })));
  app.get(p("/docs/api"), (c) => c.html(docsApiPage({ lang, baseUrl: base(c) })));
  // AI가 읽는 올리기 안내서(마크다운, 영어). 스킬과 같은 내용
  app.get(p("/docs/agents"), (c) => {
    c.header("Content-Type", "text/markdown; charset=utf-8");
    c.header("Cache-Control", "public, max-age=3600");
    return c.body(agentGuide(base(c)));
  });

  for (const slug of POLICY_SLUGS) {
    app.get(p(`/${slug}`), (c) => c.html(policyPage({ lang, baseUrl: base(c), slug })));
  }
  // 표 한 줄(12/11 확정 시안 OneRow)
  app.get(p("/one-row"), (c) => c.html(oneRowPage({ lang, baseUrl: base(c) })));
}

export function registerWeb(app: App) {
  // 언어 고르기: ?hl=en|ko 로 고르면 기억한다. 처음 온 사람이 한국어 브라우저면 한국어 주소로 보낸다(검색 로봇은 그대로)
  app.use("*", async (c, next) => {
    if (c.req.method !== "GET") return next();
    const url = new URL(c.req.url);
    const { lang, rest } = splitLangPath(url.pathname);
    const isPage = rest === "/" || /^\/(tools|makers|connect|docs|dashboard|privacy|terms|takedown|free-forever|ranking|one-row|report|claim|collections|alternatives|research)(\/|$)/.test(rest);
    if (!isPage) return next();

    const hl = url.searchParams.get("hl");
    if (hl === "en" || hl === "ko") {
      setCookie(c, "lang", hl, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "Lax", secure: url.protocol === "https:" });
      url.searchParams.delete("hl");
      return c.redirect(url.pathname + url.search, 302);
    }
    if (lang === "en" && !getCookie(c, "lang") && preferredFromHeader(c.req.header("accept-language")) === "ko" && !isBot(c.req.header("user-agent"))) {
      return c.redirect(pathFor("ko", rest) + url.search, 302);
    }
    // 대표·AI 점검 표시: ?self=1이면 이 브라우저의 방문을 self로 따로 센다(?self=0이면 지움)
    const self = url.searchParams.get("self");
    if (self === "1" || self === "0") {
      if (self === "1") setCookie(c, "mi_self", "1", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "Lax", secure: url.protocol === "https:", httpOnly: true });
      else deleteCookie(c, "mi_self", { path: "/" });
      url.searchParams.delete("self");
      return c.redirect(url.pathname + url.search, 302);
    }
    await next();
    // 사람 방문 수·어디서 왔는지(로봇 뺌). 누가 왔는지는 남기지 않는다
    const ua = c.req.header("user-agent");
    if (c.res.status === 200 && !isBot(ua)) {
      const source = isSelfTest(c.req, getCookie(c, "mi_self")) ? "self" : webSource(c.req.header("referer"), url);
      c.executionCtx.waitUntil(recordUsage(c.env.DB, utcDay(), "web", pageKind(rest), source).catch((err) => console.error("usage", err)));
    }
  });

  registerPages(app, "en");
  registerPages(app, "ko");

  // 실험 원자료(공개 글의 숫자를 누구나 다시 셀 수 있게)
  app.get(RESEARCH_DATA_PATH, (c) => {
    c.header("Cache-Control", "public, max-age=3600");
    c.header("Access-Control-Allow-Origin", "*");
    return c.json(researchData);
  });
  // 정기 측정 1호의 합계(사이트별 결과는 없음)
  app.get(READABILITY_DATA_PATH, (c) => {
    c.header("Cache-Control", "public, max-age=3600");
    c.header("Access-Control-Allow-Origin", "*");
    return c.json(READABILITY_DATA);
  });

  // 주인 확인 배지 그림. 지금 상태로 매번 그린다(쿠키·방문자 기록 없음)
  app.get("/badge/:file", async (c) => {
    const file = c.req.param("file") ?? "";
    const slug = file.endsWith(".svg") ? file.slice(0, -4) : "";
    const row = slug
      ? await c.env.DB.prepare("SELECT status, ownership, archived_at FROM tools WHERE slug = ?").bind(slug).first<{ status: string; ownership: string; archived_at: string | null }>()
      : null;
    const state: BadgeState = row?.status !== "published" ? "none" : row.ownership === "verified" && !row.archived_at ? "verified" : "listed";
    const body = badgeSvg(state, c.req.query("style") === "flat" ? "flat" : "card", c.req.query("theme") === "dark" ? "dark" : "light");
    return c.body(body, row ? 200 : 404, {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=1800",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    });
  });

  // 사이트로 넘어가기. 사람의 클릭만 센다(로봇·대표·AI 점검은 세지 않고 보내기만).
  // 쓰임 숫자에는 사람·점검(self)을 나눠 「go」로 남긴다(2026-12-10 토론: 점검 클릭이 주인 화면·보관 판단 숫자에 섞이던 것 고침)
  app.get("/go/:slug", async (c) => {
    const slug = c.req.param("slug") ?? "";
    const human = !isBot(c.req.header("user-agent"));
    const self = human && isSelfTest(c.req, getCookie(c, "mi_self"));
    const counted = human && !self;
    const url = counted
      ? await outboundUrl(c.env.DB, slug, utcDay())
      : (await getPublishedTool(c.env.DB, slug))?.url ?? null;
    if (!url) return c.html(notFoundPage({ lang: "en", baseUrl: c.env.PUBLIC_BASE_URL, path: `/go/${slug}` }), 404);
    if (human) {
      const source = self ? "self" : webSource(c.req.header("referer"), new URL(c.req.url));
      c.executionCtx.waitUntil(recordUsage(c.env.DB, utcDay(), "web", "go", source).catch((err) => console.error("usage", err)));
    }
    c.header("Cache-Control", "no-store");
    c.header("X-Robots-Tag", "noindex");
    return c.redirect(url, 302);
  });
}

