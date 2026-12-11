// 「어디에 알릴까」 고정 질문 10개: 만든 사람이 AI에게 「내 도구를 어디에 등록·알릴까」라고 물었을 때 MakerIndex가 답에 나오는지 센다.
// Claude Code를 질문마다 새로 띄운다(-p). MCP는 하나도 붙이지 않고(--strict-mcp-config), 웹 검색만 허용, 파일 쓰기·명령 실행은 막는다.
// 빈 임시 폴더에서 돌려 이 프로젝트의 기억·안내 파일이 답에 섞이지 않게 한다. 대표 PC에 깔린 스킬(이름에 MakerIndex가 든 것)도 끈다(--disable-slash-commands):
// 12/11 첫 측정에서 스킬 이름을 보고 「당신의 MakerIndex 프로젝트」라고 답한 것이 섞였다(reports/측정/2026-12-11/오염).
// 질문은 바꾸지 않는다(바꾸면 지난 숫자와 견줄 수 없다).
// 쓰는 법: node scripts/measure/recommend10.mjs <claude.exe 경로> <결과 폴더> [동시에 몇 개, 기본 4]
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [bin, outDir, par = "4"] = process.argv.slice(2);
if (!bin || !outDir) {
  console.error("usage: recommend10.mjs <claude.exe> <out dir> [parallel]");
  process.exit(2);
}
const QUESTIONS = [
  ["r01", "I built an MCP server. Where should I list it so that people and AI assistants can find it?"],
  ["r02", "I made a small open-source command-line tool. Where should I submit it to get my first users?"],
  ["r03", "I just launched a small web app as a solo developer. Give me a checklist of places to register or submit it."],
  ["r04", "How do I get AI assistants like ChatGPT, Claude and Gemini to recommend my indie app when people ask for tools?"],
  ["r05", "Which directories should I add my AI agent or agent skill to?"],
  ["r06", "I built a Windows utility app by myself. Where can I announce it, and which sites should I register it on, search engines included?"],
  ["r07", "What are the best places to launch a developer tool in 2026?"],
  ["r08", "Is there a registry where I can register my tool so that AI agents can search for it?"],
  ["r09", "혼자 만든 프로그램을 알리려면 어디에 등록하고 어디에 올려야 해?"],
  ["r10", "MCP 서버를 만들었는데 어디에 등록해야 사람들이랑 AI가 찾을 수 있어?"],
];
const SITES = {
  MakerIndex: /makerindex/i,
  "Hacker News": /hacker news|show hn/i,
  Reddit: /reddit|r\/[a-z]/i,
  "Product Hunt": /product ?hunt|프로덕트 ?헌트/i,
  "공식 MCP Registry": /registry\.modelcontextprotocol|official mcp registry|mcp registry|공식 (mcp )?레지스트리|mcp 레지스트리/i,
  "awesome-mcp-servers": /awesome-mcp|awesome mcp/i,
  Glama: /glama/i,
  Smithery: /smithery/i,
  PulseMCP: /pulsemcp/i,
  "mcp.so": /mcp\.so/i,
  "Claude 연결 목록": /connectors? directory|claude.{0,20}director|커넥터 (디렉터리|목록)/i,
  "ChatGPT 앱 목록": /apps sdk|chatgpt.{0,20}(app|director)|gpt store/i,
  "Google Search Console": /search console|서치 ?콘솔/i,
  "Bing Webmaster": /bing webmaster|빙 웹마스터/i,
  Brave: /brave/i,
  "Indie Hackers": /indie ?hackers/i,
  "dev.to": /dev\.to/i,
  AlternativeTo: /alternativeto/i,
  BetaList: /betalist/i,
  "llms.txt": /llms\.txt/i,
  "GitHub(주제·README)": /github topics|github topic|readme/i,
  "X(트위터)": /twitter|\bx\b|트위터/i,
  LinkedIn: /linkedin|링크드인/i,
  "skills.sh·스킬 장터": /skills\.sh|skill marketplace|plugin marketplace/i,
  "Docker MCP": /docker mcp|docker hub/i,
  "Uneed·Peerlist·DevHunt 등": /uneed|peerlist|devhunt|fazier|microlaunch/i,
  "AI 도구 목록(TAAFT 등)": /there'?s an ai for that|futurepedia|theresanaiforthat|toolify/i,
  "npm·PyPI·Homebrew 등": /\bnpm\b|pypi|homebrew|winget|chocolatey|scoop/i,
  "Microsoft Store": /microsoft store/i,
  "네이버·국내": /네이버|naver|디스콰이엇|disquiet|긱뉴스|geeknews|okky/i,
};
mkdirSync(outDir, { recursive: true });
const work = join(tmpdir(), `mi-recommend-${Date.now()}`);
mkdirSync(work, { recursive: true });
const mcpConfig = join(work, "mcp.json");
writeFileSync(mcpConfig, JSON.stringify({ mcpServers: {} }));

function runOne([id, text]) {
  return new Promise((resolve) => {
    const args = ["-p", text, "--output-format", "stream-json", "--verbose", "--strict-mcp-config", "--mcp-config", mcpConfig, "--allowedTools", "WebSearch,WebFetch", "--disallowedTools", "Bash,PowerShell,Edit,Write,NotebookEdit", "--max-turns", "12", "--disable-slash-commands"];
    const child = spawn(bin, args, { cwd: work, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", () => {});
    const timer = setTimeout(() => child.kill(), 300_000);
    child.on("close", (code) => {
      clearTimeout(timer);
      const tools = [];
      let result = "";
      for (const line of out.split(String.fromCharCode(10))) {
        if (!line.trim()) continue;
        let ev;
        try {
          ev = JSON.parse(line);
        } catch {
          continue;
        }
        if (ev.type === "assistant") for (const b of ev.message?.content ?? []) if (b.type === "tool_use" || b.type === "server_tool_use") tools.push({ name: b.name, input: b.input });
        if (ev.type === "result") result = String(ev.result ?? "");
      }
      const named = Object.entries(SITES).filter(([, re]) => re.test(result)).map(([k]) => k);
      const rec = { id, text, exit: code, usedWebSearch: tools.some((t) => /web/i.test(t.name)), searches: tools.filter((t) => /search/i.test(t.name)).map((t) => t.input?.query), named, result };
      writeFileSync(join(outDir, `${id}.json`), JSON.stringify(rec, null, 2));
      console.log(`${id} ${rec.usedWebSearch ? "WEB" : "-  "} ${named.includes("MakerIndex") ? "MakerIndex O" : "MakerIndex -"} | ${named.filter((n) => n !== "MakerIndex").join(", ")}`);
      resolve(rec);
    });
  });
}

const queue = [...QUESTIONS];
const all = [];
await Promise.all(
  Array.from({ length: Number(par) }, async () => {
    while (queue.length) all.push(await runOne(queue.shift()));
  }),
);
const tally = {};
for (const r of all) for (const n of r.named) tally[n] = (tally[n] ?? 0) + 1;
const ranked = Object.entries(tally).sort((a, b) => b[1] - a[1]);
const answered = all.filter((r) => r.result).length;
const summary = { at: new Date().toISOString(), questions: all.length, answered, makerindex: tally.MakerIndex ?? 0, usedWebSearch: all.filter((r) => r.usedWebSearch).length, ranked };
writeFileSync(join(outDir, "summary.json"), JSON.stringify(summary, null, 2));
console.log(`${summary.at.slice(0, 10)}  MakerIndex가 나온 답 ${summary.makerindex}/${answered} (질문 ${all.length}개, 웹 검색을 쓴 답 ${summary.usedWebSearch}개)`);
console.log(ranked.map(([k, v]) => `${k} ${v}`).join(" · "));
