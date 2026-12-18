import { getPlatformProxy } from "wrangler";
import type { Env } from "../src/env";
import app from "../src/index";
import { ORDER_OPEN } from "../src/lib/plans";

export const BASE = "https://makerindex.test";

/** 신청을 연 언어(ORDER_OPEN)가 있으면 신청 화면도 켜는 설정. 화면 링크가 /audit/start로 가므로 페이지 시험에서 함께 쓴다.
 *  실제 배포처럼 결제 값과 사람 확인 키가 모두 있어야 켜진다(src/db/orders.ts ordersReady) */
export function orderVars(): Partial<Env> {
  const open = (["ko", "en"] as const).filter((x) => ORDER_OPEN[x]).join(",");
  return open ? { ORDERS: open, POLAR_ACCESS_TOKEN: "x", POLAR_WEBHOOK_SECRET: "x", POLAR_PRODUCT_BASIC: "x", POLAR_PRODUCT_STANDARD: "x", POLAR_PRODUCT_DEEP: "x", TURNSTILE_SITE_KEY: "x", TURNSTILE_SECRET_KEY: "x" } : {};
}

// TEST_DESIGN=2로 돌리면 기존 시험 전체를 새 디자인 2단계에서 돌려 볼 수 있다(빠진 글·기능 찾기용)
export async function startApp(vars: Partial<Env> = {}) {
  const proxy = await getPlatformProxy<Env>({ persist: { path: ".wrangler/test-state/v3" } });
  const env = { ...proxy.env, PUBLIC_BASE_URL: BASE, ...(process.env.TEST_DESIGN ? { NEW_DESIGN: process.env.TEST_DESIGN } : {}), ...vars } as Env;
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
