// Google 읽기를 서버가 이어서 한다(12/17 대표 결정: 폰에서 다 읽을 때까지 페이지를 켜 두라고 할 수 없다).
// 고객이 허락하고 돌아오면 읽기 권한(접근 토큰)을 링크마다 하나인 Durable Object에 암호로 바꿔 두고, 알람으로 한 묶음씩 읽는다.
// 다 읽거나 55분이 지나면(Google 토큰은 1시간이면 끝난다) 토큰을 지우고 Google 연결을 해제한다. DB에는 토큰을 두지 않는다.
import { type SearchLink, loadSearchLinkById, saveGoogle, searchFake, stepGoogle } from "../db/search-link";
import type { Env } from "../env";
import { type Get, revokeGoogle } from "./search-api";

// ── 토큰 암호: 다른 링크에서는 풀리지 않는다(같은 열쇠로 OAuth state 뒤의 돌아갈 곳도 감싼다) ──
const holdKey = async (env: Env) => crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`search-link-hold:${env.GOOGLE_CLIENT_SECRET ?? "local"}`)), "AES-GCM", false, ["encrypt", "decrypt"]);
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (x) => x.charCodeAt(0));
export async function hold(env: Env, linkId: string, token: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const box = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(linkId) }, await holdKey(env), new TextEncoder().encode(token));
  return `${b64(iv)}.${b64(new Uint8Array(box))}`;
}
export async function unhold(env: Env, linkId: string, v: string | undefined): Promise<string | null> {
  const [iv, box] = (v ?? "").split(".");
  if (!iv || !box) return null;
  try {
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv), additionalData: new TextEncoder().encode(linkId) }, await holdKey(env), unb64(box)));
  } catch {
    return null;
  }
}

/** 내 PC에서 화면을 볼 때 쓰는 지어낸 Google */
export const fakeGoogle = (site: string): Get => async (url) => {
  await new Promise((r) => setTimeout(r, 120));
  if (url.endsWith("/sites")) return Response.json({ siteEntry: [{ siteUrl: `sc-domain:${new URL(site).hostname.replace(/^www\./, "")}`, permissionLevel: "siteOwner" }] });
  const r = Math.random();
  return Response.json({ inspectionResult: { indexStatusResult: r < 0.7 ? { verdict: "PASS" } : r < 0.85 ? { verdict: "NEUTRAL", coverageState: "Discovered - currently not indexed" } : { verdict: "NEUTRAL", lastCrawlTime: "2026-12-01T00:00:00Z", coverageState: "Crawled - currently not indexed" } } });
};

/** 서버가 들고 있는 읽기 일감. key는 암호로 바꾼 토큰, until이 지나면 읽지 않고 지운다 */
export type ReadJob = { id: string; key: string; until: number };
/** 토큰을 들고 있는 최대 시간(Google 토큰이 1시간이면 끝나기 전에 멈춘다) */
export const READ_FOR = 55 * 60_000;
/** Google이 바쁘다고 하면 쉬는 시간, 서버 오류가 나면 다시 해 보는 간격 */
const REST = 15_000, RETRY = 10_000;

const apiFor = (env: Env, link: SearchLink, api?: Get): Get => api ?? (searchFake(env) ? fakeGoogle(link.site) : (u, i) => fetch(u, i));
const letGo = async (env: Env, token: string | null, api?: Get) => (token && !searchFake(env) ? revokeGoogle(token, api).catch(() => false) : !!token);

/**
 * 한 묶음 읽는다. 다음 알람까지 기다릴 시간(ms)을 돌려주고, 끝났으면 null.
 * 끝나면(다 읽음, 권한 없음, 시간 지남, 다시 연결해서 새 일감이 생김) 토큰으로 Google 연결을 해제한다.
 */
export type ReadStep = { wait: number | null; why: string };
export async function readStep(env: Env, job: ReadJob, api?: Get, now = Date.now()): Promise<ReadStep> {
  const token = await unhold(env, job.id, job.key), link = await loadSearchLinkById(env.DB, job.id);
  const g = link?.google;
  if (!link || !g || g.state !== "reading") {
    await letGo(env, token, api);
    return { wait: null, why: !link ? "no-link" : `not-reading:${g?.state ?? "none"}` };
  }
  if (!token || now > job.until) {
    await saveGoogle(env.DB, link.id, { state: "down", at: g.at });
    await letGo(env, token, api);
    return { wait: null, why: !token ? "no-token" : "too-long" };
  }
  const step = await stepGoogle(env.DB, link, token, apiFor(env, link, api));
  if (!step.done) return { wait: step.idle ? REST : 0, why: `${step.idle ? "busy" : "read"}:${step.checked}/${step.picked}` };
  if (await letGo(env, token, api)) {
    const end = await loadSearchLinkById(env.DB, job.id);
    if (end?.google?.state === "done") await saveGoogle(env.DB, end.id, { ...end.google, revoked: true }, end.googlePos);
  }
  return { wait: null, why: `end:${step.checked}/${step.picked}` };
}

/** 링크의 일감을 서버에 맡긴다. 맡기지 못하면 false(그때 부르는 쪽이 토큰을 해제한다) */
export async function startReading(env: Env, linkId: string, token: string, now = Date.now()): Promise<boolean> {
  if (!env.SEARCH_READER) return false;
  const job: ReadJob = { id: linkId, key: await hold(env, linkId, token), until: now + READ_FOR };
  try {
    const r = await env.SEARCH_READER.get(env.SEARCH_READER.idFromName(linkId)).fetch("https://search-reader/start", { method: "POST", body: JSON.stringify(job) });
    return r.ok;
  } catch (e) {
    console.error("search_reader start", e instanceof Error ? e.message : "error");
    return false;
  }
}

/** 장치에 일감이 남아 있는지 묻고, 알람이 빠져 있으면 다시 건다. 장치가 없거나 답하지 않으면 null */
export type ReaderStatus = { job: boolean; alarm: boolean; last?: { at: string; what: string } };
export async function pokeReading(env: Env, linkId: string): Promise<ReaderStatus | null> {
  if (!env.SEARCH_READER) return null;
  try {
    const r = await env.SEARCH_READER.get(env.SEARCH_READER.idFromName(linkId)).fetch("https://search-reader/poke", { method: "POST" });
    return r.ok ? ((await r.json()) as ReaderStatus) : null;
  } catch (e) {
    console.error("search_reader poke", e instanceof Error ? e.message : "error");
    return null;
  }
}

/** 링크 하나에 하나. 저장소에는 일감(암호로 바꾼 토큰) 하나와 마지막 상태(토큰 없음)만 두고, 끝나면 일감을 지운다 */
export class SearchReader {
  constructor(
    private state: DurableObjectState,
    private env: Env,
  ) {}

  private note(what: string) {
    console.log("search_reader", what);
    return this.state.storage.put("last", { at: new Date().toISOString(), what });
  }

  async fetch(req: Request): Promise<Response> {
    const path = new URL(req.url).pathname;
    if (req.method === "POST" && path === "/poke") {
      const job = await this.state.storage.get<ReadJob>("job");
      let alarm = (await this.state.storage.getAlarm()) !== null;
      if (job && !alarm) {
        await this.state.storage.setAlarm(Date.now());
        await this.note("poke: alarm was missing");
        alarm = true;
      }
      return Response.json({ job: !!job, alarm, last: await this.state.storage.get("last") });
    }
    if (req.method !== "POST" || path !== "/start") return new Response("not found", { status: 404 });
    const job = (await req.json()) as ReadJob;
    // 다시 연결하면 새 토큰으로 처음부터. 앞의 토큰은 바로 해제한다
    const old = await this.state.storage.get<ReadJob>("job");
    if (old && old.key !== job.key) await letGo(this.env, await unhold(this.env, old.id, old.key));
    await this.state.storage.put("job", job);
    await this.state.storage.setAlarm(Date.now());
    await this.note("start");
    return new Response("ok");
  }

  async alarm(): Promise<void> {
    const job = await this.state.storage.get<ReadJob>("job");
    if (!job) return;
    let wait: number | null, why: string;
    try {
      ({ wait, why } = await readStep(this.env, job));
    } catch (e) {
      why = `error: ${(e instanceof Error ? e.message : "error").slice(0, 200)}`;
      wait = Date.now() > job.until ? null : RETRY;
      if (wait === null) await letGo(this.env, await unhold(this.env, job.id, job.key));
    }
    await this.note(why);
    // 읽는 사이에 다시 연결해서 새 일감이 들어왔으면 그 일감과 그 알람을 그대로 둔다
    if ((await this.state.storage.get<ReadJob>("job"))?.key !== job.key) return;
    if (wait === null) await this.state.storage.delete("job");
    else await this.state.storage.setAlarm(Date.now() + wait);
  }
}
