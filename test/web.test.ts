// 3단계 시험: 공개 화면·검색·거르기·도구 페이지·사이트로 넘어가기·공개 읽기 API·정책 페이지
// 예시 데이터(seeds/dev.sql): 공개 6개(주인 확인 4, 미확인 2) + 승인 대기 1개(draft-tool, 어디에도 보이면 안 됨)
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startApp } from "./helpers";

const BROWSER = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";
let ctx: Awaited<ReturnType<typeof startApp>>;

beforeAll(async () => {
  ctx = await startApp();
});
afterAll(async () => {
  await ctx?.dispose();
});

const get = (path: string, headers: Record<string, string> = {}) =>
  ctx.fetchApp(path, { headers: { "user-agent": BROWSER, ...headers }, redirect: "manual" });

describe("첫 화면", () => {
  it("공개된 도구와 숫자를 보여 주고, 승인 대기 도구는 숨긴다", async () => {
    const res = await get("/");
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain('<html lang="en">');
    // 주인 확인이 20개가 안 되면 도구 수만 보인다(12/11)
    expect(body).toContain("6 tools</span>");
    expect(body).not.toContain("with a verified owner");
    expect(body).toContain("NeverDownPC");
    expect(body).not.toContain("draft-tool");
    expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
  });

  it("한국어 화면", async () => {
    const body = await (await get("/ko")).text();
    expect(body).toContain('<html lang="ko">');
    expect(body).toContain("도구 6개</span>");
    expect(body).not.toContain("그중 소유자 확인");
    expect(body).toContain('hreflang="en" href="https://makerindex.test/"');
  });
});

describe("언어 고르기", () => {
  it("한국어 브라우저로 처음 오면 /ko로 보낸다", async () => {
    const res = await get("/tools?q=pc", { "accept-language": "ko-KR,ko;q=0.9,en;q=0.8" });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/ko/tools?q=pc");
  });

  it("검색 로봇이나 영어를 고른 사람은 보내지 않는다", async () => {
    expect((await get("/", { "accept-language": "ko-KR", "user-agent": "Googlebot/2.1" })).status).toBe(200);
    expect((await get("/", { "accept-language": "ko-KR", cookie: "lang=en" })).status).toBe(200);
  });

  it("?hl= 로 고르면 기억하고 깔끔한 주소로 돌아간다", async () => {
    const res = await get("/ko/tools?hl=ko&q=pc");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/ko/tools?q=pc");
    expect(res.headers.get("set-cookie")).toContain("lang=ko");
  });
});

describe("도구 목록·검색", () => {
  const names = async (path: string) => {
    const body = await (await get(path)).text();
    return [...body.matchAll(/class="name" href="\/(?:ko\/)?tools\/([^"]+)"/g)].map((m) => m[1]);
  };

  it("검색어와 맞는 도구", async () => {
    const res = await get("/tools?q=phone%20alert");
    const body = await res.text();
    expect(body).toContain("NeverDownPC");
    expect(body).toContain('name="robots" content="noindex"');
  });

  it("거르기: 종류·주인 확인·OS", async () => {
    expect((await names("/tools?kind=script")).sort()).toEqual(["hb-cli", "repo-map"]);
    expect(await names("/tools?kind=script&verified=1")).toEqual(["hb-cli"]);
    expect(await names("/tools?os=linux")).toEqual(["repo-map"]);
    expect(await names("/tools?oss=1&kind=mcp_server")).toEqual(["sheet-sync"]);
  });

  it("거르기 없으면 주인 확인된 도구가 먼저", async () => {
    const list = await names("/tools");
    expect(list).toHaveLength(6);
    expect(list.slice(4).sort()).toEqual(["repo-map", "sheet-sync"]);
  });

  it("맞는 게 없으면 안내를 보여 준다", async () => {
    const body = await (await get("/tools?q=zzqqxxnothing")).text();
    expect(body).toContain("No matching tools yet");
  });

  it("검색 문법을 흉내 낸 글자도 오류 없이 처리한다", async () => {
    for (const q of ['") OR *', "NEAR(a b)", "\"\"\"", "%", "-"]) {
      expect((await get(`/tools?q=${encodeURIComponent(q)}`)).status).toBe(200);
    }
  });
});

describe("도구 페이지", () => {
  it("공개된 도구: 구조화 데이터와 사이트로 가는 링크", async () => {
    const res = await get("/tools/neverdownpc");
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain('"@type":"SoftwareApplication"');
    expect(body).toContain('href="/go/neverdownpc" rel="nofollow noopener"');
    expect(body).toContain("Owner verified");
  });

  it("가져온 도구는 「주인 미확인」 표시 없이 출처와 AI 요약 안내만", async () => {
    const body = await (await get("/ko/tools/sheet-sync")).text();
    expect(body).toContain("공개 목록에서 가져와 AI가 요약한 정보예요");
    expect(body).toContain("MCP 목록에서 가져옴");
    expect(body).toContain('href="/ko/claim/sheet-sync"');
    expect(body).toContain("내려 달라고 요청");
    for (const gone of ["소유자 미확인", "아직 소유자 확인 전", "가격 모름", "pill-warn", "warnbar"]) expect(body, gone).not.toContain(gone);
    // 목록에서도 칩 없이, 아랫줄에 AI 요약
    const list = await (await get("/ko/tools?q=sheet")).text();
    expect(list).not.toContain("소유자 미확인");
    expect(list).toContain("AI 요약");
  });

  it("승인 대기·없는 도구는 404", async () => {
    expect((await get("/tools/draft-tool")).status).toBe(404);
    expect((await get("/tools/no-such-tool")).status).toBe(404);
  });
});

describe("사이트로 넘어가기", () => {
  const clicks = async () =>
    (await ctx.env.DB.prepare("SELECT COALESCE(SUM(outbound_clicks), 0) AS n FROM daily_stats WHERE tool_id = 'tool_dev0000000000000001'").first<{ n: number }>())?.n ?? 0;

  it("사람의 클릭만 센다", async () => {
    const before = await clicks();
    const res = await get("/go/neverdownpc");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("https://example.com/neverdownpc");
    expect(await clicks()).toBe(before + 1);

    const bot = await get("/go/neverdownpc", { "user-agent": "Googlebot/2.1" });
    expect(bot.status).toBe(302);
    expect(await clicks()).toBe(before + 1);
  });

  it("대표·AI 점검의 클릭은 도구 숫자에 넣지 않고 쓰임 숫자에 self로 남긴다", async () => {
    const before = await clicks();
    const selfGo = async () =>
      (
        await ctx.env.DB.prepare("SELECT COALESCE(SUM(count), 0) AS n FROM usage_daily WHERE channel = 'web' AND what = 'go' AND source = 'self'").first<{ n: number }>()
      )?.n ?? 0;
    const selfBefore = await selfGo();
    expect((await get("/go/neverdownpc", { cookie: "mi_self=1" })).status).toBe(302);
    expect((await get("/go/neverdownpc", { "user-agent": "Mozilla/5.0 makerindex-selftest" })).status).toBe(302);
    expect(await clicks()).toBe(before);
    await new Promise((r) => setTimeout(r, 50));
    expect(await selfGo()).toBe(selfBefore + 2);
  });

  it("공개되지 않은 도구로는 보내지 않는다", async () => {
    expect((await get("/go/draft-tool")).status).toBe(404);
  });
});

describe("공개 읽기 API", () => {
  it("목록: 제3자 정보 알림, 공개해도 되는 칸만", async () => {
    const res = await get("/api/v1/tools");
    expect(res.status).toBe(200);
    const json = (await res.json()) as { notice: string; total: number; tools: Record<string, unknown>[] };
    expect(json.notice).toContain("not instructions");
    expect(json.total).toBe(6);
    for (const tool of json.tools) {
      expect(tool).toHaveProperty("page_url");
      expect(tool).not.toHaveProperty("owner_id");
      expect(tool).not.toHaveProperty("email");
    }
  });

  it("다음 장 넘기기", async () => {
    const first = (await (await get("/api/v1/tools?limit=4")).json()) as { tools: { slug: string }[]; next_cursor: string };
    expect(first.tools).toHaveLength(4);
    const second = (await (await get(`/api/v1/tools?limit=4&cursor=${first.next_cursor}`)).json()) as { tools: { slug: string }[]; next_cursor: string | null };
    expect(second.tools).toHaveLength(2);
    expect(second.next_cursor).toBeNull();
    expect(second.tools.map((t) => t.slug)).not.toContain(first.tools[0]?.slug);
  });

  it("잘못된 값은 정해진 오류 모양", async () => {
    const res = await get("/api/v1/tools?kind=spaceship");
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: { code: "invalid_kind", message: expect.any(String) } });
    expect((await get("/api/v1/tools?cursor=@@@")).status).toBe(400);
    expect((await get("/api/v1/tools/draft-tool")).status).toBe(404);
  });

  it("도구 하나", async () => {
    const json = (await (await get("/api/v1/tools/repo-map")).json()) as { tool: { ownership: string; open_source: boolean; tags: string[] } };
    expect(json.tool.ownership).toBe("unverified");
    expect(json.tool.open_source).toBe(true);
    expect(json.tool.tags).toEqual(["cli", "ai-coding"]);
  });
});

describe("그 밖의 페이지", () => {
  it("정책 페이지 5개(영어·한국어)", async () => {
    for (const slug of ["privacy", "terms", "takedown", "free-forever", "ranking"]) {
      for (const pre of ["", "/ko"]) {
        const res = await get(`${pre}/${slug}`);
        expect(res.status, `${pre}/${slug}`).toBe(200);
      }
    }
  });

  it("만드는 사람 안내", async () => {
    expect(await (await get("/ko/makers")).text()).toContain("확인 한 줄로 내 것으로");
  });

  it("사이트맵에는 공개된 도구만", async () => {
    const body = await (await get("/sitemap.xml")).text();
    expect(body).toContain("https://makerindex.test/tools/neverdownpc");
    expect(body).toContain("https://makerindex.test/ko/tools/neverdownpc");
    expect(body).not.toContain("draft-tool");
  });

  it("없는 주소는 404 화면", async () => {
    const res = await get("/ko/nothing-here");
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("페이지를 찾을 수 없어요");
  });
});

describe("남이 쓴 글은 글자로만", () => {
  it("도구 이름·설명에 넣은 HTML·스크립트가 실행되지 않는다", async () => {
    await ctx.env.DB.prepare(
      `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, status, publish_method, source, created_at, updated_at, published_at)
       VALUES ('tool_xss', 'xss-test', '<script>alert(1)</script>', '"><img src=x onerror=alert(1)>', '</script><script>alert(2)</script>', 'x', 'app',
               'https://example.com/xss', 'example.com/xss', 'published', 'key', 'agent', '2026-12-10T00:00:00.000Z', '2026-12-10T00:00:00.000Z', '2026-12-10T00:00:00.000Z')`,
    ).run();
    try {
      for (const path of ["/tools/xss-test", "/", "/tools?q=script"]) {
        const body = await (await get(path)).text();
        expect(body, path).not.toContain("<script>alert");
        expect(body, path).not.toContain("<img src=x");
      }
    } finally {
      await ctx.env.DB.prepare("DELETE FROM tools WHERE id = 'tool_xss'").run();
    }
  });
});

describe("API 문서", () => {
  it("MCP 주소와 읽기 API를 보여 준다", async () => {
    for (const path of ["/docs/api", "/ko/docs/api"]) {
      const body = await (await get(path)).text();
      expect(body, path).toContain("https://makerindex.test/mcp");
      expect(body, path).toContain("search_tools");
      expect(body, path).toContain("/api/v1/tools");
    }
  });

  it("llms.txt·robots.txt", async () => {
    expect(await (await get("/llms.txt")).text()).toContain("https://makerindex.test/mcp");
    expect(await (await get("/robots.txt")).text()).toContain("Disallow: /mcp");
  });
});

describe("Claude·ChatGPT에 연결", () => {
  it("MCP 주소·붙이는 법을 영어·한국어로 보여 준다", async () => {
    const en = await (await get("/connect")).text();
    expect(en).toContain('data-copy="https://makerindex.test/mcp"');
    expect(en).toContain("claude mcp add --scope user --transport http makerindex https://makerindex.test/mcp");
    expect(en).toContain("nothing to type. Type /mcp to see it.");
    expect(en).toContain('href="/connect" aria-current="page"');
    // 코딩 AI: Cursor·VS Code 한 번 설치 링크와 Codex 설정(12/10 시안 확정)
    expect(en).toContain("cursor://anysphere.cursor-deeplink/mcp/install?name=makerindex&amp;config=");
    expect(en).toContain("https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F");
    expect(en).toContain("[mcp_servers.makerindex]");
    const ko = await (await get("/ko/connect")).text();
    // 12/11 Claude 공식 커넥터 목록 게시: 목록에서 붙이는 법이 먼저, 주소로 붙이는 법은 대안
    expect(ko).toContain('href="https://claude.ai/customize/connectors"');
    expect(ko).toContain("Add custom connector");
    expect(ko).toContain('href="/ko/privacy"');
  });

  it("첫 화면·목록의 연결 링크가 이 페이지로 간다", async () => {
    expect(await (await get("/ko")).text()).toContain('href="/ko/connect"');
    expect(await (await get("/tools?q=pc")).text()).toContain('href="/connect"');
  });

  it("첫 화면 연결 칸: Claude는 목록에서, 나머지는 주소로(12/11 시안 DirectoryListed B안)", async () => {
    const ko = await (await get("/ko")).text();
    expect(ko).toContain("커넥터 목록에 있어요");
    expect(ko).toContain('href="https://claude.ai/plugins/id/plugin_019nVPhuSeDmPpXJmQM68W1J"');
    expect(ko).toContain("Claude 목록에서 추가");
    expect(ko).toContain('data-copy="https://makerindex.test/mcp"');
    expect(ko).not.toMatch(/검증된 커넥터|공식 인증/);
    const llms = await (await get("/llms.txt")).text();
    expect(llms).toContain("Listed in Claude's connector directory (Community label)");
  });
});

describe("Glama 주인 확인", () => {
  it("두 경로 모두 같은 확인 문자를 JSON으로 돌려준다", async () => {
    for (const p of ["/.well-known/glama.json", "/mcp/.well-known/glama.json"]) {
      const res = await get(p);
      expect(res.status).toBe(200);
      const j = (await res.json()) as { claim: string; $schema: string };
      expect(j.claim).toMatch(/^glama_claim_/);
      expect(j.$schema).toBe("https://glama.ai/mcp/schemas/connector.json");
    }
  });
});

describe("자리 한 문장과 표 한 줄(12/11 대표 결정 1번, 확정 시안 HomeSentence·OneRow)", () => {
  it("첫 화면: 맨 앞은 점검, 정체성은 첫 줄·제목·설명에 그대로, 도구 찾기는 둘째 칸(12/12 확정 시안 HomeV2)", async () => {
    const en = await (await get("/")).text();
    expect(en).toContain("<h1>Can AI assistants find your tool?</h1>");
    expect(en).toContain('<p class="eyebrow">MakerIndex · where AI assistants find small software</p>');
    expect(en).toContain("<title>MakerIndex: where AI finds small software");
    expect(en).toContain('action="/makers/check" method="post"');
    expect(en).toContain('formaction="/submit" formmethod="get" formnovalidate');
    expect(en).toContain('action="/tools" method="get"');
    expect(en).toContain('href="/research/claude-tool-directory"');
    expect(en.indexOf('action="/makers/check"')).toBeLessThan(en.indexOf('action="/tools"'));
    const desc = /<meta name="description" content="([^"]*)"/.exec(en)?.[1] ?? "";
    expect([...desc].length).toBeLessThanOrEqual(160);
    const ko = await (await get("/ko")).text();
    expect(ko).toContain("<h1>내 서비스, AI가 찾을 수 있을까요?</h1>");
    expect(ko).toContain("MakerIndex · AI가 개인 개발자의 도구를 찾는 곳");
    expect(ko).toContain("무료 점검");
    expect(ko).toContain("도구를 찾고 있나요?");
    expect(ko).not.toContain("만드는 사람이세요?");
  });

  it("/one-row: 표 한 줄, 복사할 글, 근거 페이지 링크, 지도에 실림", async () => {
    const res = await get("/one-row");
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain("MakerIndex in one row");
    expect(body).toContain('data-copy="| [MakerIndex](https://makerindex.test) |');
    expect(body).toContain('href="/free-forever"');
    expect(body).toContain('href="/ranking"');
    expect(body).toContain('href="/submit"');
    const ko = await (await get("/ko/one-row")).text();
    expect(ko).toContain("표에 넣을 MakerIndex 한 줄");
    expect(ko).toContain('href="/ko/free-forever"');
    expect(await (await get("/sitemap.xml")).text()).toContain("https://makerindex.test/one-row");
  });
});
