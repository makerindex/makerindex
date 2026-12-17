// 페이지별 공유 그림(1200×630)을 만든다. 링크를 메신저나 SNS에 붙였을 때 나오는 그림이다.
// 쓰는 법: node scripts/share-images.mjs <저장할 폴더>  (글자 모양을 사이트와 같게 하려고 Edge로 찍는다. Windows에서만)
// 글은 각 페이지의 제목과 같다(요금만 가격을 빼고 「한 번 결제하고」로). 가격과 실제 숫자는 넣지 않는다(바뀌면 그림을 다시 만들어야 해서).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

const out = process.argv[2];
if (!out) { console.error("쓰는 법: node scripts/share-images.mjs <저장할 폴더>"); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
const mark = fs.readFileSync("design/brand/Squares-Next-E-header.svg", "utf8");
const tick = `<svg viewBox="0 0 24 24" class="t"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#0b111c" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ok = (s) => `<div class="row"><i class="ok">${tick}</i>${s}</div>`;

/** 이름: { ko·en: [작은 글, 제목(<em>은 민트색), 오른쪽 그림] } */
const PAGES = {
  home: (l) => [null, l("고객이 AI에게 물을 때<br><em>내 서비스도<br>추천받을 수 있게</em>", "When customers ask AI,<br><em>give it a reason<br>to pick you</em>"),
    `<div class="say">${l("회비 관리에 쓸 만한 앱을 추천해 줘", "Recommend an app to track club dues")}</div><div class="card"><div class="line"><b>1</b><u style="width:76%"></u></div><div class="line"><b>2</b><u style="width:58%"></u></div><div class="line mine"><b>3</b>${l("내 서비스", "Your product")}<s>?</s></div></div>`],
  check: (l) => [l("무료 점검", "Free check"), l("AI가 내 페이지를<br><em>읽을 수 있나요?</em>", "Can AI<br><em>read your page?</em>"),
    `<div class="card">${[l("페이지가 열리나요?", "Does the page open?"), l("AI 로봇을 허용하나요?", "Are AI crawlers allowed?"), l("글이 바로 보이나요?", "Is the text visible?"), l("보안 설정이 되어 있나요?", "Is security set up?")].map(ok).join("")}</div>`],
  audit: (l) => [l("AI 추천 조사", "AI recommendation report"), l("AI에게 추천받고 싶다면<br><em>무엇부터 고칠지</em><br>찾아 드려요", "Want AI to recommend you?<br><em>Find out what<br>to fix first</em>"),
    `<div class="card">${[[l("질문 1", "Question 1"), 5], [l("질문 2", "Question 2"), 2], [l("질문 3", "Question 3"), 0], [l("질문 4", "Question 4"), 3]].map(([n, k]) => `<div class="row"><span class="q">${n}</span><span class="dots">${[0, 1, 2, 3, 4].map((i) => `<i${i < k ? ` class="on"` : ""}></i>`).join("")}</span></div>`).join("")}</div>`],
  sample: (l) => [l("샘플 리포트 · 가상 서비스", "Sample report · made-up product"), l("조사 결과를<br><em>처음부터 끝까지</em>", "The whole result,<br><em>start to finish</em>"),
    `<div class="card ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="46" fill="none" stroke="#253448" stroke-width="13"/><circle cx="60" cy="60" r="46" fill="none" stroke="#56e6c0" stroke-width="13" stroke-linecap="round" stroke-dasharray="58 231" transform="rotate(-90 60 60)"/></svg><div class="rows">${[l("질문별 결과", "Results by question"), l("함께 나온 서비스", "Who else came up"), l("먼저 고칠 것", "What to fix first")].map((s) => `<p>${s}</p>`).join("")}</div></div>`],
  pricing: (l) => [l("요금", "Pricing"), l("한 번 결제하고 찾는<br><em>AI에게 추천받을 길</em>", "Pay once, see what to fix<br><em>so AI can recommend you</em>"),
    `<div class="card steps">${[l("추천받기 위해 할 일", "Your to-do list"), l("그대로 붙여 넣을 문장", "Messages to paste"), l("내 서비스가 빠지는 질문", "Where you're left out")].map(ok).join("")}</div>`],
  tools: (l) => [l("소프트웨어 찾기", "Find tools"), l("필요한 소프트웨어를<br><em>찾아보세요</em>", "Find the right<br><em>tool for the job</em>"),
    `<div class="find"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="#56e6c0" stroke-width="2.4"/><path d="M15.5 15.5L21 21" stroke="#56e6c0" stroke-width="2.4" stroke-linecap="round"/></svg>${l("사진 배경 지우기", "remove photo background")}</div><div class="card">${[70, 54, 62].map((w) => `<div class="tool"><i></i><span><u style="width:${w}%"></u><u class="thin" style="width:${w + 22}%"></u></span></div>`).join("")}</div>`],
  research: (l) => [l("연구", "Research"), l("AI가 무엇을 읽고 추천하는지<br><em>직접 측정해요</em>", "What AI reads and recommends,<br><em>measured first-hand</em>"),
    `<div class="card chart">${[34, 52, 46, 70, 62, 88].map((h, i) => `<i${i === 5 ? ` class="on"` : ""} style="height:${h}%"></i>`).join("")}</div>`],
};
const CSS = `*{box-sizing:border-box;margin:0}html,body{background:#0b111c}body{width:1200px;height:630px;overflow:hidden;position:relative;color:#f1f5fc;font-family:Inter,"Noto Sans KR","Malgun Gothic",Arial,sans-serif;word-break:keep-all;background:radial-gradient(720px 520px at 92% 30%,#15413a 0,transparent 70%),#0b111c}
.b{position:absolute;left:72px;top:56px;display:inline-flex;align-items:center;font:800 44px/1 Inter,"Segoe UI",Arial,sans-serif;letter-spacing:-.05em}.b>svg{width:1.25em;height:1.25em;margin:0 .19em 0 -.156em;position:relative;top:.035em}.b span{color:#56e6c0}.b sup{font-size:.3em;position:relative;top:-.55em;margin-left:.12em;letter-spacing:0;line-height:0;vertical-align:baseline}
.l{position:absolute;left:72px;top:0;bottom:0;width:640px;display:flex;flex-direction:column;justify-content:center;padding-top:62px}.k{font-size:29px;font-weight:700;color:#9bf4d9;margin-bottom:22px;letter-spacing:-.01em}h1{font-size:64px;line-height:1.24;font-weight:800;letter-spacing:-.045em;white-space:nowrap}h1 em{font-style:normal;color:#56e6c0}
.r{position:absolute;right:72px;top:0;bottom:0;width:396px;display:flex;flex-direction:column;justify-content:center;gap:20px;padding-top:40px;font-size:25px;font-weight:650;letter-spacing:-.02em}
.card{background:#121d2c;border:1.5px solid #31435c;border-radius:24px;padding:26px 28px;display:grid;gap:20px;box-shadow:0 24px 60px rgba(0,0,0,.35)}.row{display:flex;align-items:center;gap:16px}.ok,.n{flex:none;width:36px;height:36px;border-radius:50%;background:#56e6c0;display:grid;place-items:center;color:#0b111c;font-style:normal;font-weight:800;font-size:20px}.t{width:23px;height:23px}
.say{align-self:flex-end;background:#1c3a3a;border:1.5px solid #2f6a61;border-radius:22px 22px 6px 22px;padding:17px 22px;font-size:22px;line-height:1.4}.line{display:flex;align-items:center;gap:16px;height:46px}.line b{color:#8ea3c0;width:20px}u{display:block;height:15px;border-radius:8px;background:#34475f}.line.mine{height:58px;margin:0 -12px;padding:0 12px;border:2px dashed #56e6c0;border-radius:14px;color:#9bf4d9}.line.mine b{color:#56e6c0}.line.mine s{margin-left:auto;text-decoration:none;font-size:32px;font-weight:800;color:#56e6c0}
.q{flex:1;color:#c5d1e1}.dots{display:flex;gap:7px}.dots i{width:25px;height:32px;border-radius:6px;background:#2a3a50}.dots i.on{background:#56e6c0}
.ring{grid-template-columns:150px 1fr;align-items:center;gap:24px;padding:30px 24px}.ring svg{width:150px}.rows{display:grid;gap:18px;font-size:22px}.rows p{border-bottom:1.5px solid #2b3a50;padding-bottom:14px}.rows p:last-child{border:0;padding:0}
.steps{gap:24px}.find{display:flex;align-items:center;gap:14px;height:68px;border:2px solid #56e6c0;border-radius:18px;background:#0e1724;padding:0 22px;font-size:24px}.find svg{width:30px;flex:none}.tool{display:flex;gap:18px;align-items:center}.tool i{flex:none;width:52px;height:52px;border-radius:14px;background:#1f4d47}.tool span{flex:1;display:grid;gap:11px}.thin{height:10px;background:#263548}
.chart{height:300px;display:flex;align-items:flex-end;gap:17px}.chart i{flex:1;border-radius:9px 9px 3px 3px;background:#34475f}.chart i.on{background:#56e6c0}`;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mi-share-"));
for (const [name, make] of Object.entries(PAGES))
  for (const lang of ["ko", "en"]) {
    const [k, h, art] = make((ko, en) => (lang === "ko" ? ko : en));
    const page = path.join(dir, `${name}-${lang}.html`), shot = path.join(dir, `${name}-${lang}.png`);
    fs.writeFileSync(page, `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>${CSS}</style><body><div class="b">${mark}Maker<span>Index</span><sup>™</sup></div><div class="l">${k ? `<p class="k">${k}</p>` : ""}<h1>${h}</h1></div><div class="r">${art}</div><script>/* 제목이 오른쪽 그림과 닿지 않게 줄인다 */const h=document.querySelector("h1");h.style.width="max-content";let s=64;while(h.offsetWidth>615&&s>30)h.style.fontSize=--s+"px"</script></body></html>`);
    execFileSync("C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", `--user-data-dir=${path.join(dir, "p")}`, "--window-size=1200,800", `--screenshot=${shot}`, pathToFileURL(page).href], { stdio: "ignore" });
    const to = path.join(out, `${name}-${lang}.png`);
    await sharp(shot).extract({ left: 0, top: 0, width: 1200, height: 630 }).removeAlpha().png({ compressionLevel: 9, palette: true, quality: 92 }).toFile(to);
    console.log(path.basename(to), fs.statSync(to).size);
  }
