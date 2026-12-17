// 새 디자인(env.NEW_DESIGN) 페이지: 한국어·영어 모두 열리는지, 링크가 이어지는지, 꺼 두면 예전 그대로인지
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type FindCheckResult, findAppJsonLd } from "../src/db/find-check";
import { ORDER_OPEN, PLANS, prices } from "../src/lib/plans";
import { SHEETS, V2_JS, V2_JS_URL, sheetUrl } from "../src/views/v2/layout";
import { checkedPage, exampleResult } from "../src/views/v2/checked";
import { CALLS_DATA } from "../src/views/v2/research";
import research from "../src/data/research-claude-tool-directory.json";
import { BASE, startApp } from "./helpers";
import { ALLOWED, checkLinks, checkNoKorean, checkScripts, checkShape, ko, visible } from "./page-checks";

const NEW = ["/audit", "/audit/sample", "/audit/example", "/research", "/about"];
const PAGES = ["/", "/makers/check", "/makers/check?example=1", ...NEW, "/pricing", "/research/claude-tool-directory", "/research/ai-readability-2026-12"];
const OLD = ["/tools", "/collections", "/connect", "/makers", "/ranking", "/refund", "/privacy", "/terms", "/takedown", "/free-forever", "/docs/api", "/makers/launch", "/one-row"];

let on: Awaited<ReturnType<typeof startApp>>;
let off: Awaited<ReturnType<typeof startApp>>;
const html = new Map<string, string>();

beforeAll(async () => {
  // 신청을 연 언어가 있으면(ORDER_OPEN) 신청 화면도 함께 켠다: 여는 날 이 시험을 고치지 않아도 되게
  const open = (["ko", "en"] as const).filter((x) => ORDER_OPEN[x]).join(",");
  on = await startApp({ NEW_DESIGN: "1", ...(open ? { ORDERS: open, POLAR_ACCESS_TOKEN: "x", POLAR_WEBHOOK_SECRET: "x", POLAR_PRODUCT_BASIC: "x", POLAR_PRODUCT_STANDARD: "x" } : {}) });
  off = await startApp({ NEW_DESIGN: undefined });
  for (const path of PAGES) for (const p of [path, ko(path)]) {
    const res = await on.fetchApp(p);
    expect(res.status, p).toBe(200);
    html.set(p, await res.text());
  }
}, 60_000);
afterAll(async () => {
  await on.dispose();
  await off.dispose();
});

describe("새 페이지", () => {
  it("큰 제목은 하나, 같은 id는 없고, 남은 시안 표시도 없다", () => {
    for (const [p, h] of html) checkShape(p, h);
  });

  it("영어 페이지에 한국어가 남아 있지 않다", () => {
    for (const [p, h] of html) if (!p.startsWith("/ko")) checkNoKorean(p, h);
  });

  it("바깥 스크립트·끼워 넣은 스크립트가 없다", () => {
    for (const [p, h] of html) checkScripts(p, h);
  });

  it("안쪽 링크는 모두 열리고, 페이지 안 이동 자리도 있다", async () => {
    await checkLinks(html, on.fetchApp);
  }, 60_000);

  it("요금은 한 곳의 값과 같다", () => {
    // 다섯 가지 방식: ChatGPT와 Claude는 웹 검색 있이·없이, Gemini는 검색 없이
    for (const p of [PLANS.basic, PLANS.standard]) expect(p.questions * 5 * (p.runs.light + p.runs.mid + p.runs.top)).toBe(p.answers);
    for (const p of ["/", "/audit", "/pricing"]) {
      for (const [path, lang] of [[p, "en"], [ko(p), "ko"]] as const) {
        const x = prices(lang), h = html.get(path)!;
        for (const v of [x.basicBig, x.standardBig, x.deepBig, x.upgrade]) expect(h, `${path} ${v}`).toContain(v);
        expect(h, `${path} 할인 다시 조사는 없앰(12/16)`).not.toMatch(/반값|half price/i);
      }
    }
  });

  it("첫 화면에 도구 정보(이름·설명·가격·지원 OS) JSON-LD가 빠짐없이 있다", () => {
    for (const p of ["/", "/ko"]) {
      const h = html.get(p)!;
      expect(findAppJsonLd(h), p).toEqual({ type: "WebApplication", missing: [] });
      const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(h)![1]!);
      const app = ld["@graph"].find((x: { "@type": string }) => x["@type"] === "WebApplication");
      const ko = p === "/ko";
      expect(app.offers.map((x: { price: string; priceCurrency: string }) => `${x.price} ${x.priceCurrency}`), p).toEqual(
        ko ? ["0 KRW", `${PLANS.basic.won} KRW`, `${PLANS.standard.won} KRW`] : ["0 USD", `${PLANS.basic.usd} USD`, `${PLANS.standard.usd} USD`],
      );
      expect(app.offers.map((x: { availability: string }) => x.availability.split("/").pop()), p).toEqual(ORDER_OPEN[ko ? "ko" : "en"] ? ["InStock", "InStock", "InStock"] : ["InStock", "PreOrder", "PreOrder"]);
      expect(app.operatingSystem).toBe("Web");
      expect(app.publisher["@id"]).toBe(`${BASE}/#org`);
    }
  });

  it("첫 화면 아래에 MakerIndex가 등록된 곳 네 군데가 있다(공식 레지스트리는 링크 없는 박스)", () => {
    for (const p of ["/", "/ko"]) {
      const h = html.get(p)!;
      for (const href of ["https://claude.ai/plugins/id/plugin_019nVPhuSeDmPpXJmQM68W1J", "https://mcpservers.org/servers/makerindex-dev-connect", "https://glama.ai/mcp/connectors/io.github.lifisfree-alt/makerindex"])
        expect(h, `${p} ${href}`).toContain(`href="${href}" target="_blank" rel="noopener"`);
    }
    expect(html.get("/ko")).toContain('<span class="btn quiet small reg-box"><svg class="ico reg-check" aria-hidden="true"><use href="#i-check"/></svg>공식 MCP Registry</span>');
    expect(html.get("/ko")!.match(/class="ico reg-check"/g)).toHaveLength(4);
    expect(html.get("/")).toContain('<svg class="ico reg-check" aria-hidden="true"><use href="#i-check"/></svg>Official MCP Registry</span>');
    expect(html.get("/")).not.toContain("registry.modelcontextprotocol.io");
  });

  it("언어 짝 주소와 대표 주소가 맞다", () => {
    expect(html.get("/ko/audit")).toContain(`<link rel="canonical" href="${BASE}/ko/audit">`);
    expect(html.get("/audit")).toContain(`<link rel="alternate" hreflang="ko" href="${BASE}/ko/audit">`);
    expect(html.get("/makers/check?example=1")).toContain('<meta name="robots" content="noindex">');
    expect(html.get("/makers/check")).not.toContain("noindex");
  });

  it("모양과 스크립트 파일이 나간다", async () => {
    for (const s of Object.keys(SHEETS)) {
      const res = await on.fetchApp(`/static/v2-${s}.css`);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toContain("text/css");
    }
    // 주소의 v가 지금 파일과 맞을 때만 오래 보관(배포 중 옛 파일이 새 주소로 굳지 않게)
    const js = await on.fetchApp(V2_JS_URL);
    expect(js.headers.get("cache-control")).toContain("immutable");
    expect((await on.fetchApp("/static/v2.js?v=old")).headers.get("cache-control")).toBe("no-store");
    expect((await on.fetchApp(sheetUrl("home"))).headers.get("cache-control")).toContain("immutable");
    expect((await on.fetchApp("/static/v2-home.css?v=old")).headers.get("cache-control")).toBe("no-store");
    expect(await js.text()).toBe(V2_JS);
    expect(() => new Function(V2_JS)).not.toThrow();
  });

  it("사이트맵과 AI 안내에 새 주소가 있다", async () => {
    const map = await (await on.fetchApp("/sitemap.xml")).text();
    const llms = await (await on.fetchApp("/llms.txt")).text();
    for (const p of NEW) {
      expect(map).toContain(`<loc>${BASE}${p}</loc>`);
      expect(map).toContain(`<loc>${BASE}/ko${p}</loc>`);
      expect(llms).toContain(`${BASE}${p}`);
    }
    expect(llms).not.toContain("\\n");
    // 파는 것(조사)을 먼저, 도구 목록은 그다음
    expect(llms.split("\n")[2]).toContain("measures whether AI assistants recommend a product");
    expect(llms.indexOf(`${BASE}/audit `)).toBeLessThan(llms.indexOf(`${BASE}/mcp`));
    for (const x of [PLANS.basic, PLANS.standard]) expect(llms).toContain(`$${x.usd} or ${x.won.toLocaleString("en-US")} KRW, ${x.questions} questions, ${x.answers} AI answers`);
    expect(llms.split(`${BASE}/makers/check`).length).toBe(2);
  });

  it("연구 받아 보기(RSS)가 두 언어로 나간다", async () => {
    for (const p of ["/research/rss.xml", "/ko/research/rss.xml"]) {
      const res = await on.fetchApp(p);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toContain("application/rss+xml");
      const xml = await res.text();
      expect(xml.match(/<item>/g)).toHaveLength(2);
      if (!p.startsWith("/ko")) expect(xml).not.toMatch(/[가-힣]/);
    }
  });

  it("12/10 연구의 합계는 원래 기록과 같고, 질문 원문은 나가지 않는다", async () => {
    const rows = (research as unknown as { questions: { should_call?: boolean; [k: string]: unknown }[] }).questions;
    expect(rows).toHaveLength(CALLS_DATA.tests.first.asks_for_a_tool.questions + CALLS_DATA.tests.first.unrelated.questions);
    const body = await (await on.fetchApp("/research/claude-tool-directory/data.json")).text();
    expect(JSON.parse(body)).toEqual(CALLS_DATA);
    expect(html.get("/research/claude-tool-directory")).toContain("82%");
  });
});

describe("무료 점검", () => {
  const post = (path: string, url: string) => on.fetchApp(path, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "Mozilla/5.0 makerindex-selftest" }, body: new URLSearchParams({ url }) });

  it("주소가 잘못되면 적은 값을 지키고 알려 준다", async () => {
    const res = await post("/ko/makers/check", 'x"><img src=x onerror=1>');
    expect(res.status).toBe(400);
    const h = await res.text();
    expect(h).toContain('role="alert"');
    expect(h).toContain("공개 웹 주소를 넣어 주세요");
    expect(h).not.toContain("<img src=x");
  });

  it("우리 사이트를 점검하면 결과 화면이 나온다", async () => {
    const res = await post("/makers/check", `${BASE}/audit`);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const h = await res.text();
    expect(h).toMatch(/We found <em class="none">\d+ things?<\/em> to fix|We found <em>nothing to fix<\/em>/);
    expect(h).toContain("of 8");
    expect(h).toContain("of 6");
    expect(h).not.toMatch(/of 9\b/);
    expect(visible(h)).toContain(`${new URL(BASE).host}/audit`);
    expect(visible(h).replace(ALLOWED, "")).not.toMatch(/[가-힣]/);
  });

  const render = async (lang: "ko" | "en", change: (r: FindCheckResult) => void) => {
    const r = exampleResult(lang);
    change(r);
    return String(await checkedPage({ lang, baseUrl: BASE, result: r }));
  };
  const set = (r: FindCheckResult, key: string, state: "ok" | "no" | "na", facts: object) => {
    const i = r.items.findIndex((x) => x.key === key);
    r.items[i] = { key, state, facts } as FindCheckResult["items"][number];
  };

  it("주소를 받아 칸에 채워 두기만 하고 점검은 누를 때 돈다(고객 행동 지도 12/17)", async () => {
    const h = await (await on.fetchApp(`/ko/makers/check?url=${encodeURIComponent('https://x.example/"><b>')}`)).text();
    expect(h).toContain('value="https://x.example/&quot;&gt;&lt;b&gt;"');
    expect(h).not.toContain('<input type="hidden" name="url"');
  });

  it("올라 있는데 소유자 확인 전이면 확인으로 잇고, 확인했으면 잇지 않는다", async () => {
    const no = await render("ko", (r) => set(r, "listed", "ok", { slug: "my-app", name: "My App", verified: false }));
    expect(no).toContain('href="/ko/claim/my-app"');
    expect(no).toContain("소유자가 확인된 서비스가 먼저 나오고");
    const yes = await render("en", (r) => set(r, "listed", "ok", { slug: "my-app", name: "My App", verified: true }));
    expect(yes).not.toContain("/claim/");
    expect(yes).toContain("the owner is verified");
  });

  it("남의 페이지에서 온 글을 그대로 끼워 넣지 않는다", async () => {
    const bad = `"><script>alert(1)</script>`;
    for (const lang of ["ko", "en"] as const) {
      const h = await render(lang, (r) => {
        r.name = bad;
        set(r, "text", "no", { chars: 12, sample: bad });
        set(r, "meta", "ok", { title: bad, descLen: 80 });
        set(r, "canonical", "no", { href: `https://duresem.example/${bad}` });
        set(r, "jsonld", "ok", { type: bad, missing: [bad] });
        set(r, "listed", "ok", { slug: `a"b`, name: bad });
        r.refs = { cloudflare: true, cards: [bad], registry: [{ name: bad, url: bad }] };
        r.security = r.security.map((i) => (i.key === "mail" ? { ...i, facts: { domain: bad, spf: "missing", dmarc: "missing" } } : i));
      });
      expect(h).not.toContain("<script>alert");
      expect(h).not.toContain(`slug: a"b`);
      expect(h).toContain("&lt;script&gt;");
    }
  });

  it("열리지 않은 페이지, 다 된 페이지, 남의 플랫폼 페이지도 말이 맞다", async () => {
    const closed = await render("ko", (r) => {
      set(r, "opens", "no", { reason: "timeout" });
      for (const k of ["noindex", "canonical", "text", "meta", "jsonld"]) set(r, k, "na", {});
    });
    expect(closed).toContain("페이지가 열리지 않아서");
    expect(closed).toContain("개 확인 못 함");
    expect(closed).toContain("확인 못 함");
    const clean = await render("ko", (r) => {
      set(r, "text", "ok", { chars: 900 });
      set(r, "jsonld", "ok", { type: "SoftwareApplication", missing: [] });
      r.security = r.security.map((i) => ({ ...i, state: "ok", facts: i.key === "hsts" ? { days: 365 } : i.key === "mail" ? { domain: "duresem.example", spf: "ok", dmarc: "ok" } : i.facts }) as (typeof r.security)[number]);
      r.scrape = r.scrape?.map((i) => ({ ...i, state: "ok", facts: i.key === "paths" ? { found: [] } : i.key === "sourcemap" ? { maps: [], inline: 0, scripts: 2, unread: 0 } : i.facts }) as NonNullable<typeof r.scrape>[number]);
    });
    expect(clean).toContain("고칠 것을 <em>찾지 못했어요</em>");
    expect(clean).not.toContain("#fixes");
    expect(clean).toContain("안전하다는 뜻은 아니에요");
    const platform = await render("en", (r) => {
      r.url = "https://github.com/someone/thing";
      r.platform = true;
      for (const k of ["canonical", "meta", "jsonld", "sitemap"]) set(r, k, "na", { platform: true });
      r.security = r.security.map((i) => ({ key: i.key, state: "na", facts: { platform: true } }) as (typeof r.security)[number]);
      r.contact = null;
    });
    expect(platform).toContain("Not checked");
    expect(platform).toContain("github.com/someone/thing");
    expect(platform).toContain("another company");
    expect(platform).toContain(encodeURIComponent("site:github.com/someone/thing"));
  });
});

describe("무료 점검의 보안 6가지 화면", () => {
  it("예시 결과: 고칠 것의 수와 순서, 네 칸 요약이 맞다", async () => {
    const ex = html.get("/ko/makers/check?example=1")!;
    expect(ex).toContain('고칠 것을 <em class="none">4개</em> 찾았어요');
    expect(ex).toContain("페이지에서 1개, 보안에서 2개, 수집 로봇에서 1개예요.");
    expect(ex).toContain("5개 중 <b>2개</b> 통과, 참고 2개");
    expect(ex).toContain('id="scrape"');
    expect(ex).toContain("8개 중 <b>6개</b> 통과, 참고 1개");
    // 샘플 리포트의 참고 여섯 가지: 목록의 링크마다 갈 곳이 있다
    for (const p of ["/ko/audit/sample", "/audit/sample"]) {
      const s = html.get(p)!, to = [...s.matchAll(/class="nt-jump" href="#(note-\w+)"/g)].map((m) => m[1]);
      expect(to, p).toEqual(["note-jsonld", "note-contact", "note-sourcemap", "note-seobots", "note-copy", "note-gather"]);
      expect([...s.matchAll(/<details class="nt" id="(note-\w+)"/g)].map((m) => m[1]), p).toEqual(to);
    }
    expect(ex).toContain("6개 중 <b>4개</b> 통과");
    expect([...ex.matchAll(/id="fix-(\w+)"/g)].map((m) => m[1]).filter((x) => !x!.startsWith("ask"))).toEqual(["text", "hsts", "mail", "paths"]);
    // AI 답 부분은 아직 열지 않았다(할 일 55 ③)
    expect(ex).toContain("무료 점검에서는 AI에게 묻지 않아요");
  });
  it("항목마다 한국어와 영어 설명이 있고, 안 된 것은 AI에게 줄 문장까지 있다", async () => {
    const { judgeSecurity } = await import("../src/db/security-check");
    const { securityItems } = await import("../src/views/v2/free-say");
    const page = (h: Record<string, string>, status = 200) => ({ status, url: "https://a.example.com/", headers: new Headers(h), head: "", challenge: false });
    const mail = (spf: string, dmarc: string) => ({ key: "mail", state: spf === "ok" && dmarc === "ok" ? "ok" : "no", facts: { domain: "example.com", spf, dmarc } }) as Parameters<typeof judgeSecurity>[0]["mail"];
    const cases = [
      judgeSecurity({ page: page({}), http: { status: 200 }, mail: mail("missing", "missing"), platform: false }),
      judgeSecurity({ page: page({ "strict-transport-security": "max-age=0", "content-security-policy": "script-src 'self' 'unsafe-inline'" }), http: { timeout: true }, mail: mail("many", "watch"), platform: false }),
      judgeSecurity({ page: page({ "strict-transport-security": "max-age=86400", "content-security-policy": "script-src *; frame-ancestors 'none'" }), http: { status: 500 }, mail: mail("open", "many"), platform: false }),
      judgeSecurity({ page: page({ "content-security-policy": "upgrade-insecure-requests" }), http: { closed: true }, mail: mail("ok", "watch"), platform: false }),
      judgeSecurity({ page: page({}, 526), http: "own", mail: { key: "mail", state: "na", facts: { unread: true } }, platform: false }),
      judgeSecurity({ page: null, http: { closed: true }, mail: { key: "mail", state: "na", facts: { hosted: true } }, platform: false }),
      judgeSecurity({ page: null, http: "own", mail: mail("ok", "ok"), platform: true }),
    ];
    for (const security of cases)
      for (const lang of ["ko", "en"] as const)
        for (const i of securityItems(lang, { ...exampleResult(lang), security })) {
          const all = [i.name, i.saw, i.fix?.todo, i.fix?.why, i.fix?.ask].filter(Boolean).join(" ");
          expect(i.saw.length, `${lang} ${i.key}`).toBeGreaterThan(10);
          expect(!!i.fix, `${lang} ${i.key}`).toBe(i.state === "no");
          expect(all).not.toMatch(/undefined|null|NaN|  /);
          if (lang === "en") expect(all).not.toMatch(/[가-힣]/);
        }
  });
});

describe("예전 페이지", () => {
  it("켜면 새 상단·하단을 쓰고, 큰 제목은 여전히 하나다", async () => {
    for (const p of OLD) for (const path of [p, `/ko${p}`]) {
      const res = await on.fetchApp(path);
      expect(res.status, path).toBe(200);
      const h = await res.text();
      expect(h, path).toContain('<div class="v2c"><header class="top">');
      expect(h, path).not.toContain('class="logo"');
      // 복사 버튼은 예전 스크립트만 맡는다(v2.js는 <body data-copied>가 있을 때만)
      expect(h, path).toContain("<body>");
      expect(h, path).not.toContain("site-foot");
      expect(h.match(/<h1[ >]/g)?.length, path).toBe(1);
    }
  });

  it("꺼 두면 새 주소는 없고, 예전 화면이 그대로 나온다", async () => {
    for (const p of [...NEW, "/research/rss.xml"]) expect((await off.fetchApp(p)).status, p).toBe(404);
    for (const p of ["/", "/pricing", "/makers/check", "/tools", "/research/claude-tool-directory"]) {
      const h = await (await off.fetchApp(p)).text();
      expect(h, p).toContain('class="logo"');
      expect(h, p).not.toContain("v2");
    }
    expect(await (await off.fetchApp("/sitemap.xml")).text()).not.toContain(`${BASE}/audit`);
    expect(await (await off.fetchApp("/llms.txt")).text()).not.toContain(`${BASE}/about`);
    expect(await (await off.fetchApp("/research/claude-tool-directory/data.json")).json()).toEqual(research);
  });
});
