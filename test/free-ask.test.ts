// 무료 점검의 AI 답(할 일 55 ⑤): 세 회사 호출 모양, 이름 찾기, 질문 확인, 30일에 한 번, 한 달 상한, 답 모으기와 마무리, 화면
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { FREE_CHECK, MODELS } from "../src/lib/plans";
import { ASK_AIS, AskError, PRICE, askAi, tidy, worstUsd } from "../src/lib/ask-ai";
import { mentions } from "../src/lib/mention";
import {
  HOLD_MICRO, MONTH_MICRO, type Sealed, aboutQuestion, askNext, askReady, askStop, draftQuestions, guessName, isPerson, loadAsk, otherNames, ownAddress, questionProblem, seal, siteKey, startAsk, unseal,
} from "../src/db/free-ask";
import type { FindCheckResult } from "../src/db/find-check";
import { cleanupAsks } from "../src/db/keep";
import { ipBucket, senderKeyFor } from "../src/db/reports";
import type { Env } from "../src/env";
import app from "../src/index";
import { askView } from "../src/routes/free-ask";
import { foldAt } from "../src/views/v2/ask-parts";
import { exampleResult } from "../src/views/v2/checked";
import { startApp } from "./helpers";

const LOCAL = "http://localhost:8799";
const file = async (path: string) => String((await import("node:fs")).readFileSync(path, "utf8"));

let ctx: Awaited<ReturnType<typeof startApp>>;
const U = Date.now().toString(36);
const KEYS = { OPENAI_API_KEY: "k-openai", ANTHROPIC_API_KEY: "k-claude", GEMINI_API_KEY: "k-gemini" };
const TURN = { TURNSTILE_SITE_KEY: "site-key", TURNSTILE_SECRET_KEY: "secret-key" };
const wipe = async () => {
  await ctx.env.DB.prepare("DELETE FROM free_answers WHERE ask_id IN (SELECT id FROM free_asks WHERE url LIKE ?)").bind(`https://ask${U}%`).run();
  await ctx.env.DB.prepare("DELETE FROM free_asks WHERE url LIKE ?").bind(`https://ask${U}%`).run();
  await ctx.env.DB.prepare("DELETE FROM free_spend").run();
};
beforeAll(async () => {
  ctx = await startApp();
});
afterAll(async () => {
  await wipe();
  await ctx?.dispose();
});

const result = (host: string): FindCheckResult => ({ ...exampleResult("ko"), url: `https://${host}/` });
const sealedFor = (n: string): Sealed => ({ result: result(`ask${U}${n}.example.com`), site: `ask${U}${n}.example.com`, at: Date.now() });
const QS = ["회비 관리 앱 추천해 줘", "회비 낸 사람을 쉽게 보는 방법 있어?", "안 낸 사람에게 알림 보내는 서비스 있어?"];
const body = (init?: RequestInit) => JSON.parse(String(init?.body));
const reply = (v: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(v), { status }));

describe("세 회사 호출", () => {
  it("요금표와 화면의 모델이 같고 값은 조사 프로그램과 같다", async () => {
    expect(ASK_AIS).toEqual(Object.keys(PRICE));
    for (const id of ASK_AIS) expect(MODELS.some((m) => m.id === id)).toBe(true);
    // 공개 코드 저장소에는 조사 프로그램이 없다
    const src = await file("scripts/measure/audit/providers.mjs").catch(() => "");
    if (src) for (const [id, p] of Object.entries(PRICE)) expect(src).toContain(`"${id}", usd(${p.in}, ${p.out}, ${p.cached}, ${p.search})`);
  });

  it("ChatGPT는 웹을 검색하고 저장하지 않게 보내고, 출처에서 방문 표시를 뗀다", async () => {
    let sent: any, head: any;
    const r = await askAi("gpt-6-luna", "질문", "ko", KEYS, (url, init) => {
      expect(url).toBe("https://api.openai.com/v1/responses");
      sent = body(init);
      head = init?.headers;
      return reply({
        output: [
          { type: "web_search_call" }, { type: "web_search_call" },
          { type: "message", content: [{ type: "output_text", text: "## 추천\n**모두모임** 이 좋아요. ([a.com](https://a.com/x?utm_source=openai))", annotations: [{ type: "url_citation", url: "https://a.com/x?utm_source=openai" }, { type: "url_citation", url: "https://a.com/x" }, { type: "url_citation", url: "javascript:alert(1)" }] }] },
        ],
        usage: { input_tokens: 10_000, output_tokens: 1000, input_tokens_details: { cached_tokens: 2000 } },
      });
    });
    expect(sent).toMatchObject({ model: "gpt-6-luna", store: false, tools: [{ type: "web_search" }], max_tool_calls: 3 });
    expect(head.authorization).toBe("Bearer k-openai");
    expect(r).toMatchObject({ text: "추천\n모두모임 이 좋아요.", sources: ["https://a.com/x"], searched: true });
    expect(r.usd).toBeCloseTo((8000 * 0.1 + 2000 * 0.01 + 1000 * 0.5) / 1e6 + 0.02, 8);
  });

  it("Claude와 Gemini는 검색 없이 묻고, 생각 글은 답에 넣지 않는다", async () => {
    const c = await askAi("claude-haiku-5-5", "q", "en", KEYS, (url, init) => {
      expect(url).toContain("api.anthropic.com");
      expect(body(init).tools).toBeUndefined();
      return reply({ content: [{ type: "thinking", thinking: "음" }, { type: "text", text: "Try Acme." }], usage: { input_tokens: 100, output_tokens: 200 } });
    });
    expect(c).toMatchObject({ text: "Try Acme.", sources: [], searched: false });
    const g = await askAi("gemini-3.5-flash-lite", "q", "en", KEYS, (url, init) => {
      expect(url).not.toContain("k-gemini");
      expect(body(init).tools).toBeUndefined();
      return reply({ candidates: [{ content: { parts: [{ text: "생각", thought: true }, { text: "Try Beta." }] } }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 100, thoughtsTokenCount: 100 } });
    });
    expect(g.text).toBe("Try Beta.");
    expect(g.usd).toBeCloseTo((100 * 0.3 + 200 * 2.5) / 1e6, 10);
  });

  it("거절되면 돈을 세지 않고, 끊기거나 빈 답이면 센다. 오류 글에 키가 없다", async () => {
    const err = async (get: () => Promise<Response>) => askAi("claude-haiku-5-5", "q", "en", KEYS, get).then(() => null, (e: AskError) => e);
    const http = await err(() => reply({ error: { message: "bad key k-claude" } }, 401));
    expect([http?.billed, http?.message]).toEqual([false, "HTTP 401"]);
    expect((await err(() => Promise.reject(new Error("k-claude"))))?.message).not.toContain("k-claude");
    expect((await err(() => Promise.reject(new Error("x"))))?.billed).toBe(true);
    expect((await err(() => reply({ content: [], usage: {} })))?.billed).toBe(true);
    for (const id of ASK_AIS) expect(worstUsd(id)).toBeGreaterThan(0);
  });

  it("어디로 가는지 보이지 않는 줄인 주소는 출처로 보여 주지 않는다", async () => {
    const cite = (url: string) => ({ type: "url_citation", url });
    const r = await askAi("gpt-6-luna", "질문", "ko", KEYS, () => reply({ output: [{ type: "message", content: [{ type: "output_text", text: "답", annotations: [cite("https://t.co/abc"), cite("https://docs.ntfy.sh/?utm_source=openai")] }] }] }));
    expect(r.sources).toEqual(["https://docs.ntfy.sh/"]);
  });
  it("꾸밈 기호를 걷어 낸다", () => {
    expect(tidy("# 제목\n* **굵게** 하나\n* `코드`\n\n\n\n[글](https://x.com) 끝")).toBe("제목\n- 굵게 하나\n- 코드\n\n글 끝");
    expect(tidy("2 * 3 * 4 와 snake_case_name")).toBe("2 * 3 * 4 와 snake_case_name");
    // 2026-12-16에 실제로 받은 답에서 남아 있던 모양
    expect(tidy("하나\n\n---\n\n***\n둘")).toBe("하나\n\n둘");
    expect(tidy("You *can* get *one*, and *강조*는 뺀다. *.js and *.ts")).toBe("You can get one, and 강조는 뺀다. *.js and *.ts");
    expect(tidy("설정:\n```bash\n# 주석\ncurl *.txt **x**\n```\n끝")).toBe("설정:\n\n# 주석\ncurl *.txt **x**\n\n끝");
  });
});

describe("긴 답 접기", () => {
  const long = `${"첫 문단이에요. ".repeat(20)}\n\n${"다음 문단이에요. ".repeat(40)}`;
  it("짧은 답은 그대로 두고 긴 답은 줄이 바뀌는 곳에서 접는다", () => {
    expect(foldAt("ko", "짧은 답이에요.", -1)).toBe(0);
    const at = foldAt("ko", long, -1);
    expect(at).toBeGreaterThan(120);
    expect(long.slice(at)).toMatch(/^\n/);
  });
  it("줄이 바뀌지 않으면 문장 끝에서 접고, 이름이 접힐 곳에 처음 나오면 접지 않는다", () => {
    const flat = "한 문장이에요. ".repeat(60), at = foldAt("ko", flat, -1);
    expect(flat.slice(0, at)).toMatch(/요\.$/);
    expect(foldAt("ko", long, 5)).toBeGreaterThan(0);
    expect(foldAt("ko", long, 500)).toBe(0);
  });
});

describe("이름과 질문", () => {
  it("띄어쓰기가 달라도 찾고, 다른 낱말의 일부는 세지 않는다", () => {
    expect(mentions("모두 모임을 써 보세요", "모두모임") || mentions("모두모임을 써 보세요", "모두모임")).toBe(true);
    expect(mentions("Never Down PC is", "Never-Down PC")).toBe(true);
    expect(mentions("Notional value", "Notion")).toBe(false);
    expect(mentions("Notion은 좋아요", "Notion")).toBe(true);
    expect(mentions("see acme.io today", "Acme App", "www.acme.io")).toBe(true);
    expect(mentions("아무 글", "", "")).toBe(false);
  });
  it("제목에서 서비스 이름을 짐작한다", () => {
    expect(guessName("https://modumoim.com/", "회비 관리는 쉽게 | ModuMoim")).toBe("ModuMoim");
    expect(guessName("https://example.com/", "모두모임 - 회비를 한눈에 관리하는 앱")).toBe("모두모임");
    expect(guessName("https://tiny.app/", "", "")).toBe("tiny");
    expect(guessName("https://github.com/honojs/hono", "GitHub - honojs/hono: Web framework", "GitHub")).toBe("hono");
    expect(guessName("https://play.google.com/store/apps/details?id=x", "모두모임 - Google Play 앱", "Google Play")).toBe("모두모임");
  });
  it("이름이 든 질문과 너무 짧은 질문을 막고 이름을 넣은 질문을 만든다", () => {
    expect(questionProblem("모두모임 어때?", "모두모임", "modumoim.com")).toBe("name");
    expect(questionProblem("modumoim.com 같은 앱", "모두모임", "modumoim.com")).toBe("name");
    expect(questionProblem("앱", "모두모임", "modumoim.com")).toBe("short");
    expect(questionProblem(QS[0]!, "모두모임", "modumoim.com")).toBeNull();
    expect([aboutQuestion("ko", "모두모임"), aboutQuestion("ko", "노션"), aboutQuestion("en", "Acme")]).toEqual(["모두모임은 어떤 서비스야?", "노션은 어떤 서비스야?", "What is Acme?"]);
  });
  it("초안에서 이름이 든 것, 다른 언어, 겹친 것은 빈칸으로 둔다", async () => {
    const ai = (questions: unknown) => ({ run: async () => ({ response: JSON.stringify({ questions }) }) }) as never;
    const o = { lang: "ko" as const, name: "모두모임", url: "https://modumoim.com/", title: "t", desc: "회비 관리", text: "글" };
    expect(await draftQuestions(ai(QS), o)).toEqual(QS);
    expect(await draftQuestions(ai(["모두모임 추천해 줘", "Recommend an app for dues", QS[0], QS[0]]), o)).toEqual([QS[0], "", ""]);
    expect(await draftQuestions(ai("엉뚱한 값"), o)).toEqual(["", "", ""]);
    expect(await draftQuestions(undefined, o)).toEqual(["", "", ""]);
    expect(await draftQuestions({ run: async () => { throw new Error("x"); } } as never, o)).toEqual(["", "", ""]);
  });
  it("다른 서비스 이름은 답에 글자 그대로 있는 것만 남긴다", async () => {
    const ai = { run: async () => ({ response: { names: ["노션", "없는서비스", "모두모임", "노션", "<b>", "a.com"] } }) } as never;
    expect(await otherNames(ai, ["노션과 모두모임, a.com 을 써 보세요"], "모두모임", "modumoim.com")).toEqual(["노션"]);
    expect(await otherNames(undefined, ["x"], "a", "b")).toEqual([]);
  });
});

describe("서명, 사이트 이름, 사람 확인", () => {
  const env = { ...TURN, PUBLIC_BASE_URL: "https://makerindex.dev" } as Env;
  it("우리가 만든 결과만, 2시간 안에만 받는다", async () => {
    const v = sealedFor("seal"), s = await seal(env, v);
    expect(await unseal(env, s)).toEqual(JSON.parse(JSON.stringify(v)));
    expect(await unseal(env, s, v.at + 3 * 3600e3)).toBeNull();
    const [a, b] = s.split(".");
    expect(await unseal(env, `${a!.slice(0, -4)}AAAA.${b}`)).toBeNull();
    expect(await unseal({ ...env, TURNSTILE_SECRET_KEY: "other" }, s)).toBeNull();
    for (const bad of [undefined, "", "x", "x.y", 3]) expect(await unseal(env, bad)).toBeNull();
  });
  it("같은 도메인은 하나로, 호스팅 주소와 GitHub는 따로 센다", async () => {
    const dns = async (name: string) => (name === "example.com" ? [{ name, type: 6, data: "" }] : []);
    expect(await siteKey(dns, "https://www.example.com/a")).toBe("example.com");
    expect(await siteKey(dns, "https://app.example.com/b")).toBe("example.com");
    expect(await siteKey(dns, "https://mine.vercel.app/")).toBe("mine.vercel.app");
    expect(await siteKey(dns, "https://github.com/Me/App/issues")).toBe("github.com/me/app");
    expect(await siteKey(dns, "https://www.npmjs.com/package/@me/app")).toBe("npmjs.com/package/@me/app");
    expect(await siteKey(dns, "https://play.google.com/store/apps/details?id=com.Me.app&hl=ko")).toBe("play.google.com/com.me.app");
    // 앞이나 뒤에 다른 말을 붙여도 같은 사이트다
    for (const u of ["https://apps.apple.com/kr/app/modu/id123", "https://apps.apple.com/us/app/other/id123/more"]) expect(await siteKey(dns, u)).toBe("apps.apple.com/id123");
    expect(await siteKey(dns, "https://a.b.c.d.e.f.example.com/")).toBe("example.com");
    for (const [u, key] of [["https://x1.y2.other.net/", "other.net"], ["https://a.b.shop.co.kr/", "shop.co.kr"]] as const) expect(await siteKey(async () => null, u)).toBe(key);
  });
  it("여럿이 쓰는 곳의 주소만 나온 답은 내 서비스로 세지 않는다", () => {
    const at = ownAddress("https://github.com/Me/Modu");
    expect(at).toBe("github.com/me/modu");
    expect(mentions("github.com에서 찾아 보세요", "모두모임", at)).toBe(false);
    expect(mentions("https://github.com/me/modu 를 보세요", "모두모임", at)).toBe(true);
    expect(ownAddress("https://www.example.com/a")).toBe("www.example.com");
  });
  it("IPv6는 한 집을 한 곳으로 센다", async () => {
    expect(ipBucket("2001:db8:1:2:aaaa::1")).toBe(ipBucket("2001:0db8:0001:0002:ffff:1:2:3"));
    expect(ipBucket("2001:db8::5")).toBe("2001:db8:0:0::/64");
    expect(ipBucket("2001:db8:1:3::1")).not.toBe(ipBucket("2001:db8:1:2::1"));
    expect(ipBucket("203.0.113.7")).toBe("203.0.113.7");
    expect(await senderKeyFor("2001:db8:1:2::1", "2026-12-16")).toBe(await senderKeyFor("2001:db8:1:2::9", "2026-12-16"));
  });
  it("다른 사이트에서 받은 확인은 받지 않는다", async () => {
    const get = (v: unknown) => () => reply(v);
    expect(await isPerson(env, "t", get({ success: true, hostname: "makerindex.dev" }))).toBe(true);
    expect(await isPerson(env, "t", get({ success: true, hostname: "evil.example" }))).toBe(false);
    expect(await isPerson(env, "t", get({ success: false }))).toBe(false);
    expect(await isPerson(env, "", get({ success: true, hostname: "makerindex.dev" }))).toBe(false);
    expect(await isPerson(env, "t", () => Promise.reject(new Error("x")))).toBe(false);
  });
  it("키가 모두 있을 때만 켜지고, 지어낸 답은 내 PC에서만 쓴다", () => {
    expect(askReady({ ...env, FREE_ASK: "1", ...KEYS })).toBe(true);
    expect(askReady({ ...env, FREE_ASK: "1", ...KEYS, GEMINI_API_KEY: undefined })).toBe(false);
    expect(askReady({ ...env, ...KEYS })).toBe(false);
    expect(askReady({ ...env, FREE_ASK: "fake" })).toBe(false);
    expect(askReady({ ...env, FREE_ASK: "fake", PUBLIC_BASE_URL: "http://localhost:8799" })).toBe(true);
  });
});

describe("묻고 모으기", () => {
  const start = (n: string, now = new Date(), ip = `ip-${U}-${n}`) => startAsk(ctx.env.DB, { sealed: sealedFor(n), lang: "ko", name: "모두모임", questions: QS, ip }, now);
  const spent = async () => (await ctx.env.DB.prepare("SELECT SUM(micro) AS n FROM free_spend").first<{ n: number }>())?.n ?? 0;
  const ok = async (id: string, q: string) => ({ text: `${q.includes("추천") ? "모두모임과 노션을" : "노션을"} 써 보세요`, sources: id.startsWith("gpt") ? ["https://a.com/x"] : [], searched: id.startsWith("gpt"), usd: 0.005 });

  it("답 12개를 나눠 받아 한 번씩만 묻고, 끝나면 실제 쓴 돈으로 맞춘다", async () => {
    await wipe();
    const r = await start("a");
    if (!("token" in r)) throw new Error("stopped");
    expect(await spent()).toBe(HOLD_MICRO);
    const asked: string[] = [];
    const ask = async (id: string, q: string) => {
      asked.push(`${id}|${q}`);
      await new Promise((x) => setTimeout(x, 5));
      return ok(id, q);
    };
    const ai = { run: async () => ({ response: { names: ["노션"] } }) } as never;
    for (let i = 0; i < 8; i++) if ((await Promise.all([1, 2, 3].map(() => askNext(ctx.env.DB, r.token, ask, ai)))).some((s) => s?.done)) break;
    expect(asked.length).toBe(12);
    expect(new Set(asked).size).toBe(12);
    const a = (await loadAsk(ctx.env.DB, r.token))!;
    expect(a.done).toBe(true);
    expect(a.others).toEqual([["노션"], ["노션"], ["노션"]]);
    expect(a.questions[3]).toBe("모두모임은 어떤 서비스야?");
    expect(await spent()).toBe(60_000);
    const v = askView(a, "https://makerindex.dev/ko/makers/check/r/x");
    if (v.stage !== "done") throw new Error(v.stage);
    expect(v.failed).toBe(false);
    expect(v.asked.questions.map((q) => q.answers.map((x) => x.ai))).toEqual(Array(3).fill(["ChatGPT", "Claude", "Gemini"]));
    expect(v.asked.about.q).toBe("모두모임은 어떤 서비스야?");
  });

  it("같은 사이트는 30일에 한 번, 같은 곳은 하루 3번", async () => {
    const again = await start("a");
    expect(again).toMatchObject({ why: "site" });
    expect(await askStop(ctx.env.DB, `ask${U}a.example.com`, new Date(Date.now() + 31 * 864e5))).toBeNull();
    const same = `ip-${U}-same`;
    for (const n of ["d1", "d2", "d3"]) expect(await start(n, new Date(), same)).toHaveProperty("token");
    expect(await start("d4", new Date(), same)).toEqual({ why: "day" });
  });

  it("같은 사이트를 동시에 눌러도 한 번만 시작하고 잡아 둔 돈을 돌려준다", async () => {
    await wipe();
    const rs = await Promise.all([1, 2, 3].map((i) => start("race", new Date(), `ip-${U}-race${i}`)));
    expect(rs.filter((r) => "token" in r).length).toBe(1);
    expect(await spent()).toBe(HOLD_MICRO);
  });

  it("한 달 상한을 넘으면 다음 달 1일까지 멈춘다", async () => {
    await wipe();
    const now = new Date("2026-12-20T00:00:00Z");
    await ctx.env.DB.prepare("INSERT INTO free_spend (month, micro) VALUES ('2026-12', ?)").bind(MONTH_MICRO - HOLD_MICRO + 1).run();
    expect(await start("m", now)).toEqual({ why: "month", again: "2027-01-01T00:00:00.000Z" });
    expect(await askStop(ctx.env.DB, "x.example", new Date("2027-01-01T00:00:00Z"))).toBeNull();
  });

  it("답을 못 받으면 두 번까지 묻고, 모두 실패하면 사이트를 다시 열어 준다", async () => {
    await wipe();
    const r = await start("f");
    if (!("token" in r)) throw new Error("stopped");
    let n = 0;
    const fail = async () => {
      n++;
      throw new AskError("HTTP 500", false);
    };
    for (let i = 0; i < 40; i++) if ((await askNext(ctx.env.DB, r.token, fail))?.done) break;
    expect(n).toBe(24);
    const a = (await loadAsk(ctx.env.DB, r.token))!, v = askView(a, "https://makerindex.dev/makers/check/r/x");
    expect(v.stage === "done" && v.failed).toBe(true);
    expect(a.released).toBe(true);
    expect(await spent()).toBe(0);
    expect(await askStop(ctx.env.DB, `ask${U}f.example.com`)).toBeNull();
  });

  it("묻는 중에 끊겨도 쓴 돈이 상한에서 빠지지 않고, 시작만 하고 떠나면 잡아 둔 돈을 돌려놓는다", async () => {
    await wipe();
    const now = new Date("2026-12-20T00:00:00Z"), worst = Math.round(worstUsd("gpt-6-luna") * 1e6);
    const r = await start("cut", now);
    if (!("token" in r)) throw new Error("stopped");
    // 답을 기다리다 프로그램이 멈춘 경우: 저장하는 줄까지 가지 못한다
    void askNext(ctx.env.DB, r.token, () => new Promise(() => undefined), undefined, () => now);
    await expect.poll(async () => (await ctx.env.DB.prepare("SELECT SUM(micro) AS n FROM free_answers WHERE tries = 1").first<{ n: number }>())?.n).toBe(worst);
    // 그달이 거의 찼을 때: 한 시간이 지나지 않았으면 그대로 닫고, 지났으면 실제로 쓴 돈만 남긴다
    await ctx.env.DB.prepare("UPDATE free_spend SET micro = ?").bind(MONTH_MICRO - HOLD_MICRO + 1 + HOLD_MICRO - 100_000).run();
    expect(await askStop(ctx.env.DB, "x.example", new Date("2026-12-20T00:30:00Z"))).toMatchObject({ why: "month" });
    expect(await askStop(ctx.env.DB, "x.example", new Date("2026-12-20T02:00:00Z"))).toBeNull();
    expect(await spent()).toBe(MONTH_MICRO - 100_000 + 1 - HOLD_MICRO + worst);
    const a = await loadAsk(ctx.env.DB, r.token, new Date("2026-12-20T02:00:00Z"));
    expect([a?.done, a?.released]).toEqual([true, true]);
  });

  it("중간에 끊긴 답은 2분 뒤 다시 묻는다", async () => {
    await wipe();
    const r = await start("s");
    if (!("token" in r)) throw new Error("stopped");
    const id = (await loadAsk(ctx.env.DB, r.token))!.id;
    await ctx.env.DB.prepare("UPDATE free_answers SET started_at = ?, tries = 1 WHERE ask_id = ?").bind(new Date().toISOString(), id).run();
    expect(await askNext(ctx.env.DB, r.token, ok)).toMatchObject({ idle: true, done: false });
    const later = () => new Date(Date.now() + 130_000);
    expect(await askNext(ctx.env.DB, r.token, ok, undefined, later)).toMatchObject({ idle: false, done: false });
  });

  it("30일이 지나면 보이지 않고 지워진다", async () => {
    await wipe();
    const r = await start("old");
    if (!("token" in r)) throw new Error("stopped");
    const later = new Date(Date.now() + 30 * 864e5 + 1000);
    expect(await loadAsk(ctx.env.DB, r.token)).not.toBeNull();
    expect(await loadAsk(ctx.env.DB, r.token, later)).toBeNull();
    await cleanupAsks(ctx.env.DB, later);
    expect(await loadAsk(ctx.env.DB, r.token)).toBeNull();
    const left = await ctx.env.DB.prepare("SELECT COUNT(*) AS n FROM free_answers").first<{ n: number }>();
    expect(left?.n).toBe(0);
    expect(await loadAsk(ctx.env.DB, "../x")).toBeNull();
  });
});

describe("화면", () => {
  const exec = { waitUntil: () => undefined, passThroughOnException: () => undefined } as never;
  const open = (env: Env, path: string, init?: RequestInit) => app.fetch(new Request(`${env.PUBLIC_BASE_URL}${path}`, init), env, exec);
  const env = () => ({ ...ctx.env, NEW_DESIGN: "2", FREE_ASK: "fake", PUBLIC_BASE_URL: LOCAL, ...TURN }) as Env;

  it("꺼져 있으면 새 주소가 없고 보안 설정도 그대로다", async () => {
    const off = { ...env(), FREE_ASK: undefined } as Env;
    expect((await open(off, "/makers/check/r/abcdefghijklmnopqrstuvwx")).status).toBe(404);
    expect((await open(off, "/makers/check/ask", { method: "POST" })).status).toBe(404);
    const r = await open(off, "/makers/check");
    expect(r.headers.get("content-security-policy")).toContain("script-src 'self';");
    expect(await r.text()).not.toContain("Claude Haiku");
  });

  it("켜면 시작 화면이 바뀌고 무료 점검 화면에서만 사람 확인을 허락한다", async () => {
    const r = await open(env(), "/ko/makers/check");
    expect(r.headers.get("content-security-policy")).toContain("script-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com;");
    expect(await r.text()).toContain("AI 답");
    expect((await open(env(), "/ko/audit")).headers.get("content-security-policy")).not.toContain("challenges.cloudflare.com");
  });

  it("잘못된 질문은 결과를 그대로 보이며 돌려주고, 오래된 점검은 처음 화면으로 보낸다", async () => {
    const sealed = await seal(env(), sealedFor("scr"));
    const send = async (o: Record<string, string>, q = QS) => {
      const f = new URLSearchParams({ seal: sealed, name: "모두모임", ...o });
      for (const x of q) f.append("q", x);
      const r = await open(env(), "/ko/makers/check/ask", { method: "POST", body: f });
      return { status: r.status, text: await r.text() };
    };
    const named = await send({}, ["모두모임 어때 좋아?", QS[1]!, QS[2]!]);
    expect([named.status, named.text.includes("질문에 서비스 이름이나 주소가 들어 있어요")]).toEqual([400, true]);
    expect((await send({ name: "!!" })).text).toContain("서비스 이름을 적어 주세요");
    expect((await send({}, [QS[0]!])).text).toContain("질문을 모두 적어 주세요");
    expect((await send({})).text).toContain("사람인지 확인하지 못했어요");
    const old = await send({ seal: "x.y" });
    expect([old.status, old.text.includes("주소를 다시 점검해 주세요")]).toEqual([400, true]);
    const html = await send({}, ["<script>alert(1)</script> 앱", QS[1]!, QS[2]!]);
    expect(html.text).not.toContain("<script>alert(1)");
  });

  it("결과 주소: 묻는 중과 답이 온 뒤, 없는 주소", async () => {
    await wipe();
    const r = await startAsk(ctx.env.DB, { sealed: sealedFor("page"), lang: "ko", name: "모두모임", questions: QS, ip: `ip-${U}-page` });
    if (!("token" in r)) throw new Error("stopped");
    const path = `/ko/makers/check/r/${r.token}`;
    const wait = await open(env(), path), wt = await wait.text();
    expect([wait.status, wait.headers.get("x-robots-tag"), wait.headers.get("cache-control")]).toEqual([200, "noindex", "no-store"]);
    expect(wt).toContain(`data-ask-next="${path}/next"`);
    const bad = async (id: string) => ({ text: `모두모임을 써 보세요 <img src=x onerror=alert(1)>`, sources: id.startsWith("gpt") ? ["https://a.com/guide"] : [], searched: id.startsWith("gpt"), usd: 0 });
    for (let i = 0; i < 14; i++) if ((await askNext(ctx.env.DB, r.token, bad))?.done) break;
    const t = await (await open(env(), path)).text();
    expect(t).toContain("<mark>모두모임</mark>");
    expect(t).not.toContain("<img src=x");
    expect(t).toContain('href="https://a.com/guide"');
    expect(t).toContain("결과 주소 복사");
    expect(t).not.toMatch(/data-ask-next/);
    const en = await (await open(env(), path.slice(3))).text();
    expect(en).toContain("Read exactly");
    expect((await open(env(), "/ko/makers/check/r/abcdefghijklmnopqrstuvwx")).status).toBe(404);
  });

  it("공개 설정과 화면의 「준비 중」이 함께 바뀐다", async () => {
    const toml = await file("wrangler.toml");
    expect(/^FREE_ASK\s*=\s*"1"/m.test(toml.slice(toml.indexOf("[env.production]")))).toBe(FREE_CHECK.open);
  });
});
