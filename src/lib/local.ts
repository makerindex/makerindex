import type { Env } from "../env";

/** 내 PC에서 돌리는 중인지. 지어낸 자료로 화면을 보는 기능("fake")은 여기서만 켜진다 */
export const isLocal = (env: Env) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(env.PUBLIC_BASE_URL);
