// 새 디자인 2단계(NEW_DESIGN "2"): 도구 목록·연결·올리기·약관 같은 나머지 페이지가 모두 새 모양이고, 글과 기능이 빠지지 않았는지
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prices } from "../src/lib/plans";
import { t } from "../src/i18n";
import { BRAND_MARK, ICON_LINKS, SHARE } from "../src/views/brand";
import { POLICY_DOCS, type PolicySlug } from "../src/views/policy";
import { type SubmitView, submitPage } from "../src/views/submit";
import { BASE, startApp } from "./helpers";
import { checkLinks, checkNoKorean, checkScripts, checkShape, ko, visible } from "./page-checks";

/** 본문까지 새로 만든 페이지 */
const NEW = ["/tools", "/tools?q=phone%20alert", "/tools?q=zzqqxxnothing", "/tools?kind=script&verified=1", "/tools/neverdownpc", "/tools/repo-map", "/collections", "/connect", "/submit", "/submit?url=https%3A%2F%2Fexample.com%2Fapp", "/makers", "/makers/launch", "/ranking", "/free-forever", "/refund", "/privacy", "/terms", "/takedown", "/docs/api", "/login"];
/** 글은 그대로이고 모양만 바꾼 페이지 */
const SKIN = ["/one-row", "/report?tool=repo-map", "/claim/repo-map"];

let full: Awaited<ReturnType<typeof startApp>>;
const html = new Map<string, string>();
const skin = new Map<string, string>();

beforeAll(async () => {
  full = await startApp({ NEW_DESIGN: "2" });
  for (const [list, map] of [[NEW, html], [SKIN, skin]] as const) {
    for (const path of list) for (const p of [path, ko(path)]) {
      const res = await full.fetchApp(p);
      expect(res.status, p).toBe(200);
      map.set(p, await res.text());
    }
  }
}, 60_000);
afterAll(() => full.dispose());

describe("줄바꿈", () => {
  it("줄을 바꾼 자리의 앞뒤 낱말이 글로 읽을 때 붙지 않는다", () => {
    for (const [p, h] of html) expect(h.slice(h.indexOf("<main"), h.indexOf("</main>")).match(/\S<br>/g), p).toBeNull();
  });
});

describe("워드마크 ™(12/16 브랜드 방향)", () => {
  it("머리글과 바닥글의 MakerIndex 끝에 붙여 쓴 ™가 있다", () => {
    for (const [p, h] of html) expect(h.match(/Maker<span>Index<sup class="tm">™<\/sup><\/span>/g)?.length, p).toBe(2);
  });

  it("두 곳 모두 글자 왼쪽에 확정 심볼이 있고, 아이콘과 공유 그림 주소가 있다", () => {
    for (const [p, h] of html) {
      expect(h.split(`${BRAND_MARK}Maker<span>Index`).length - 1, p).toBe(2);
      expect(h.split(ICON_LINKS).length - 1, p).toBe(1);
      expect(h, p).toMatch(/<meta property="og:image" content="https?:\/\/[^"]+\/(og|share\/[a-z]+-(ko|en))\.png\?v=/);
    }
  });
});

describe("AI가 내 서비스를 학습했을까요(12/16 대표 결정)", () => {
  it("두 언어로 열리고, 바닥글과 무료 점검 결과에서 이어진다", async () => {
    for (const p of ["/makers/learned", "/makers/learned?y=2025&m=3", "/makers/learned?y=2099&m=1"]) for (const path of [p, ko(p)]) expect((await full.fetchApp(path)).status, path).toBe(200);
    expect(html.get("/tools")).toContain('href="/makers/learned"');
    expect(html.get(ko("/tools"))).toContain('href="/ko/makers/learned"');
    for (const path of ["/makers/check?example=1", ko("/makers/check?example=1")]) expect(await (await full.fetchApp(path)).text(), path).toContain("/makers/learned");
    expect(await (await full.fetchApp("/sitemap.xml")).text()).toContain("/ko/makers/learned");
  });
});

describe("공유 그림과 상표 문장(12/16 대표 확인)", () => {
  it("일곱 페이지는 언어에 맞는 자기 그림을, 나머지는 로고 그림을 쓴다", async () => {
    const script = readFileSync("scripts/share-images.mjs", "utf8").replace(/<br>/g, " ").replace(/<\/?em>/g, "");
    for (const [path, s] of Object.entries(SHARE)) for (const lang of ["ko", "en"] as const) {
      const h = await (await full.fetchApp(lang === "ko" ? ko(path) : path)).text();
      expect(h, path).toContain(`/share/${s.file}-${lang}.png?v=`);
      expect(h, path).toContain(`<meta property="og:image:alt" content="MakerIndex: ${s[lang]}">`);
      expect(script, "그림에 적힌 글과 설명이 같다").toContain(s[lang]);
      const png = readFileSync(`public/share/${s.file}-${lang}.png`);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)], s.file).toEqual([1200, 630]);
    }
    expect(html.get("/tools/repo-map")).toContain("/og.png?v=");
  });

  it("바닥글 맨 아래에 한 번씩, 그 페이지의 언어로 있다", () => {
    for (const [p, h] of [...html, ...skin]) expect(h.split(`<span class="trademark-note">${t(p.startsWith("/ko") ? "ko" : "en").footer.marks}</span>`).length - 1, p).toBe(1);
  });
});

describe("새로 만든 페이지", () => {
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
    await checkLinks(new Map([...html, ...skin]), full.fetchApp, ["/docs/api"]);
  }, 60_000);

  it("언어 짝 주소와 대표 주소가 맞다", () => {
    for (const p of ["/tools", "/connect", "/makers", "/refund", "/docs/api"]) {
      expect(html.get(p), p).toContain(`<link rel="canonical" href="${BASE}${p}">`);
      expect(html.get(p), p).toContain(`<link rel="alternate" hreflang="ko" href="${BASE}/ko${p}">`);
      expect(html.get(ko(p)), p).toContain(`<link rel="canonical" href="${BASE}/ko${p}">`);
      expect(html.get(p), p).not.toContain('content="noindex"');
    }
    for (const p of ["/login", "/tools?q=phone%20alert"]) expect(html.get(p), p).toContain('content="noindex"');
  });
});

describe("글이 빠지지 않았다", () => {
  const plain = (h: string) => visible(h).replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

  it("약관·개인정보·환불·순위·무료·게시 중단: 규칙의 모든 문장이 그대로 있다", () => {
    for (const lang of ["en", "ko"] as const) {
      for (const slug of ["ranking", "free-forever", "refund", "privacy", "terms", "takedown"] as PolicySlug[]) {
        const path = lang === "ko" ? `/ko/${slug}` : `/${slug}`;
        const h = html.get(path)!, text = plain(h);
        expect(text.match(/마지막 수정: |Last updated: /g)?.length, `${path} 날짜`).toBe(1);
        for (const [title, blocks, id] of POLICY_DOCS[lang][slug].sections) {
          expect(text, `${path} ${title}`).toContain(title);
          if (id) expect(h, path).toContain(`id="${id}"`);
          for (const b of blocks) for (const s of typeof b === "string" ? [b] : b.table.flat()) expect(text, path).toContain(s);
        }
      }
    }
  });

  it("API 문서(영어)는 예전 문서의 코드와 제목을 모두 담고, 실제 도구 이름을 예로 쓰지 않는다", async () => {
    const off = await startApp({ NEW_DESIGN: undefined });
    const before = await (await off.fetchApp("/docs/api")).text();
    await off.dispose();
    const body = (h: string) => plain(h.slice(h.indexOf("<main"), h.indexOf("</main>"))).replace(/\s+/g, " ");
    const now = body(html.get("/docs/api")!);
    for (const m of before.matchAll(/<(?:h2|h3|li|pre class="codeblock")>([\s\S]*?)<\/(?:h2|h3|li|pre)>/g)) expect(now).toContain(plain(m[1]!).replace(/\s+/g, " ").trim());
    expect(now.toLowerCase()).not.toContain("neverdownpc");
  });

  it("도구 페이지: 설명·확인 사실·신고·넘겨받기·AI용 형식이 있다", () => {
    const h = html.get("/ko/tools/repo-map")!;
    for (const s of ['href="/ko/claim/repo-map"', "kind=takedown", "/api/v1/tools/repo-map", 'id="h-before"', "application/ld+json"]) expect(h).toContain(s);
    expect(html.get("/ko/tools?q=zzqqxxnothing")).toContain("없어요");
  });

  it("요금을 적은 곳은 한 곳의 값과 같다", () => {
    expect(html.get("/ko/makers")).toContain(prices("ko").basic);
    expect(html.get("/makers")).toContain(prices("en").basic);
  });
});

describe("로그인", () => {
  const go = (path: string) => full.fetchApp(path, { redirect: "manual" });

  it("로그인이 필요한 화면은 무엇을 읽는지 먼저 보여 주는 화면을 거친다", async () => {
    expect((await go("/ko/dashboard")).headers.get("location")).toBe("/ko/login?next=%2Fko%2Fdashboard");
    expect((await go("/dashboard/tools/repo-map/stats")).headers.get("location")).toBe("/login?next=%2Fdashboard%2Ftools%2Frepo-map%2Fstats");
    expect(html.get("/ko/login")).toContain('href="/auth/github?next=%2Fko%2Fdashboard"');
  });

  it("돌아올 주소로 남의 사이트를 넣으면 대시보드로 바꾼다", async () => {
    for (const bad of ["https://evil.example", "//evil.example", '/x"><script>']) {
      const h = await (await go(`/login?next=${encodeURIComponent(bad)}`)).text();
      expect(h).toContain('href="/auth/github?next=%2Fdashboard"');
      expect(h).not.toContain("evil.example");
    }
  });

  it("1단계에서는 예전처럼 바로 GitHub로 보낸다", async () => {
    const one = await startApp({ NEW_DESIGN: "1" });
    expect((await one.fetchApp("/ko/dashboard", { redirect: "manual" })).headers.get("location")).toBe("/auth/github?next=%2Fko%2Fdashboard");
    expect((await one.fetchApp("/ko/login", { redirect: "manual" })).headers.get("location")).toBe("/auth/github?next=%2Fko%2Fdashboard");
    await one.dispose();
  });
});

describe("모양만 바꾼 페이지", () => {
  const ok = (p: string, h: string) => {
    checkShape(p, h);
    checkScripts(p, h, /src="\/static\/(?:v2|app)\.js/);
    expect(h, p).toContain('<header class="top">');
    expect(h, p).not.toContain("site-foot");
    expect(h, p).not.toContain('class="logo"');
  };

  it("표 한 줄·신고·넘겨받기·없는 주소", async () => {
    for (const [p, h] of skin) ok(p, h);
    const res = await full.fetchApp("/ko/no-such-page");
    expect(res.status).toBe(404);
    ok("/ko/no-such-page", await res.text());
  });

  it("도구 올리기의 멈춤·초안·완료 화면", async () => {
    await full.fetchApp("/tools");
    const owner = { id: "o1", github_login: "maker", display_name: "maker", provider: "github" } as unknown as Parameters<typeof submitPage>[0]["owner"];
    const views: SubmitView[] = [
      { kind: "stop", repo: "https://github.com/a/b", code: "archived" },
      { kind: "done", slug: "repo-map", state: "published" },
      { kind: "done", slug: "repo-map", state: "held_for_review" },
    ];
    for (const lang of ["ko", "en"] as const) for (const view of views) ok(`${lang} ${view.kind}`, String(await submitPage({ lang, baseUrl: BASE, owner, view })));
  });
});

describe("하지 않는 것·정보를 다루는 방법(할 일 64·67, 12/16 공개)", () => {
  it("결제 전 안내에 하지 않는 것이 있고, 정보를 다루는 방법 페이지가 두 언어로 열리며 바닥글·사이트맵에서 이어진다", async () => {
    for (const p of ["/audit", "/pricing"]) {
      expect(await (await full.fetchApp(ko(p))).text(), p).toContain("이런 일은 하지 않아요");
      expect(await (await full.fetchApp(p)).text(), p).toContain("What we don't do");
    }
    for (const path of ["/security", ko("/security")]) {
      const r = await full.fetchApp(path), t = await r.text();
      expect(r.status, path).toBe(200);
      expect(t, path).not.toMatch(/SOC ?2|ISO ?27001/); // 없는 인증은 적지 않는다
    }
    expect(html.get("/tools")).toContain('href="/security"');
    expect(html.get(ko("/tools"))).toContain('href="/ko/security"');
    expect(await (await full.fetchApp("/sitemap.xml")).text()).toContain("/ko/security");
  });
});

describe("샘플 리포트의 질문별 근거(할 일 66)", () => {
  it("근거 칸과 답마다 함께 나온 비교 서비스가 두 언어로 나오고, 내 서비스 횟수가 1번 질문의 결과(10번 중 7번)와 같다", async () => {
    const k = await (await full.fetchApp(ko("/audit/sample"))).text(), e = await (await full.fetchApp("/audit/sample")).text();
    expect(k).toContain("질문마다 근거를 한눈에 봐요");
    expect(k).toContain("함께 나온 비교 서비스");
    expect(e).toContain("See the evidence for each question at a glance");
    expect(e).toContain("Also named");
    expect(k).toMatch(/<li class="me"><span>두레셈 <small>내 서비스<\/small><\/span><b>7번<\/b>/);
    expect(k).toContain("ChatGPT 5번 중 4번");
    expect(k).toContain("Claude 5번 중 3번");
  });
});
