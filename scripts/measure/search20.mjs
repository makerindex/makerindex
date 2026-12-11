// 「찾으면 나오는가」 고정 질문 20개(2026-12-11 서비스 점검 6장 「이번 주」 2번).
// 사람들이 AI에게 흔히 묻는 질문 20개를 실제 사이트 API로 찾아, 결과가 있는지와 위 3개 안에 맞는 도구가 있는지를 센다.
// 질문과 맞는 낱말은 바꾸지 않는다(바꾸면 지난 숫자와 견줄 수 없다). 새 질문이 필요하면 따로 묶음을 만든다.
// 자체 점검 표시를 달아 운영 숫자(사용 기록)에는 섞이지 않는다.
// 쓰는 법: node scripts/measure/search20.mjs [기본 주소]   (기본 https://makerindex.dev)
const BASE = process.argv[2] ?? "https://makerindex.dev";
const QUESTIONS = [
  ["invoice generator for freelancers", /invoic|billing/],
  ["screenshot tool", /screenshot|screen capture|screen recording/],
  ["pdf to markdown", /pdf/],
  ["habit tracker app", /habit/],
  ["time tracking", /time.?track|timesheet|pomodoro/],
  ["postgres mcp server", /postgres|sql|database/],
  ["browser automation", /browser|playwright|puppeteer/],
  ["note taking app", /note/],
  ["image background remover", /background|image edit/],
  ["uptime monitoring", /uptime|monitor/],
  ["email newsletter tool", /newsletter|email/],
  ["video subtitle generator", /subtitle|caption|transcri/],
  ["github pr review bot", /pull request|code review|pr review/],
  ["korean spell checker", /spell|grammar|korean/],
  ["resume builder", /resume|cv\b/],
  ["expense tracker", /expense|budget|finance/],
  ["text to speech", /speech|tts|voice/],
  ["web scraper", /scrap|crawl/],
  ["calendar scheduling", /calendar|schedul/],
  ["password manager", /password|secret/],
];
const headers = { "x-makerindex-selftest": "1", "user-agent": "makerindex-selftest search20" };
let any = 0;
let hit = 0;
const lines = [];
for (const [q, want] of QUESTIONS) {
  const res = await fetch(`${BASE}/api/v1/tools?limit=3&q=${encodeURIComponent(q)}`, { headers });
  const j = await res.json();
  const top = j.tools ?? [];
  const good = top.some((t) => want.test(`${t.name} ${t.tagline}`.toLowerCase()));
  if (top.length) any++;
  if (good) hit++;
  lines.push(`${good ? "O" : top.length ? "x" : "-"} ${q.padEnd(34)} ${String(j.total ?? 0).padStart(3)}  ${top.map((t) => t.name).join(" | ")}`);
}
console.log(lines.join(String.fromCharCode(10)));
console.log(`${new Date().toISOString().slice(0, 10)}  결과 있음 ${any}/${QUESTIONS.length} · 위 3개 안에 맞는 도구 ${hit}/${QUESTIONS.length}   (O 맞음, x 결과는 있으나 안 맞음, - 결과 없음)`);
