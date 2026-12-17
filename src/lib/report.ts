// 고객용 리포트(할 일 59)의 자료 모양. 조사 프로그램(scripts/measure/audit/report.mjs)이 만들고, 화면(src/views/v2/report-main.ts)이 그대로 그린다.
// 화면에서 숫자를 다시 세지 않는다. 비용, 상한, 점수 계산 방법은 이 자료에 넣지 않는다(고객에게 가는 파일이다).
import type { Lang } from "../i18n";

export type AiName = "ChatGPT" | "Claude" | "Gemini";
export const AI_NAMES: AiName[] = ["ChatGPT", "Claude", "Gemini"];
export type Mode = "web" | "memory";
export type Tier = "light" | "mid" | "top";
/** pct와 margin이 null이면 잴 답이 없던 것 */
export type Rate = { n: number; hit: number; pct: number | null; margin: number | null };
export type Hits = { ai: AiName; mode: Mode; n: number; hit: number };
export type Told = "yes" | "no" | "unknown";

/** 「참고」 한 줄의 글(views/v2/notes.ts). title·short: 제목과 짧은 의견, how: 「넣으면」처럼 얻는 것과 잃는 것 앞에 붙는 말, keep·change: 그대로 둘 때와 바꿀 때, act: 「넣으세요」, ask: 바꾸기로 했을 때 AI에게 줄 문장 */
/** saw: 확인한 것이 점검 목록의 글과 다를 때만. more: 세 번째 기준 [이름, 글](「계속 막으려면」) */
export type ItemNote = { title: string; short: string; how: string; gain: string[]; lose: string[]; keep: string; act: string; change: string; ask: string; saw?: string; more?: [string, string] };
/** area scrape: 수집 로봇 점검(12/17부터, 예전 리포트에는 없음). state info: 잘못은 아니지만 알아 둘 것(12/17부터 페이지·보안에도). note: 그때의 득실 글(예전 리포트에는 없음). na에 fix가 있으면 사이트 주인이 직접 확인할 일. owner: 소유자 확인과 동의 뒤에만 본 것. mirror: 보안 점검의 같은 결과를 함께 보임(고칠 일은 보안 쪽) */
export type ReportItem = { key: string; area: "page" | "security" | "scrape"; state: "ok" | "no" | "na" | "info"; name: string; saw: string; fix?: { todo: string; why: string; ask: string; who: "ai" | "self" }; note?: ItemNote; owner?: boolean; mirror?: "files" | "keys" };
/** has: 그 페이지에 내 서비스 이름이 있나(열어서 확인한 것만 yes·no) */
export type ReportSource = { url: string; title: string; host: string; mine: boolean; rival?: string; answers: number; has: Told; kind?: string };
/** from: 근거가 되는 리포트 안의 자리(id) */
export type ReportTask = { key: string; area: "read" | "search" | "mention" | "facts" | "security" | "scrape"; who: "ai" | "self" | "time"; todo: string; why: string; how?: string; ask?: string; from: string };

export interface ReportData {
  v: 1;
  id: string;
  lang: Lang;
  plan: "basic" | "standard" | "deep";
  service: { name: string; aliases: string[]; host: string; about?: string };
  /** 고객이 알려 준 처음 연 때(orders.launched: "YYYY-MM" · "YYYY" · "old"). 고르지 않았으면 없다. 읽을 때는 lib/learned.ts의 launchSpan */
  launched?: string;
  from: string;
  to: string;
  answers: number;
  planned: number;
  /** 모델마다 질문 하나에 물은 횟수. mem: 이름 없이 검색하지 않고 물은 답에서 내 서비스가 나온 수(12/16부터, 「AI 학습 마감」 장) */
  models: { id: string; ai: AiName; tier: Tier | null; web: number; memory: number; mem?: { n: number; hit: number } }[];
  ways: (Rate & { ai: AiName; mode: Mode })[];
  /** 웹을 검색한 답에서 센 것. 많이 나온 순서 */
  compare: (Rate & { name: string; me: boolean; by: { ai: AiName; n: number; hit: number }[] })[];
  tiers: { tier: Tier; web: Rate; memory: Rate }[];
  questions: { id: string; text: string; named: boolean; label?: string; answers: number; ways: Hits[] }[];
  /** 함께 봐야 하는 질문 묶음(사람이 정함) */
  groups: { title: string; questions: string[]; why: string; task?: string }[];
  /** AI가 대신 말한 이름. 이름 없이 물어 웹을 검색한 답에서 센다 */
  others: { name: string; what?: string; n: number }[];
  sources: { cites: number; pages: number; mine: number; rivals: number; from: AiName[]; top: ReportSource[]; /** 내 사이트가 검색 결과에 나온 답과 웹을 검색한 답 전체 */ seen: { n: number; of: number } };
  /** AI의 검색에 내 사이트가 있나. rivals는 같은 방법으로 확인한 비교 서비스 */
  searches: { ai: AiName; result: "in" | "out" | "unsure" | "none"; pages: number; rivals: { name: string; pages: number }[] }[];
  site: { at: string; items: ReportItem[] } | null;
  /** 고객이 연결했을 때만. of가 없으면 전체 페이지 수를 모르는 것 */
  engines: { google: { n: number; of: number; at: string } | null; bing: { n: number; of?: number; at: string } | null };
  /** 검색 엔진에 이미 등록했는지 고객에게 물은 답. brave는 Brave 검색에 주소를 보냈는지(12/16에 더해서 그 전 리포트에는 없다) */
  told: { google: Told; bing: Told; brave?: Told };
  /** 고객이 준 방문 기록. 받지 않았으면 null */
  bots: { from: string; to: string; rows: { name: string; n: number }[] } | null;
  /** 이름을 넣어 물은 답을 사람이 읽고 나눈 것. 하지 않았으면 null */
  naming: { questions: string[]; right: number; wrong: number; unknown: number; by: { ai: AiName; mode: Mode; right: number; wrong: number; unknown: number }[]; fixes: { said: string; fact: string; n: number }[] } | null;
  tasks: ReportTask[];
  /** Gemini 앱에서 직접 물어볼 질문 */
  tries: string[];
  /** 본문에 그대로 싣는 답 몇 개 */
  samples: (ReportAnswer & { q: string; say?: string })[];
}

/** 답 하나. run은 그 모델에게 물은 몇 번째인지 */
/** names: 그 답에 함께 나온 비교 서비스(12/16부터, 할 일 66). 예전 리포트에는 없다 */
export type ReportAnswer = { ai: AiName; model: string; mode: Mode; searched: boolean; run: number; of: number; hit: boolean; text: string; sources: string[]; cut?: boolean; names?: string[] };
/** 질문 하나의 답 전부. 보관할 때 질문마다 따로 둔다 */
export type ReportAnswers = { q: string; answers: ReportAnswer[] };

export const openOf = (d: ReportData) => d.questions.filter((q) => !q.named);
export const add = (xs: { n: number; hit: number }[]) => xs.reduce((a, x) => ({ n: a.n + x.n, hit: a.hit + x.hit }), { n: 0, hit: 0 });
export const webOf = (q: { ways: Hits[] }) => add(q.ways.filter((w) => w.mode === "web"));
export const meOf = (d: ReportData) => d.compare.find((c) => c.me)!;
