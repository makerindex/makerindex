import { getPlatformProxy } from "wrangler";
import type { Env } from "../src/env";
import app from "../src/index";

export const BASE = "https://makerindex.test";

export async function startApp(vars: Partial<Env> = {}) {
  const proxy = await getPlatformProxy<Env>({ persist: { path: ".wrangler/test-state/v3" } });
  const env = { ...proxy.env, PUBLIC_BASE_URL: BASE, ...vars } as Env;
  // Worker가 응답 뒤에 마저 하는 일(waitUntil: 효과 숫자 세기 등)을 모아 두었다가 시험에서 기다린다
  const pending: Promise<unknown>[] = [];
  const ctx = { waitUntil: (p: Promise<unknown>) => void pending.push(p), passThroughOnException: () => {}, props: {} } as unknown as ExecutionContext;
  const fetchApp = (path: string, init?: RequestInit) => app.fetch(new Request(`${BASE}${path}`, init), env, ctx);
  const fetchRequest = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => app.fetch(new Request(input, init), env, ctx);
  const settle = async () => {
    while (pending.length) await Promise.all(pending.splice(0));
  };
  return { env, fetchApp, fetchRequest, settle, dispose: () => proxy.dispose() };
}
