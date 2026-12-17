// AI 검색 3단계(12/10 확정): 도구 페이지 맨 위 「어떤 도구인가요?」 한 문단, 주인 확인 배지
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { altKey } from "../src/lib/card";
import { nowIso } from "../src/lib/time";
import { badgeSvg } from "../src/views/badge";
import { hasBatchim } from "../src/views/tool-answer";
import { BASE, startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
const RUN = Date.now().toString(36);
const OWNER = `own_badge${RUN}`;
const PRODUCT = `Beaconly ${RUN}`;
let n = 0;

async function tool(o: { ownership?: "verified" | "unverified"; status?: string; archived?: boolean; alt?: string[]; source?: string; pricing?: string; linkFail?: string | null; owner?: string | null }) {
  const u = `${RUN}${(n++).toString(36)}`;
  const slug = `badge-tool-${u}`;
  const verified = (o.ownership ?? "verified") === "verified";
  await ctx.env.DB.prepare(
    `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, platforms, tags, alternative_to, status, ownership,
       verify_method, publish_method, source, owner_id, link_ok_at, link_fail_since, archived_at, archive_reason, created_at, updated_at, published_at)
     VALUES (?, ?, ?, 'Pings you when a scheduled job stops checking in.', 'Watches scheduled jobs and sends an alert when one misses its check-in.', 'People who run cron jobs.', 'app', ?, ?, ?, '["windows","macos"]', '[]', ?, ?, ?, ?, 'key', ?, ?, '2026-12-09T00:00:00.000Z', ?, ?, ?, ?, '2026-12-08T00:00:00.000Z', ?)`,
  )
    .bind(
      `tool_badgetest${u}`, slug, `Beacon ${u}`, `https://${slug}.example.com/`, `${slug}.example.com`, o.pricing ?? "freemium", JSON.stringify(o.alt ?? []), o.status ?? "published",
      verified ? "verified" : "unverified", verified ? "dns" : null, o.source ?? "agent", o.owner === undefined ? OWNER : o.owner, o.linkFail ?? null,
      o.archived ? nowIso() : null, o.archived ? "quiet" : null, nowIso(), nowIso(),
    )
    .run();
  if (verified) {
    await ctx.env.DB.prepare("INSERT INTO verifications (id, tool_id, owner_id, method, token, status, checked_at, created_at) VALUES (?, ?, ?, 'dns', 'tok', 'passed', '2026-12-10T00:00:00.000Z', ?)")
      .bind(`ver_badge${u}`, `tool_badgetest${u}`, OWNER, nowIso())
      .run()
      .catch(() => undefined);
  }
  return slug;
}

beforeAll(async () => {
  ctx = await startApp();
  await ctx.env.DB.prepare("INSERT INTO owners (id, display_name, github_login, status, created_at) VALUES (?, 'Badge', 'badge', 'active', ?)").bind(OWNER, nowIso()).run();
});
afterAll(async () => {
  await ctx.env.DB.prepare("DELETE FROM tools WHERE id LIKE 'tool_badgetest%'").run();
  await ctx.env.DB.prepare("DELETE FROM sessions WHERE owner_id = ?").bind(OWNER).run().catch(() => undefined);
  await ctx.env.DB.prepare("DELETE FROM owners WHERE id = ?").bind(OWNER).run().catch(() => undefined);
  await ctx?.dispose();
});

describe("도구 페이지 첫 문단", () => {
  it("조사: 받침에 따라 은/는, 이에요/예요", () => {
    expect(hasBatchim("앱")).toBe(true);
    expect(hasBatchim("AI 에이전트")).toBe(false);
    expect(hasBatchim("NeverDownPC")).toBe(false);
    expect(hasBatchim("Clip Tidy")).toBe(false);
    expect(hasBatchim("Healthcheck")).toBe(true);
  });

  it("주인 확인된 도구: 질문 제목, 카드 사실 문장, 대신할 제품, FAQPage JSON-LD", async () => {
    const slug = await tool({ alt: ["Cronitor"] });
    const ko = await (await ctx.fetchApp(`/ko/tools/${slug}`)).text();
    expect(ko).toContain("어떤 소프트웨어인가요?");
    expect(ko).toContain("Windows·macOS에서 쓰는 앱이에요.");
    expect(ko).toContain("무료로 시작할 수 있고 일부 기능은 유료예요.");
    expect(ko).toContain("소유자 확인(DNS 기록)을 마쳤어요.");
    expect(ko).toContain("대표 링크는");
    expect(ko).toMatch(/chip chip-dashed">Cronitor</);
    expect(ko).toContain('"@type":"FAQPage"');
    const en = await (await ctx.fetchApp(`/tools/${slug}`)).text();
    expect(en).toContain(`What is Beacon`);
    expect(en).toContain("is an app for Windows and macOS.");
    expect(en).toContain("verified ownership on");
  });

  it("가져온 도구: 공개 목록에서 가져와 AI가 요약했다고 쓰고, 대신할 제품은 보이지 않음", async () => {
    const slug = await tool({ ownership: "unverified", source: "import_github", alt: ["Cronitor"], owner: null });
    const ko = await (await ctx.fetchApp(`/ko/tools/${slug}`)).text();
    expect(ko).toContain("공개 목록(GitHub)에서 가져와 AI가 요약한 정보예요.");
    expect(ko).not.toContain("대신할 수 있는 제품:");
  });

  it("같은 이름을 적은 주인 확인 도구가 3개면 링크 칩", async () => {
    const slugs = [await tool({ alt: [PRODUCT] }), await tool({ alt: [PRODUCT] }), await tool({ alt: [PRODUCT] })];
    const ko = await (await ctx.fetchApp(`/ko/tools/${slugs[0]}`)).text();
    expect(ko).toContain(`/ko/alternatives/${altKey(PRODUCT)}`);
    expect(ko).toContain(`${PRODUCT} 대신 3`);
  });
});

describe("주인 확인 배지", () => {
  it("그림: 확인됨·목록만·없음, 모양 두 가지", () => {
    expect(badgeSvg("verified")).toContain("Owner verified on");
    expect(badgeSvg("verified", "card", "dark")).toContain("#0b111c");
    expect(badgeSvg("verified", "flat")).toContain("owner verified");
    expect(badgeSvg("verified", "flat")).toContain("™");
    expect(badgeSvg("listed", "flat")).toContain("™");
    expect(badgeSvg("listed")).toContain("Listed on");
    expect(badgeSvg("listed")).not.toContain("#56e6c0");
    expect(badgeSvg("none")).toContain('width="1"');
    // GitHub 저장소로 확인한 카드는 저장소만 증명하므로 「Repo verified」(12/16 대표 결정)
    expect(badgeSvg("verified", "card", "light", "repo")).toContain("Repo verified on");
    expect(badgeSvg("verified", "card", "light", "repo")).not.toContain("Owner verified");
    expect(badgeSvg("verified", "flat", "dark", "repo")).toContain("repo verified");
  });

  it("주소: 지금 상태로 그리고, 쿠키 없이 SVG로 보낸다", async () => {
    const ok = await tool({});
    const r = await ctx.fetchApp(`/badge/${ok}.svg?style=flat`);
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toContain("image/svg+xml");
    expect(r.headers.get("set-cookie")).toBeNull();
    expect(await r.text()).toContain("owner verified");

    const archived = await tool({ archived: true });
    expect(await (await ctx.fetchApp(`/badge/${archived}.svg`)).text()).toContain("Listed on");
    const unverified = await tool({ ownership: "unverified" });
    expect(await (await ctx.fetchApp(`/badge/${unverified}.svg`)).text()).toContain("Listed on");
    const hidden = await tool({ status: "hidden" });
    expect(await (await ctx.fetchApp(`/badge/${hidden}.svg`)).text()).not.toContain("MakerIndex");
    expect((await ctx.fetchApp(`/badge/no-such-tool-${RUN}.svg`)).status).toBe(404);
  });

  it("배지로 들어온 사람만 센다(로봇·그냥 방문은 빼고), 주인 화면에 코드와 숫자", async () => {
    const slug = await tool({});
    const human = { "user-agent": "Mozilla/5.0 (Windows NT 10.0) Chrome/130" };
    await ctx.fetchApp(`/tools/${slug}?ref=badge`, { headers: human });
    await ctx.fetchApp(`/tools/${slug}?ref=badge`, { headers: human });
    await ctx.fetchApp(`/tools/${slug}?ref=badge`, { headers: { "user-agent": "Googlebot/2.1" } });
    await ctx.fetchApp(`/tools/${slug}`, { headers: human });
    await ctx.settle();
    const row = await ctx.env.DB.prepare("SELECT SUM(badge_clicks) AS n FROM daily_stats d JOIN tools t ON t.id = d.tool_id WHERE t.slug = ?").bind(slug).first<{ n: number }>();
    expect(row?.n).toBe(2);

    const { createSession } = await import("../src/db/owners");
    const { token } = await createSession(ctx.env.DB, OWNER, "dev");
    const manage = await (await ctx.fetchApp(`/ko/dashboard/tools/${slug}`, { headers: { cookie: `mi_session=${token}` } })).text();
    expect(manage).toContain("배지 달기");
    expect(manage).toContain(`${BASE}/badge/${slug}.svg`);
    expect(manage).toContain(`?ref=badge`);
    expect(manage).toContain("<strong>2</strong>명");
    expect(manage).toContain("data-copy-from=\"badge-html\"");

    const unverified = await tool({ ownership: "unverified" });
    const m2 = await (await ctx.fetchApp(`/ko/dashboard/tools/${unverified}`, { headers: { cookie: `mi_session=${token}` } })).text();
    expect(m2).toContain("소유자 확인을 마치면 배지가 바로 생겨요.");
    expect(m2).not.toContain("data-copy-from");
  });
});
