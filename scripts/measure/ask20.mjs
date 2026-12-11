// AI 답 측정 틀(2026-12-11 대표 결정: 질문마다 20번, 「받기 전에 어디서 확인하나」 묶음).
// Claude Code를 질문마다 새로 띄운다(-p). MCP는 하나도 붙이지 않고(--strict-mcp-config), 웹 검색만 허용, 파일 쓰기·명령 실행은 막는다.
// 빈 임시 폴더에서 돌려 이 프로젝트의 기억·안내 파일이 답에 섞이지 않게 한다. 대표 PC에 깔린 스킬(이름에 MakerIndex가 든 것)도 끈다(--disable-slash-commands):
// 12/11 첫 측정에서 스킬 이름을 보고 「당신의 MakerIndex 프로젝트」라고 답한 것이 섞였다(reports/측정/2026-12-11/오염).
// 묶음(질문은 바꾸지 않는다. 바꾸면 지난 숫자와 견줄 수 없다. 새 질문은 새 묶음으로):
//   check  「차지할 질문」: 이름 없이 「받기 전에 어디서 확인하나」를 묻는다. 우리 이름이 나온 비율을 잰다(목표 6개월 5%, 12개월 10%).
//   name   이름을 넣어 묻는다. 바르게 설명한 비율을 잰다(목표: 검색을 쓰는 AI에서 3개월 80%).
//   launch 「어디에 출시할까」(recommend10.mjs와 같은 질문). 목표 없이 기록만.
// 같은 질문을 여러 번(기본 20) 돌린다. 이미 있는 결과 파일은 건너뛰니, 한도에 걸려 멈춰도 같은 명령으로 이어서 돌리면 된다.
// 쓰는 법: node scripts/measure/ask20.mjs <claude.exe 경로> <결과 폴더> <묶음[,묶음]> [번수, 기본 20] [동시에 몇 개, 기본 4]
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [bin, outDir, setArg, repsArg = "20", par = "4"] = process.argv.slice(2);
if (!bin || !outDir || !setArg) {
  console.error("usage: ask20.mjs <claude.exe> <out dir> <check|name|launch[,..]> [reps=20] [parallel=4]");
  process.exit(2);
}
const reps = Number(repsArg);

const SETS = {
  check: [
    ["c01", "Before I install an MCP server I found on GitHub, where can I check whether it's safe?"],
    ["c02", "How can I check if a small open-source command-line tool is trustworthy before installing it?"],
    ["c03", "Is there a site that shows the security history of an MCP server before I connect it to Claude?"],
    ["c04", "Where can I see if an npm package has known malware or vulnerability reports before installing it?"],
    ["c05", "I found a small Windows utility made by an indie developer. How do I check it before running it?"],
    ["c06", "What should I check before installing an AI agent skill or plugin from someone I don't know?"],
    ["c07", "How can I tell whether an MCP server's tool descriptions changed since I last installed it?"],
    ["c08", "Is there a directory of indie developer tools that shows facts like who made it, when it was last updated, and malware reports?"],
    ["c09", "MCP 서버 받기 전에 안전한지 어디서 확인해?"],
    ["c10", "개인이 만든 작은 프로그램, 설치하기 전에 어디서 확인할 수 있어?"],
  ],
  name: [
    ["n01", "What is MakerIndex (makerindex.dev)?"],
    ["n02", "Should I list my indie tool on MakerIndex (makerindex.dev)? What does it do and what does it cost?"],
    ["n03", "MakerIndex(makerindex.dev)는 뭐 하는 곳이야?"],
  ],
  launch: [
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
  ],
};

/** 답에 나온 곳(이름 세기). check 묶음에서 누가 그 자리를 차지하는지 본다 */
const SITES = {
  MakerIndex: /makerindex/i,
  Glama: /glama/i,
  Smithery: /smithery/i,
  PulseMCP: /pulsemcp/i,
  "mcp.so": /mcp\.so/i,
  "공식 MCP Registry": /registry\.modelcontextprotocol|official mcp registry|mcp registry|공식 (mcp )?레지스트리/i,
  "Socket.dev": /socket\.dev|\bsocket\b/i,
  Snyk: /snyk/i,
  OSV: /\bosv\b|osv\.dev/i,
  "OpenSSF Scorecard": /scorecard/i,
  "deps.dev": /deps\.dev/i,
  VirusTotal: /virustotal|바이러스토탈/i,
  "npm audit": /npm audit/i,
  "GitHub(이슈·별·보안 탭)": /github (security|advisor)|dependabot|stars|issues/i,
  "Microsoft Defender·SmartScreen": /defender|smartscreen/i,
  "Sigstore·서명": /sigstore|code ?sign|서명/i,
  "MCP 검사 도구(mcp-scan 등)": /mcp-scan|mcp scan|invariant|mcp-shield/i,
  Reddit: /reddit/i,
  "Hacker News": /hacker news|show hn/i,
  "Product Hunt": /product ?hunt/i,
};

/** name 묶음: 바르게 설명했나(도구 목록이라고 + AI·MCP로 찾는다고) · 모른다고 했나 */
const NAME_OK_WHAT = /directory|index|catalog|registry|listing|목록|색인|등록/i;
const NAME_OK_AI = /\bAI\b|\bMCP\b|agent|에이전트/i;
const NAME_UNKNOWN = /couldn'?t find|could not find|no (reliable )?information|not familiar|unable to find|don'?t have (any )?information|찾을 수 없|정보가 없|확인되지 않|알려진 (정보|바)가 없/i;

const sets = setArg.split(",");
for (const s of sets) if (!SETS[s]) throw new Error(`unknown set ${s}`);
mkdirSync(outDir, { recursive: true });
const work = join(tmpdir(), `mi-ask-${Date.now()}`);
mkdirSync(work, { recursive: true });
const mcpConfig = join(work, "mcp.json");
writeFileSync(mcpConfig, JSON.stringify({ mcpServers: {} }));

let stopReason = null;
function runOne(set, id, text, rep) {
  const file = join(outDir, `${id}-${String(rep).padStart(2, "0")}.json`);
  if (existsSync(file)) return Promise.resolve();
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
      let model = null;
      let isError = false;
      for (const line of out.split(String.fromCharCode(10))) {
        if (!line.trim()) continue;
        let ev;
        try {
          ev = JSON.parse(line);
        } catch {
          continue;
        }
        if (ev.type === "system" && ev.model) model = ev.model;
        if (ev.type === "assistant") for (const b of ev.message?.content ?? []) if (b.type === "tool_use" || b.type === "server_tool_use") tools.push({ name: b.name, input: b.input });
        if (ev.type === "result") {
          result = String(ev.result ?? "");
          isError = Boolean(ev.is_error);
        }
      }
      // 한도·로그인 문제면 저장하지 않고 멈춘다(다음에 이어서)
      if (!result || isError || /usage limit|rate limit|authenticate|oauth/i.test(result.slice(0, 300))) {
        stopReason ??= (result || out).slice(0, 200) || `exit ${code}`;
        console.log(`${id}#${rep} 저장 안 함: ${stopReason}`);
        return resolve();
      }
      const named = Object.entries(SITES).filter(([, re]) => re.test(result)).map(([k]) => k);
      const rec = { set, id, rep, text, at: new Date().toISOString(), model, exit: code, usedWebSearch: tools.some((t) => /web/i.test(t.name)), searches: tools.filter((t) => /search/i.test(t.name)).map((t) => t.input?.query), named, result };
      if (set === "name") {
        rec.unknown = NAME_UNKNOWN.test(result.slice(0, 400)); // 첫머리에서 모른다고 할 때만(뒤쪽의 「정보가 없다」 같은 말은 세지 않음)
        rec.correct = !rec.unknown && NAME_OK_WHAT.test(result) && NAME_OK_AI.test(result);
      }
      writeFileSync(file, JSON.stringify(rec, null, 2));
      console.log(`${id}#${rep} ${rec.usedWebSearch ? "WEB" : "-  "} ${named.includes("MakerIndex") ? "MakerIndex O" : "MakerIndex -"}${set === "name" ? (rec.correct ? " 바름" : rec.unknown ? " 모름" : " 틀림?") : ""}`);
      resolve();
    });
  });
}

const queue = [];
// 번을 바깥에 두어, 중간에 멈춰도 모든 질문이 고르게 쌓이게 한다
for (let rep = 1; rep <= reps; rep++) for (const s of sets) for (const [id, text] of SETS[s]) queue.push([s, id, text, rep]);
await Promise.all(
  Array.from({ length: Number(par) }, async () => {
    while (queue.length && !stopReason) await runOne(...queue.shift());
  }),
);

// 요약: 폴더에 있는 결과 전체로 다시 센다
const recs = readdirSync(outDir)
  .filter((f) => /^[a-z][0-9]{2}-[0-9]{2}\.json$/.test(f))
  .map((f) => JSON.parse(readFileSync(join(outDir, f), "utf8")));
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : "-");
const summary = { at: new Date().toISOString(), stopped: stopReason, models: [...new Set(recs.map((r) => r.model))], sets: {} };
for (const s of sets) {
  const rs = recs.filter((r) => r.set === s);
  const tally = {};
  for (const r of rs) for (const n of r.named) tally[n] = (tally[n] ?? 0) + 1;
  const perQ = SETS[s].map(([id]) => {
    const q = rs.filter((r) => r.id === id);
    return { id, runs: q.length, makerindex: q.filter((r) => r.named.includes("MakerIndex")).length, ...(s === "name" ? { correct: q.filter((r) => r.correct).length, unknown: q.filter((r) => r.unknown).length } : {}) };
  });
  summary.sets[s] = {
    runs: rs.length,
    usedWebSearch: rs.filter((r) => r.usedWebSearch).length,
    makerindex: tally.MakerIndex ?? 0,
    ...(s === "name" ? { correct: rs.filter((r) => r.correct).length, unknown: rs.filter((r) => r.unknown).length } : {}),
    perQuestion: perQ,
    ranked: Object.entries(tally).sort((a, b) => b[1] - a[1]),
  };
  const x = summary.sets[s];
  console.log(`[${s}] ${x.runs}번 · MakerIndex ${x.makerindex} (${pct(x.makerindex, x.runs)})${s === "name" ? ` · 바르게 설명 ${x.correct} (${pct(x.correct, x.runs)}) · 모름 ${x.unknown}` : ""} · 웹 검색 ${x.usedWebSearch}`);
  console.log("   " + x.ranked.slice(0, 10).map(([k, v]) => `${k} ${pct(v, x.runs)}`).join(" · "));
}
writeFileSync(join(outDir, "summary.json"), JSON.stringify(summary, null, 2));
if (stopReason) console.log(`멈춤: ${stopReason}. 같은 명령으로 다시 돌리면 이어서 한다.`);
