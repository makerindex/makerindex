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
  /** "1"이면 새 디자인(12/15 확정)으로 보인다. 대표가 공개를 확인하기 전에는 배포 설정(wrangler.toml)에 넣지 않는다 */
  NEW_DESIGN?: string;
  /** 무료 점검의 AI 답(개편안 할 일 55). "1"이고 아래 비밀값이 모두 있을 때만 켜진다. "fake"는 내 PC(localhost)에서 지어낸 답으로 화면을 볼 때만 */
  FREE_ASK?: string;
  OPENAI_API_KEY?: string;
  ANTHROPIC_API_KEY?: string;
  GEMINI_API_KEY?: string;
  /** 조사 고객의 Google·Bing 연결(개편안 할 일 55). "1"이고 아래 네 값이 있을 때만 켜진다. "fake"는 내 PC에서 지어낸 자료로 화면을 볼 때만 */
  SEARCH_LINK?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  BING_CLIENT_ID?: string;
  BING_CLIENT_SECRET?: string;
  /** 조사 신청과 카드 결제(개편안 할 일 35). 여는 언어를 쉼표로 적는다("ko", "ko,en"). 그 언어의 결제 비밀값이 모두 있을 때만 켜진다. "fake"는 내 PC에서 돈 없이 화면을 볼 때만 */
  ORDERS?: string;
  /** 한국어 결제를 맡는 곳을 시험에서만 바꾼다("toss"). 실제 값은 src/lib/plans.ts의 KO_PAY */
  KO_PAY?: string;
  /** 토스페이먼츠: CLIENT_KEY는 화면에 나가는 공개 값, SECRET_KEY는 비밀값 */
  TOSS_CLIENT_KEY?: string;
  TOSS_SECRET_KEY?: string;
  /** Polar: 앞의 둘은 비밀값, 상품 번호 셋은 공개해도 되는 값 */
  POLAR_ACCESS_TOKEN?: string;
  POLAR_WEBHOOK_SECRET?: string;
  POLAR_PRODUCT_BASIC?: string;
  POLAR_PRODUCT_STANDARD?: string;
  POLAR_PRODUCT_DEEP?: string;
  /** "1"이면 Polar의 시험 환경(sandbox)으로 결제해 본다. 내 PC에서만 듣는다. 시험 환경은 계정, 토큰, 상품 번호가 따로다 */
  POLAR_SANDBOX?: string;
  /** 메일 보내기(Cloudflare Email Sending). 보내는 도메인을 연결한 뒤 wrangler.toml에 넣는다 */
  EMAIL?: import("./lib/mail").MailBinding;
  /** Google 읽기를 서버가 이어서 하는 장치(Durable Object, src/lib/search-reader.ts). 링크마다 하나 */
  SEARCH_READER?: DurableObjectNamespace;
  /** 사람 확인(Cloudflare Turnstile). SITE_KEY는 화면에 나가는 공개 값, SECRET_KEY는 비밀값 */
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  /** Workers AI(자동 검수 2단). 배포 전 wrangler.toml에 [ai] binding = "AI"를 넣는다. 없으면 코드 검사만 한다 */
  AI?: import("./lib/review").AiBinding;
  /** 한 곳에서 너무 많이 가져가면 늦추기(src/lib/rate-limit.ts). 배포 설정에만 넣는다(내 PC·시험에서는 없음) */
  RL_API?: RateLimit;
  RL_PAGE?: RateLimit;
}
