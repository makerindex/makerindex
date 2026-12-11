// 5단계 시험: 주인 로그인·대시보드·에이전트 키·승인
// 예시 데이터의 주인(github_id 1)이 도구 6개의 주인이다. 시험용 가짜 로그인(/auth/dev)도 같은 github_id 1로 들어온다.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSession } from "../src/db/owners";
import { sha256Hex } from "../src/lib/crypto";
import { BASE, startApp } from "./helpers";

const OWNER = "own_devowner00000000000";
let ctx: Awaited<ReturnType<typeof startApp>>;
let cookie = "";

beforeAll(async () => {
  ctx = await startApp({ DEV_LOGIN: "1" });
  const { token } = await createSession(ctx.env.DB, OWNER, "dev");
  cookie = `mi_session=${token}`;
});
afterAll(async () => {
  await ctx?.dispose();
});

const get = (path: string, headers: Record<string, string> = {}) => ctx.fetchApp(path, { headers, redirect: "manual" });
const post = (path: string, form: Record<string, string>, headers: Record<string, string> = {}) =>
  ctx.fetchApp(path, {
    method: "POST",
    redirect: "manual",
    headers: { origin: BASE, cookie, "content-type": "application/x-www-form-urlencoded", ...headers },
    body: new URLSearchParams(form).toString(),
  });

describe("로그인", () => {
  it("로그인 안 했으면 대시보드 대신 로그인으로", async () => {
    const res = await get("/ko/dashboard");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/auth/github?next=%2Fko%2Fdashboard");
  });

  it("GitHub 앱 설정 전에는 로그인이 준비 안 됨(배포 주소에서는 시험용 로그인도 없음)", async () => {
    expect((await get("/auth/github")).status).toBe(503);
    expect((await get("/auth/dev")).status).toBe(404);
  });

  it("시험용 로그인은 localhost에서만, 로그인 쿠키는 HttpOnly", async () => {
    const res = await ctx.fetchRequest("http://localhost:8787/auth/dev?next=/ko/dashboard", { redirect: "manual" });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/ko/dashboard");
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toMatch(/mi_session=\w{40}/);
    expect(setCookie).toContain("HttpOnly");
    const token = /mi_session=(\w{40})/.exec(setCookie)?.[1] ?? "";
    const row = await ctx.env.DB.prepare("SELECT id_hash FROM sessions WHERE id_hash = ?").bind(await sha256Hex(token)).first();
    expect(row).toBeTruthy();
    expect(await ctx.env.DB.prepare("SELECT 1 FROM sessions WHERE id_hash = ?").bind(token).first()).toBeNull();
  });

  it("로그인 뒤 돌아갈 곳은 우리 사이트 안만", async () => {
    const res = await ctx.fetchRequest("http://localhost:8787/auth/dev?next=//evil.example/x", { redirect: "manual" });
    expect(res.headers.get("location")).toBe("/dashboard");
  });
});

describe("대시보드", () => {
  it("내 도구·효과 숫자·주인 메뉴", async () => {
    const res = await get("/ko/dashboard", { cookie });
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.text();
    expect(body).toContain("승인을 기다리는 글이 1건 있어요");
    expect(body).toContain("draft-tool");
    expect(body).toContain('href="/ko/tools/neverdownpc"');
    expect(body).toContain("AI 검색");
    expect(body).toContain("로그아웃");
    expect(body).toContain('name="robots" content="noindex"');
  });

  it("다른 사이트에서 보낸 POST는 막는다", async () => {
    expect((await post("/dashboard/agents", { name: "x" }, { origin: "https://evil.example" })).status).toBe(403);
    expect((await post("/dashboard/agents", { name: "x" }, { origin: "" })).status).toBe(403);
  });

  it("에이전트 키: 한 번만 보여 주고, DB에는 해시만", async () => {
    const res = await post("/dashboard/agents", { name: "release-bot", client_hint: "Claude Code", hl: "ko" });
    expect(res.status).toBe(200);
    const body = await res.text();
    const key = /mi_live_\w{32}/.exec(body)?.[0] ?? "";
    expect(key).not.toBe("");
    expect(body).toContain("새 에이전트 「release-bot」의 키예요");
    const row = await ctx.env.DB.prepare("SELECT key_hash, key_prefix FROM agents WHERE name = 'release-bot'").first<{ key_hash: string; key_prefix: string }>();
    expect(row?.key_hash).toBe(await sha256Hex(key));
    expect(row?.key_prefix).toBe(key.slice(0, 12));
    const again = await (await get("/ko/dashboard", { cookie })).text();
    expect(again).not.toContain(key);
    expect(again).toContain(key.slice(0, 12));
  });

  it("이름 검사와 주인당 3개 한도", async () => {
    expect((await post("/dashboard/agents", { name: "<script>" })).headers.get("location")).toBe("/dashboard?err=bad_name");
    await post("/dashboard/agents", { name: "two" });
    await post("/dashboard/agents", { name: "three" });
    const res = await post("/dashboard/agents", { name: "four", hl: "ko" });
    expect(res.headers.get("location")).toBe("/ko/dashboard?err=limit");
    const n = await ctx.env.DB.prepare("SELECT COUNT(*) AS n FROM agents WHERE owner_id = ? AND status != 'revoked'").bind(OWNER).first<{ n: number }>();
    expect(n?.n).toBe(3);
  });

  it("멈추기·다시 켜기·지우기, 남의 에이전트는 못 건드림", async () => {
    const agent = await ctx.env.DB.prepare("SELECT id FROM agents WHERE name = 'two'").first<{ id: string }>();
    const status = async () => (await ctx.env.DB.prepare("SELECT status FROM agents WHERE id = ?").bind(agent!.id).first<{ status: string }>())?.status;
    await post(`/dashboard/agents/${agent!.id}/pause`, {});
    expect(await status()).toBe("paused");
    await post(`/dashboard/agents/${agent!.id}/resume`, {});
    expect(await status()).toBe("active");

    await ctx.env.DB.prepare("INSERT INTO owners (id, display_name, github_id, status, created_at) VALUES ('own_other', 'Other', '2', 'active', '2026-12-01T00:00:00Z')").run();
    const other = await createSession(ctx.env.DB, "own_other", "dev");
    await post(`/dashboard/agents/${agent!.id}/revoke`, {}, { cookie: `mi_session=${other.token}` });
    expect(await status()).toBe("active");
    await post(`/dashboard/agents/${agent!.id}/revoke`, {});
    expect(await status()).toBe("revoked");
  });

  it("승인하면 공개되고 에이전트 승인 수가 오른다, 기록에 남는다", async () => {
    const agent = await ctx.env.DB.prepare("SELECT id FROM agents WHERE name = 'release-bot'").first<{ id: string }>();
    await ctx.env.DB.prepare("UPDATE tools SET posted_by_agent_id = ? WHERE slug = 'draft-tool'").bind(agent!.id).run();
    const tool = await ctx.env.DB.prepare("SELECT id FROM tools WHERE slug = 'draft-tool'").first<{ id: string }>();

    const other = await createSession(ctx.env.DB, "own_other", "dev");
    await post(`/dashboard/tools/${tool!.id}/approve`, {}, { cookie: `mi_session=${other.token}` });
    expect((await get("/tools/draft-tool")).status).toBe(404);

    const res = await post(`/dashboard/tools/${tool!.id}/approve`, { hl: "ko" });
    expect(res.headers.get("location")).toBe("/ko/dashboard#pending");
    expect((await get("/tools/draft-tool")).status).toBe(200);
    const a = await ctx.env.DB.prepare("SELECT approved_count FROM agents WHERE id = ?").bind(agent!.id).first<{ approved_count: number }>();
    expect(a?.approved_count).toBe(1);
    const body = await (await get("/ko/dashboard", { cookie })).text();
    expect(body).toContain("승인을 기다리는 글이 없어요");
    expect(body).toMatch(/draft-tool를 승인함|Draft tool를 승인함/);
    // 다음 시험 파일을 위해 되돌림
    await ctx.env.DB.prepare("UPDATE tools SET status = 'pending', published_at = NULL WHERE id = ?").bind(tool!.id).run();
  });

  it("로그아웃하면 그 로그인은 더 쓸 수 없다", async () => {
    const { token } = await createSession(ctx.env.DB, OWNER, "dev");
    const res = await post("/auth/logout", {}, { cookie: `mi_session=${token}` });
    expect(res.status).toBe(303);
    expect((await get("/dashboard", { cookie: `mi_session=${token}` })).status).toBe(302);
  });
});
