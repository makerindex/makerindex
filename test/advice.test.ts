// 제안의 원칙(12/17 「점검 제안의 득실 조사」, 대표 「1단계 배포해 줘」): 고객에게 손해가 될 수 있는 제안을 하지 않는다.
// 정상인 것을 고치라고 하지 않고, 로그인을 풀거나 봇 차단을 끄라고 하지 않고, 멈출 수 있는 것은 바꾸기 전에 먼저 보여 주게 한다.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { type CheckKey, type FindCheckResult, runFindCheck } from "../src/db/find-check";
import { checkedPage, exampleResult } from "../src/views/v2/checked";
import { pageItems, securityItems } from "../src/views/v2/free-say";
import { guard } from "../src/views/v2/guard";
import { BASE, startApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof startApp>>;
beforeAll(async () => {
  ctx = await startApp();
});
afterAll(async () => {
  await ctx?.dispose();
});

const TEXT = "TinyTimer is a small focus timer for people who work in short sprints. It runs in the browser and keeps no account. ".repeat(3);
const doc = (head = "", body = `<main><h1>TinyTimer</h1><p>${TEXT}</p></main>`) => `<!doctype html><html><head><title>TinyTimer - focus timer</title><meta name="description" content="A free focus timer for short work sprints, in your browser.">${head}</head><body>${body}</body></html>`;
type Reply = { status?: number; body?: string; type?: string; location?: string; headers?: Record<string, string> };
const check = (url: string, replies: Record<string, Reply>): Promise<FindCheckResult> =>
  runFindCheck(ctx.env.DB, url, {
    fetcher: async (u: string) => {
      const r = replies[u] ?? { status: 404, body: "not found" };
      return new Response(r.body ?? "", { status: r.status ?? 200, headers: { "content-type": r.type ?? "text/html; charset=utf-8", ...(r.location ? { location: r.location } : {}), ...r.headers } });
    },
  });
const said = (r: FindCheckResult, key: CheckKey, lang: "ko" | "en" = "ko") => pageItems(lang, r, BASE).find((i) => i.key === key)!;
const A = "https://advice.example.com";

describe("정상인 것을 고치라고 하지 않는다", () => {
  it("광고 주소와 /index.html의 대표 주소가 첫 화면을 가리키는 것은 통과", async () => {
    for (const path of ["/?plan=pro", "/?utm_source=x&utm_medium=y", "/index.html"]) {
      const r = await check(A + path, { [A + path]: { body: doc(`<link rel="canonical" href="${A}/">`) } });
      expect(said(r, "canonical").state, path).toBe("ok");
    }
  });
  it("같은 사이트의 다른 페이지를 가리키면 참고, 다른 사이트를 가리키면 먼저 묻고 고친다", async () => {
    const page = await check(`${A}/print/guide`, { [`${A}/print/guide`]: { body: doc(`<link rel="canonical" href="${A}/guide">`) } });
    expect(said(page, "canonical")).toMatchObject({ state: "info" });
    expect(said(page, "canonical").fix).toBeUndefined();
    const site = await check(`${A}/`, { [`${A}/`]: { body: doc('<link rel="canonical" href="https://other.example.org/">') } });
    expect(said(site, "canonical").state).toBe("no");
    expect(said(site, "canonical").fix!.ask).toContain("일부러 그렇게 한 것인지");
  });
  it("첫 화면이 아닌 페이지의 noindex는 일부러 뺐는지 먼저 묻는다", async () => {
    const inner = await check(`${A}/thanks`, { [`${A}/thanks`]: { body: doc('<meta name="robots" content="noindex">') } });
    expect(said(inner, "noindex").fix!.ask).toContain("먼저 물어봐 줘");
    expect(String(await checkedPage({ lang: "ko", baseUrl: BASE, result: inner }))).toContain("일부러 뺀 페이지라면 그대로 두세요");
    const home = await check(`${A}/`, { [`${A}/`]: { body: doc('<meta name="robots" content="noindex">') } });
    expect(said(home, "noindex").fix!.ask).not.toContain("먼저 물어봐 줘");
  });
  it("소프트웨어가 아닌 종류 표시도 통과하고, 표시가 없는 것과 사이트맵이 없는 것은 참고다", async () => {
    const shop = await check(`${A}/`, { [`${A}/`]: { body: doc('<script type="application/ld+json">{"@context":"https://schema.org","@type":"Restaurant","name":"x"}</script>') } });
    expect(said(shop, "jsonld").state).toBe("ok");
    const none = await check(`${A}/`, { [`${A}/`]: { body: doc() } });
    for (const k of ["jsonld", "sitemap"] as const) {
      expect(said(none, k).state, k).toBe("info");
      expect(said(none, k).fix, k).toBeUndefined();
    }
  });
  it("지켜보기만 하는 DMARC(p=none)와 느슨한 CSP는 참고다", () => {
    const r = exampleResult("ko");
    r.security = r.security.map((i) => (i.key === "mail" ? { key: "mail", state: "no", facts: { domain: "duresem.example", spf: "ok", dmarc: "watch" } } : i.key === "csp" ? { key: "csp", state: "no", facts: {} } : i) as (typeof r.security)[number]);
    const of = (k: string) => securityItems("ko", r).find((i) => i.key === k)!;
    expect(of("mail")).toMatchObject({ state: "info" });
    expect(of("mail").note!.short).toBe("이대로도 괜찮아요");
    expect(of("csp").state).toBe("info");
    expect(of("csp").fix ?? of("mail").fix).toBeUndefined();
  });
});

describe("로그인을 풀거나 봇 차단을 끄라고 하지 않는다", () => {
  const open = async (r: Reply) => check(`${A}/`, { [`${A}/`]: r });
  it("401, 403, 404, 500에 맞는 말을 하고, 우리가 못 본 것은 확인 못 함으로 둔다", async () => {
    for (const lang of ["ko", "en"] as const)
      for (const [reply, state, fix] of [
        [{ status: 401 }, "na", false],
        [{ status: 403 }, "na", true],
        [{ status: 429 }, "na", true],
        [{ status: 403, headers: { "cf-mitigated": "challenge" } }, "na", true],
        [{ status: 404 }, "no", true],
        [{ status: 500 }, "no", true],
      ] as [Reply, string, boolean][]) {
        const r = await open(reply), i = said(r, "opens", lang), name = `${lang} ${reply.status}`;
        expect(i.state, name).toBe(state);
        expect(!!i.fix, name).toBe(fix);
        const page = String(await checkedPage({ lang, baseUrl: BASE, result: r }));
        expect(page, name).not.toMatch(/로그인 없이 누구에게나|open to everyone|without a login|undefined/);
        expect(page, name).toContain(state === "na" ? (lang === "ko" ? "확인하지 못했어요</em>" : "couldn't check</em>") : 'class="none"');
      }
    const refused = said(await open({ status: 403 }), "opens");
    expect(refused.fix!.ask).toContain("봇 차단은 끄지 마");
    expect(refused.fix!.who).toBe("self");
  });
});

describe("멈출 수 있는 것은 바꾸기 전에 먼저 보여 주게 한다", () => {
  it("하나씩 복사하면 문장마다, 한 번에 복사하면 맨 끝에 한 번만", async () => {
    for (const lang of ["ko", "en"] as const) {
      const r = exampleResult(lang);
      r.security = r.security.map((i) => (["https", "nosniff"].includes(i.key) ? { ...i, state: "no", facts: {} } : i) as (typeof r.security)[number]);
      const asks = securityItems(lang, r).flatMap((i) => (i.fix ? [i] : []));
      for (const k of ["https", "hsts", "nosniff"]) expect(asks.find((i) => i.key === k)!.fix!.ask, k).toContain(guard(lang).trim());
      const page = String(await checkedPage({ lang, baseUrl: BASE, result: r }));
      const all = [...page.matchAll(/data-copytext="([^"]*)"/g)].map((m) => m[1]!).sort((a, b) => b.length - a.length)[0] ?? "";
      expect(all.length).toBeGreaterThan(200);
      const text = all.replace(/&#39;/g, "'").replace(/&quot;/g, '"');
      expect(text.split(guard(lang).trim()).length - 1).toBe(1);
    }
  });
  it("없는 가격이나 후기를 쓰게 하지 않는다", async () => {
    const r = await check(`${A}/`, { [`${A}/`]: { body: "<!doctype html><html><head></head><body><main><p>" + TEXT + "</p></main></body></html>" } });
    expect(said(r, "meta").fix!.ask).toContain("가격은 공개했을 때만");
    expect(said(r, "meta").fix!.ask).toContain("지어내지 마");
  });
});

describe("놓치지도 않는다", () => {
  it("따옴표 없이 적힌 noindex도 읽는다(압축한 HTML)", async () => {
    const r = await check(`${A}/`, { [`${A}/`]: { body: doc("<meta name=robots content=noindex>") } });
    expect(said(r, "noindex").state).toBe("no");
  });
  it("로그인 화면으로 넘어가면 그 화면을 고치라고 하지 않는다", async () => {
    const r = await check(`${A}/admin`, { [`${A}/admin`]: { status: 302, location: "/login" }, [`${A}/login`]: { body: doc('<meta name="robots" content="noindex">', "<form></form>") } });
    const items = pageItems("ko", r, BASE);
    expect(items.every((i) => i.state === "na" && !i.fix)).toBe(true);
    expect(String(await checkedPage({ lang: "ko", baseUrl: BASE, result: r }))).toContain("로그인해야 볼 수 있는 페이지예요");
  });
});

// 보고서 7장: 너무 닫혀서 손해인데 예전에는 알려 주지 못한 것
describe("닫혀서 손해인 것도 알린다", () => {
  const robots = (body: string) => ({ [`${A}/robots.txt`]: { body, type: "text/plain" }, [`${A}/`]: { body: doc() } });
  const deny = (...bots: string[]) => robots(`${bots.map((b) => `User-agent: ${b}`).join("\n")}\nDisallow: /\n\nUser-agent: *\nAllow: /\n`);
  const at = async (day: string, run: () => Promise<void>) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(day));
    try {
      await run();
    } finally {
      vi.useRealTimers();
    }
  };
  it("AI 학습을 막은 것은 통과로 두고, 얻는 것과 잃는 것을 참고로 알린다", async () => {
    const r = await check(`${A}/`, deny("GPTBot", "ClaudeBot", "Google-Extended")), ko = said(r, "robots"), en = said(r, "robots", "en");
    expect(ko.state).toBe("ok");
    expect(ko.fix).toBeUndefined();
    expect(ko.saw).toBe("AI가 답을 찾을 때 쓰는 로봇과 검색 로봇은 모두 들어올 수 있어요. AI 학습은 막혀 있어요.");
    expect(ko.note!.title).toBe("AI 학습이 막혀 있어요");
    expect(ko.note!.saw).toContain("(GPTBot, ClaudeBot, Google-Extended). 웹을 검색해서 하는 AI 답");
    expect(ko.note!.gain).toEqual(["앞으로 나올 ChatGPT, Claude, Gemini가 내 서비스를 학습할 수 있어요.", "Gemini 앱이 답할 때 내 글을 참고할 수 있어요."]);
    expect(ko.note!.ask).toContain("이 세 개만 열어 줘");
    expect(en.note!.gain[0]).toBe("Future versions of ChatGPT, Claude and Gemini can learn about your product.");
    // 화면: 점검 목록의 통과한 줄에서 참고로 이어지고, 통과한 수는 그대로
    const open = String(await checkedPage({ lang: "ko", baseUrl: BASE, result: await check(`${A}/`, robots("User-agent: *\nAllow: /\n")) })), shut = String(await checkedPage({ lang: "ko", baseUrl: BASE, result: r }));
    expect(shut).toContain('class="nt-jump" href="#note-robots"');
    expect(shut).toContain('id="note-robots"');
    expect(open).not.toContain('id="note-robots"');
    expect(shut.match(/8개 중 <b>\d개<\/b> 통과[^<]*/)![0]).toBe(open.match(/8개 중 <b>\d개<\/b> 통과[^<]*/)![0]);
  });
  it("일부만 막았으면 막힌 것만 적는다", async () => {
    const one = said(await check(`${A}/`, deny("GPTBot")), "robots"), en = said(await check(`${A}/`, deny("GPTBot")), "robots", "en");
    expect(one.saw).toContain("AI 학습은 일부 막혀 있어요(GPTBot).");
    expect(one.note!.title).toBe("AI 학습이 일부 막혀 있어요");
    expect(one.note!.gain).toEqual(["앞으로 나올 ChatGPT가 내 서비스를 학습할 수 있어요."]);
    expect(one.note!.ask).toContain("이것만 열어 줘");
    expect(en.note!.ask).toContain("allow only this one");
    const g = said(await check(`${A}/`, deny("Google-Extended")), "robots");
    expect(g.saw).toContain("Google의 AI 설정(Google-Extended)은 막혀 있어요.");
    expect(g.note!.title).toBe("Gemini가 내 글을 쓰지 못하게 되어 있어요");
    expect(said(await check(`${A}/`, robots("User-agent: *\nAllow: /\n")), "robots").note).toBeUndefined();
  });
  it("답을 찾는 로봇까지 막았으면 고칠 것으로 두고, 학습 이야기는 참고로 옮긴다", async () => {
    const all = robots("User-agent: *\nDisallow: /\n"), r = await check(`${A}/`, all), i = said(r, "robots");
    expect(r.items.find((x) => x.key === "robots")!.facts).not.toHaveProperty("gemini");
    expect(i.state).toBe("no");
    expect(i.saw).not.toContain("학습");
    expect(i.fix!.ask).not.toContain("GPTBot");
    expect(i.note!.saw).toBe("robots.txt에서 AI 학습을 막고 있어요(GPTBot, ClaudeBot)."); // 「그대로 나올 수 있어요」는 사실이 아니라서 뺀다
    // 모든 로봇에게 숨긴 안쪽 페이지는 학습을 따로 막은 것이 아니다
    const inner = said(await check(`${A}/guide`, { [`${A}/robots.txt`]: { body: "User-agent: *\nDisallow: /guide\n", type: "text/plain" }, [`${A}/guide`]: { body: doc() } }), "robots");
    expect([inner.state, inner.note]).toEqual(["no", undefined]);
  });
  it("여러 AI 회사가 함께 쓰는 학습 거부 표시를 읽는다", async () => {
    const S = "__usage_ai-training", facts = async (body: string) => (await check(`${A}/`, robots(body))).items.find((i) => i.key === "robots")!.facts;
    expect(await facts(`User-Agent: ${S}\nDisallow: /\n`)).toMatchObject({ signal: true, training: [] });
    // 이름을 적은 그룹만 본다. 허용이나 다른 주소는 막은 것이 아니다
    for (const body of ["User-agent: *\nDisallow: /private\n", "User-agent: *\nDisallow: /\n", `User-agent: ${S}\nAllow: /\n`, `User-agent: ${S}\nDisallow: /private\n`]) expect(await facts(body)).not.toHaveProperty("signal");
    expect(await facts(`User-agent: ${S}\nDisallow: /\n\nUser-agent: ClaudeBot\nAllow: /\n`)).toMatchObject({ signal: true, claudeOwn: true });
    await at("2027-01-15T00:00:00Z", async () => {
      const i = said(await check(`${A}/`, deny(S)), "robots");
      expect(i.state).toBe("ok");
      expect(i.saw).toContain("AI 학습에 쓰지 말라는 공통 표시가 있어요.");
      expect(i.note!.saw).toContain("Claude는 따르기 시작했고, Bing은 2027년 2월 1일부터");
      const own = said(await check(`${A}/`, robots(`User-agent: ${S}\nDisallow: /\n\nUser-agent: ClaudeBot\nAllow: /\n`)), "robots");
      expect(own.note!.saw).toContain("Claude는 따로 적어 둔 ClaudeBot 규칙을 따라요.");
      expect(own.note!.saw).not.toContain("따르기 시작했고");
      // GPTBot도 막았으면 한 글로 합친다
      const both = said(await check(`${A}/`, deny("GPTBot", S)), "robots");
      expect(both.note!.title).toBe("AI 학습이 막혀 있어요");
      expect(both.note!.saw).toContain(`학습 거부 표시(${S})도 있어요.`);
    });
    await at("2027-02-01T00:00:00Z", async () => expect(said(await check(`${A}/`, deny(S)), "robots").note!.saw).toContain("Claude와 Bing이 이 표시를 따르고 있고"));
  });
  it("Bing이 볼 수 있는 noarchive는 2027년 2월까지 참고로 알리고, 계속 막으려면 할 일을 적는다", async () => {
    const page = (head: string, headers?: Record<string, string>, more = {}) => check(`${A}/`, { [`${A}/`]: { body: doc(head), headers }, ...more });
    await at("2027-01-15T00:00:00Z", async () => {
      for (const r of [await page('<meta name="robots" content="noarchive">'), await page('<meta name="bingbot" content="noarchive">'), await page("", { "x-robots-tag": "bingbot: noarchive" }), await page("", { "x-robots-tag": "noarchive, max-snippet: 50" })]) {
        const i = said(r, "noindex");
        expect(i.state).toBe("info");
        expect(i.fix).toBeUndefined();
        expect(i.note!.title).toBe("Bing의 AI 답에서 빠지는 설정(noarchive)이 있어요");
        expect(i.saw).toContain("2027년 3월 1일부터는 Bing이 이 설정을 따르지 않아요.");
        expect(i.note!.more![1]).toContain("3월 1일 전에 Bing의 새 설정(ai-grounding)으로 바꾸세요");
        expect(i.note!.ask).toContain("먼저 물어봐 줘");
      }
      expect(said(await page("", { "x-robots-tag": "noarchive" }), "noindex", "en").saw).toContain("in the X-Robots-Tag response header. For now");
      // 화면: 참고 구역에 나오고, 전체 결과의 그 줄이 참고로 이어진다
      const html = String(await checkedPage({ lang: "ko", baseUrl: BASE, result: await page('<meta name="robots" content="noarchive">') }));
      expect(html).toContain('id="note-noindex"');
      expect(html).toContain('class="nt-jump" href="#note-noindex"');
      expect(html).toContain("<dt>계속 막으려면</dt>");
      // Google에만 적은 것은 Bing이 보지 않는다
      for (const r of [await page('<meta name="googlebot" content="noarchive">'), await page("", { "x-robots-tag": "googlebot: noindex, noarchive" })]) expect(r.items.find((i) => i.key === "noindex")!.facts).not.toHaveProperty("noarchive");
      // 이 페이지에 새 설정을 이미 적었으면 알릴 것이 없다
      const done = await page('<meta name="robots" content="noarchive"><meta name="Bingbot" content="ai-grounding:disallow, ai-training:disallow">');
      expect(done.items.find((i) => i.key === "noindex")!.facts).toMatchObject({ noarchive: ["meta"], renewed: "page", grounding: ["meta"] });
      expect(said(done, "noindex").state).toBe("ok");
      // 사이트에 다른 새 설정이 있으면 Bing은 한 달 먼저 noarchive를 보지 않는다
      const marked = { [`${A}/robots.txt`]: { body: "User-agent: __usage_ai-training\nDisallow: /\n", type: "text/plain" } };
      for (const r of [await page('<meta name="robots" content="noarchive">', undefined, marked), await page("", { "x-robots-tag": "bingbot: ai-training:disallow, noarchive" })]) {
        expect(r.items.find((i) => i.key === "noindex")!.facts).toMatchObject({ renewed: "site" });
        expect(said(r, "noindex").note!.short).toBe("2027년 2월 1일 전에 정하세요");
        expect(JSON.stringify(said(r, "noindex"))).not.toContain("3월");
      }
    });
    await at("2027-02-01T00:00:00Z", async () => {
      expect(said(await page("", { "x-robots-tag": "bingbot: ai-training:disallow, noarchive" }), "noindex").state).toBe("ok");
      expect(said(await page('<meta name="robots" content="noarchive">'), "noindex").state).toBe("info");
    });
    // Bing이 이 설정을 AI 답에 쓰지 않게 된 뒤에는 통과
    await at("2027-03-01T00:00:00Z", async () => expect(said(await page('<meta name="robots" content="noarchive">'), "noindex").state).toBe("ok"));
  });
  it("Bing의 새 설정(ai-grounding)은 Bing이 따르기 시작하는 2027년 2월 1일부터 알린다", async () => {
    const page = (head: string, headers?: Record<string, string>) => check(`${A}/`, { [`${A}/`]: { body: doc(head), headers } });
    const off = [await page('<meta name="Bingbot" content="ai-grounding:disallow">'), await page("", { "x-robots-tag": "Bingbot: ai-training:disallow, ai-grounding: disallow" })];
    await at("2027-01-31T00:00:00Z", async () => { for (const r of off) expect(said(r, "noindex").state).toBe("ok"); });
    await at("2027-02-01T00:00:00Z", async () => {
      for (const r of off) {
        const i = said(r, "noindex");
        expect(i.state).toBe("info");
        expect(i.note!.title).toContain("ai-grounding");
      }
      // Copilot에는 쓰이는 값, 허용, 공식 안내에 없는 모양, Google용은 알리지 않는다
      for (const head of ['<meta name="Bingbot" content="ai-grounding:disallowextended">', '<meta name="Bingbot" content="ai-grounding:allow">', '<meta name="robots" content="ai-grounding:disallow">', '<meta name="googlebot" content="ai-grounding:disallow">']) expect(said(await page(head), "noindex").state).toBe("ok");
    });
  });
});
