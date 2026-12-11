// Worker가 받는 설정·연결(wrangler.toml과 같아야 한다)
export interface Env {
  DB: D1Database;
  SITE_NAME: string;
  PUBLIC_BASE_URL: string;
  /** GitHub OAuth 앱(배포 전에 대표가 만든다). 비밀값은 `wrangler secret put`으로만 넣는다 */
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  /** 내 PC 시험용 가짜 로그인. .dev.vars에만 "1"을 넣는다(배포 설정에는 절대 넣지 않음). localhost에서만 동작 */
  DEV_LOGIN?: string;
  /** "1"이면 올릴 때 대표 링크를 바로 열어 본다(PLAN.md 24장). 배포 설정에만 넣는다 */
  LINK_PROBE?: string;
  /** Workers AI(자동 검수 2단). 배포 전 wrangler.toml에 [ai] binding = "AI"를 넣는다. 없으면 코드 검사만 한다 */
  AI?: import("./lib/review").AiBinding;
}
