// 새 디자인(12/15 확정) 모양: 첫 화면. 바탕은 design/mockup-v1/New*.html 과 design/mockup-v2/kit.css
export const CSS_HOME = String.raw`
:root{color-scheme:dark;--bg:#0b111c;--panel:#111b29;--panel-deep:#0e1724;--raised:#182537;--line:#2b3a50;--line-bright:#40536d;--text:#f1f5fc;--soft:#c5d1e1;--muted:#a5b6cd;--mint:#56e6c0;--mint-light:#9bf4d9;--mint-bg:#12332f;--mint-line:#286858;--amber:#ffca82;--amber-bg:#35291f;--coral:#ff9ba5;--violet:#b7acff;--blue:#8ba9de;--other:#8096b7;--track:#233248;--ink:#06251e;--radius:20px;--small-radius:12px;--font:"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif;--numbers:Inter, "Segoe UI", Arial, var(--font)}
*{box-sizing:border-box}
html{scroll-padding-top:88px;-webkit-text-size-adjust:100%}
body{margin:0;font-family:var(--font);font-size:16px;font-weight:400;line-height:1.65;letter-spacing:-.025em;word-break:keep-all;overflow-wrap:anywhere;background:var(--bg);color:var(--text);font-variant-numeric:tabular-nums}
body,button,input{-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
button,input,summary{font:inherit}
button,summary,label,input[type="checkbox"]{cursor:pointer}
button{color:inherit;letter-spacing:inherit}
button{border:0;background:none;padding:0}
button,a,summary,label{-webkit-tap-highlight-color:transparent}
button,a,summary,label,input{touch-action:manipulation}
a:focus-visible,button:focus-visible,summary:focus-visible,input:focus-visible,[tabindex]:focus-visible{outline:3px solid var(--mint-light);outline-offset:5px;border-radius:6px}
[hidden]{display:none !important}
h1,h2,h3,h4,p,ul,ol,figure,blockquote,dl,dd{margin:0}
h1,h2,h3,h4{line-height:1.4;font-weight:750}
h1,h2{letter-spacing:-.055em;text-wrap:balance}
h3,h4{letter-spacing:-.04em}
p{text-wrap:pretty}
svg{display:block;flex-shrink:0}
em{font-style:normal}
strong{font-weight:700}
mark{background:#1c4b41;color:var(--mint-light);padding:1px 4px;border-radius:4px}
ul,ol{padding:0;list-style:none}
small{font-size:14px}
.num{font-family:var(--numbers);letter-spacing:-.025em}
.mint{color:var(--mint)}
.amber{color:var(--amber)}
.coral{color:var(--coral)}
.muted{color:var(--muted)}
.soft{color:var(--soft)}
.nowrap{white-space:nowrap}
.mini{font-size:14px;line-height:1.6;color:var(--muted)}
.sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
.wrap{width:min(1160px, calc(100% - 96px));margin-inline:auto}
.skip{position:fixed;z-index:100;left:16px;top:-100px;padding:12px 20px;border-radius:8px;color:var(--ink);background:var(--mint)}
.skip:focus{top:12px}
.ico{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.btn{display:inline-flex;justify-content:center;align-items:center;gap:9px;min-height:46px;padding:10px 19px;font-size:15px;font-weight:650;line-height:1.45;border-radius:11px;border:1px solid var(--line-bright);background:var(--raised);color:var(--text);transition:background-color .15s, border-color .15s, color .15s}
.btn:hover{background:#23354b;border-color:#63809e}
.btn.primary{background:var(--mint);border-color:var(--mint);color:var(--ink);font-weight:750}
.btn.primary:hover{background:var(--mint-light);border-color:var(--mint-light)}
.btn.quiet{background:transparent}
.btn.quiet:hover{background:var(--raised)}
.btn.pill{border-radius:40px;padding-inline:22px}
.btn.small{min-height:44px;padding:9px 15px;font-size:14px}
.text-link{display:inline-flex;align-items:center;gap:7px;min-height:44px;color:var(--mint);font-weight:650;font-size:15px;line-height:1.5}
.text-link:hover{color:var(--mint-light);text-decoration:underline}
.text-link .ico{width:16px;height:16px}
main .text-link{min-height:44px;padding:9px 15px;border:1px solid var(--mint-line);border-radius:999px;background:#56e6c00d}
main .text-link:hover{background:var(--mint-bg);border-color:var(--mint);text-decoration:none}
.tag{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:7px;border:1px solid var(--line);background:var(--raised);color:var(--soft);font-size:13px;line-height:1.5;font-weight:650;white-space:nowrap}
.tag.good{background:var(--mint-bg);border-color:var(--mint-line);color:var(--mint-light)}
.tag.warn{background:var(--amber-bg);border-color:#645038;color:var(--amber)}
.tag.idea{background:#28243e;border-color:#49436d;color:#d0c8ff}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);min-width:0}
.pad{padding:30px 32px}
.panel-title{font-size:22px;line-height:1.45}
.panel-desc{margin-top:8px;color:var(--muted)}
.with-js{display:none !important}
.js .with-js{display:inline-flex !important}
.js .with-js.flex{display:flex !important}
.js .with-js[hidden]{display:none !important}
details > summary{list-style:none;display:flex;justify-content:space-between;align-items:center;gap:16px;min-height:48px;color:var(--soft);font-size:15px;font-weight:650;line-height:1.5}
details > summary::-webkit-details-marker{display:none}
details > summary:not(.menu-trigger)::after{content:"";flex:0 0 8px;width:8px;height:8px;border-right:1.8px solid currentColor;border-bottom:1.8px solid currentColor;transform:rotate(45deg);margin:0 4px 4px 0}
details[open] > summary:not(.menu-trigger)::after{transform:rotate(225deg);margin-top:8px}
details > summary:hover{color:var(--mint)}
.detail-line{border-top:1px solid var(--line);margin-top:22px}
.detail-line > summary{padding:9px 0;min-height:57px}
.detail-line[open] > summary{color:var(--mint)}
.detail-body{padding:8px 0 13px}
.detail-body p + p{margin-top:12px}
.rule{height:1px;background:var(--line);border:0;margin:24px 0}
.top{position:sticky;top:0;z-index:30;background:rgba(11,17,28,.97);border-bottom:1px solid #233044;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.top-inner{display:flex;align-items:center;gap:26px;min-height:68px}
.brand-area{display:flex;align-items:center;gap:13px;flex-shrink:0}
.brand{display:inline-flex;align-items:center;min-height:44px;font-family:Inter, "Segoe UI", Arial, sans-serif;font-size:23px;font-weight:800;letter-spacing:-1.15px;line-height:1;white-space:nowrap}
.brand span{color:var(--mint)}
.example{display:inline-flex;align-items:center;gap:6px;padding:4px 9px;background:#2c263a;color:#d8c7ff;border:1px solid #4b4064;border-radius:6px;font-size:13px;font-weight:650;line-height:1.45;white-space:nowrap}
.main-menu{display:flex;align-items:center;gap:27px;margin-left:14px}
.main-menu a,.top-login{display:inline-flex;align-items:center;min-height:44px;font-size:15px;font-weight:550;color:var(--soft);white-space:nowrap}
.main-menu a:hover,.top-login:hover{color:var(--mint)}
.top-end{display:flex;align-items:center;gap:20px;margin-left:auto}
.top-end .btn{min-height:44px}
.phone-menu{display:none;margin-left:auto}
.menu-trigger{width:46px;height:46px;justify-content:center;border:1px solid var(--line);background:var(--panel);border-radius:11px}
.menu-trigger .ico{width:23px;height:23px}
.phone-links{position:absolute;top:100%;right:0;left:0;padding:12px 22px 22px;background:var(--panel);border-bottom:1px solid var(--line);box-shadow:0 22px 40px #0006;max-height:calc(100dvh - 64px);overflow:auto}
.phone-links a:not(.btn){display:flex;align-items:center;min-height:50px;font-weight:600;border-bottom:1px solid var(--line)}
.phone-links .btn{margin-top:17px;width:100%}
.intro{position:relative;isolation:isolate;background:radial-gradient(ellipse 730px 340px at 50% 43%,#123b364d,transparent 95%), linear-gradient(180deg,#0d1522 0%,#0b121e 57%,var(--bg) 100%)}
.intro::before{content:"";position:absolute;z-index:-1;inset:0 0 29%;pointer-events:none;background-image:radial-gradient(#779caf35 .8px, transparent .9px);background-size:24px 24px;-webkit-mask-image:radial-gradient(ellipse 70% 73% at 50% 47%,transparent 31%,#0009 70%,transparent 100%);mask-image:radial-gradient(ellipse 70% 73% at 50% 47%,transparent 31%,#0009 70%,transparent 100%)}
.hero{position:relative;text-align:center;padding:72px 0 44px}
.hero h1{font-size:clamp(36px,3.6vw,46px);font-weight:780;line-height:1.32}
.hero h1 em{color:var(--mint)}
.hero-lede{margin:15px auto 0;font-size:18px;color:var(--soft);line-height:1.7}
.hero-lede strong{font-weight:600;color:var(--text)}
.check-form{position:relative;display:flex;align-items:center;gap:14px;max-width:644px;margin:29px auto 0;padding:7px 7px 7px 21px;min-height:70px;border-radius:17px;border:1px solid #48635f;background:#111f2c;box-shadow:0 0 0 5px #56e6c008,0 14px 38px #0209123d;transition:border-color .15s, box-shadow .15s}
.check-form:focus-within{border-color:var(--mint);box-shadow:0 0 0 4px #56e6c01b,0 14px 38px #0209123d}
.check-form > .ico{width:23px;height:23px;color:var(--muted)}
.check-form input,.tool-form input{padding:0;flex:1 1 0;width:0;min-width:0;-webkit-appearance:none;appearance:none;height:48px;border:0;border-radius:0;color:var(--text);background:transparent;font-family:var(--font);font-size:17px;letter-spacing:-.02em;caret-color:var(--mint)}
.check-form input::placeholder,.tool-form input::placeholder{color:var(--muted);opacity:1}
.check-form input:focus-visible,.tool-form input:focus-visible{outline:none}
.check-form .btn{flex-shrink:0;min-height:54px;padding-inline:26px;font-size:17px;border-radius:11px}
.check-form .btn .ico{width:21px;height:21px}
.check-info{display:flex;align-items:center;justify-content:center;gap:9px 23px;margin-top:15px;color:var(--muted);font-size:14px;line-height:1.6;flex-wrap:wrap}
.check-info span{display:inline-flex;align-items:center;justify-content:center;gap:6px}
.check-info span span{display:block}
.check-info .ico{width:16px;height:16px;color:var(--mint)}
.check-info strong{color:var(--soft);font-weight:650}
.form-error{margin:13px auto 0;font-size:15px;color:var(--amber)}
.hero-secondary{display:flex;align-items:center;justify-content:center;gap:13px;margin-top:23px}
.hero-secondary .btn{background:#111c2a99;border-color:#3c526c;padding-inline:20px}
.hero-secondary .btn:hover{border-color:var(--mint-line);color:var(--mint-light)}
.hero-secondary .ico{color:var(--mint)}
.hero-secondary .mini{font-size:14px}
.preview{position:relative;isolation:isolate;background:linear-gradient(125deg,#101c2a,#0e1827 60%,#101a29);border-radius:20px;border:1px solid #34485b;box-shadow:0 0 0 6px #14243275, 0 25px 80px #01071255, 0 -15px 85px #35d3a909}
.preview::before{content:"";position:absolute;left:4%;right:4%;top:-1px;height:1px;background:linear-gradient(90deg,transparent,#58d7b477 29%,#78ebcc9c 50%,#58d7b477 71%,transparent);pointer-events:none}
.preview-head{position:relative;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:16px 28px;min-height:70px;border-bottom:1px solid var(--line);background:#152131b3;border-radius:20px 20px 0 0}
.preview-name{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.preview-name > .ico{width:22px;height:22px;color:var(--mint)}
.preview-name h2{font-size:20px;letter-spacing:-.045em;line-height:1.4}
.preview-name .description{font-size:14px;color:var(--muted);border-left:1px solid var(--line-bright);padding-left:15px;margin-left:3px}
.preview-meta{display:flex;align-items:center;gap:13px;color:var(--muted);font-size:14px;white-space:nowrap}
.preview-grid{display:grid;grid-template-columns:1.08fr 1fr;grid-template-areas:"result rivals" "priority priority";align-items:stretch}
.preview-lead{grid-area:result;display:flex;flex-direction:column;justify-content:center;padding:30px 34px 35px;min-width:0;background:radial-gradient(ellipse 335px 250px at 20% 75%,#1748394d,transparent 90%)}
.preview-lead h3{font-size:clamp(26px,2.45vw,32px);line-height:1.4;font-weight:750;letter-spacing:-.055em}
.preview-lead h3 em{color:var(--mint)}
.hero-scope{margin-top:9px;color:var(--muted);font-size:15px}
.score{display:grid;grid-template-columns:184px minmax(0,1fr);gap:24px;align-items:center;margin-top:23px;max-width:553px}
.score-dial{position:relative;aspect-ratio:1;isolation:isolate}
.score-dial::before{content:"";position:absolute;inset:15%;background:#39dcb124;filter:blur(31px);border-radius:50%;z-index:-1}
.score-dial svg{width:100%;height:100%;overflow:visible}
.score-value{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:5px}
.score-value strong{font-family:var(--numbers);color:var(--mint);font-size:46px;line-height:1.12;letter-spacing:-.065em;font-weight:750}
.score-value strong span{font-size:.67em;margin-left:2px}
.score-value small{color:var(--soft);font-size:14px}
.score-notes{display:grid;gap:10px}
.score-note{padding:11px 16px 12px;border:1px solid var(--line);background:#121d2c;border-radius:12px}
.score-note.web{border-color:var(--mint-line);background:linear-gradient(115deg,#12342f,#12272a)}
.score-note-top{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:15px;color:var(--soft)}
.score-note-top strong{font-size:19px;color:var(--text);letter-spacing:-.035em}
.score-note.web .score-note-top,.score-note.web strong{color:var(--mint-light)}
.score-note p{margin-top:3px;line-height:1.55;font-size:14px;color:var(--muted)}
.score-note.web p{color:#bfdcd5}
.comparison{grid-area:rivals;padding:29px 33px 25px;border-left:1px solid var(--line);background:linear-gradient(140deg,#14203199,#101a2966)}
.comparison h3{font-size:22px;letter-spacing:-.045em}
.comparison-caption{font-size:14px;color:var(--muted);margin-top:5px}
.rivals{display:grid;gap:2px;margin:15px 0 12px}
.rival{display:grid;grid-template-columns:85px minmax(0,1fr) 56px;gap:12px;align-items:center;min-height:32px;padding:3px 11px;color:var(--soft);border:1px solid transparent;border-radius:8px;font-size:15px;line-height:1.4}
.rival > b{text-align:right;font:650 16px/1.3 var(--numbers)}
.rival.self{padding-block:7px;border-color:var(--mint-line);background:linear-gradient(90deg,#153b35,#12302e);color:var(--mint-light);font-weight:750}
.rival.self > b{color:var(--mint)}
.bar{position:relative;display:block;width:100%;height:9px;border-radius:3px;background:var(--track);overflow:hidden}
.bar > i{display:block;width:calc(100% * var(--n) / var(--all));height:100%;border-radius:inherit;background:linear-gradient(90deg,#536e94,#91a6c6);transform-origin:left}
.self .bar{background:#244640}
.self .bar > i,.bar.brand-bar > i{background:linear-gradient(90deg,#278c7e,var(--mint))}
.comparison-foot{color:var(--muted);font-size:14px;line-height:1.6}
.priority{grid-area:priority;padding:23px 28px;display:grid;grid-template-columns:185px minmax(0,1fr) auto;gap:28px;align-items:center;border-top:1px solid #4d433b;background:radial-gradient(ellipse 340px 180px at 0 50%, #5137244d, transparent), linear-gradient(100deg,#1d2029,#131e2d 75%);border-radius:0 0 20px 20px}
.zero-block{padding-right:25px;border-right:1px solid #4d443d}
.zero-top{display:flex;align-items:center;justify-content:space-between;gap:6px}
.zero-top span{color:#e9d6bd;font-size:14px}
.zero-top strong{color:var(--amber);font:700 23px/1.3 var(--numbers);white-space:nowrap}
.zero-top strong small{font-size:15px;color:#ddba8f}
.zero-block svg{width:100%;height:20px;margin-top:10px}
.priority h3{font-size:21px;letter-spacing:-.04em;line-height:1.45}
.priority h3 em{color:var(--amber)}
.priority p{color:var(--soft);font-size:16px;margin-top:5px}
.priority .text-link{white-space:nowrap;justify-content:center}
.preview-foot{display:flex;align-items:center;justify-content:space-between;gap:15px 28px;padding:23px 3px 0;color:var(--muted);font-size:14px}
.preview-foot > span{display:flex;align-items:flex-start;gap:8px}
.preview-foot .ico{margin-top:2px;width:17px;height:17px}
.preview-foot .text-link{flex-shrink:0}
.preview-foot .text-link .ico{margin-top:0}
.home-section{padding-top:86px}
.section-head{margin-bottom:28px}
.kicker{display:flex;align-items:center;gap:10px;margin-bottom:12px;font-size:15px;font-weight:700;letter-spacing:-.01em;color:var(--mint)}
.kicker .num{font-size:14px;letter-spacing:.04em}
.kicker::before{content:"";display:block;width:20px;height:2px;background:var(--mint)}
.section-head h2{font-size:clamp(28px,2.65vw,36px);line-height:1.38}
.section-head > p:last-child:not(.kicker){margin-top:11px;font-size:17px;color:var(--muted)}
.split-head{display:flex;justify-content:space-between;align-items:end;gap:22px 40px;margin-bottom:28px}
.split-head .section-head{margin-bottom:0}
.split-head .section-head > p:last-child{max-width:750px}
.split-head > .btn,.split-head > .text-link{flex-shrink:0}
.section-actions{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.section-actions .btn,.section-actions .text-link{justify-content:center}
.shelf{display:flex;align-items:center;justify-content:space-between;gap:15px 26px;flex-wrap:wrap}
.flow{position:relative;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:0;padding:31px 0 34px;border-block:1px solid var(--line)}
.flow-step{position:relative;min-width:0;padding-inline:20px}
.flow-step:first-child{padding-left:0}
.flow-step:last-child{padding-right:0}
.flow-visual{position:relative;width:126px;height:98px;display:flex;align-items:center;justify-content:center;margin:0 auto 17px}
.flow-visual > svg{width:126px;height:98px}
.flow-step:not(:last-child)::after{content:"";position:absolute;top:48px;left:calc(50% + 66px);width:calc(100% - 132px);height:1px;background:linear-gradient(90deg,#304d54,#52776f)}
.flow-step:not(:last-child)::before{content:"";position:absolute;top:44px;right:calc(-50% + 66px);width:8px;height:8px;border-top:1.5px solid #699e91;border-right:1.5px solid #699e91;transform:rotate(45deg);z-index:1}
.flow-copy{text-align:center}
.flow-copy h3{display:flex;align-items:center;gap:7px;justify-content:center;font-size:19px;line-height:1.5}
.flow-copy h3 small{font:600 13px/1.4 var(--numbers);color:var(--mint);letter-spacing:.02em}
.flow-copy p{max-width:214px;margin:9px auto 0;color:var(--soft);font-size:16px;line-height:1.65}
.flow-copy p em{color:var(--amber);font-weight:650}
.flow-copy p mark{padding:1px 3px}
.flow-copy p strong{color:var(--mint-light)}
.flow-number{position:absolute;top:11px;left:0;right:0;display:flex;align-items:baseline;justify-content:center;gap:5px;color:var(--mint);font:750 37px/1.25 var(--numbers);letter-spacing:-.05em}
.flow-number small{font:600 19px/1.3 var(--numbers);color:var(--muted);letter-spacing:-.01em}
.flow-cells{position:absolute;left:6px;right:6px;bottom:17px;display:flex;gap:3px;height:21px}
.flow-cells i{flex:1;border-radius:2px;background:linear-gradient(180deg,#65eaca,#32b39b)}
.flow-cells .off{background:#283a50;border:1px solid #42536b}
.flow-note{display:flex;align-items:flex-start;gap:10px;color:var(--muted);margin-top:17px;font-size:15px}
.flow-note .ico{margin-top:3px;color:var(--blue)}
.scope-strip{margin-top:30px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:23px 0;border:1px solid var(--line);border-radius:18px;background:linear-gradient(110deg,#12212d,#111b29)}
.scope-strip > div{padding:0 26px}
.scope-strip > div + div{border-left:1px solid var(--line)}
.scope-heading{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.scope-heading h3{font-size:19px}
.scope-strip p{margin-top:8px;color:var(--soft);font-size:16px}
.scope-strip .text-link{margin-top:14px;font-size:14px}
.results-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:20px}
.result-card{position:relative;padding:27px 29px 28px;min-width:0}
.result-label{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:9px;margin-bottom:15px}
.result-label > span:first-child{display:flex;gap:8px;align-items:center;color:var(--soft);font-size:15px;font-weight:600}
.result-label .ico{color:var(--mint);width:18px;height:18px}
.result-card .panel-title{font-size:22px}
.result-card .panel-desc{font-size:16px}
.result-card.question-card{grid-column:span 7;background:radial-gradient(ellipse 420px 230px at 3% 100%,#153b3540,transparent), var(--panel)}
.result-card.source-card{grid-column:span 5}
.result-card.model-card{grid-column:span 5}
.result-card.check-card{grid-column:span 7}
.result-card .card-note{display:flex;gap:9px;align-items:flex-start;font-size:14px;color:var(--muted);margin-top:19px;line-height:1.65}
.card-note .ico{width:17px;height:17px;margin-top:3px}
.card-note strong{font-weight:650;color:var(--soft)}
.question-figure{position:relative;margin-top:23px}
.q-options{position:relative;display:inline-flex;align-items:stretch;gap:3px;background:#0c1522;padding:4px;border:1px solid var(--line);border-radius:12px;max-width:100%}
.q-options label{position:relative;display:inline-flex;min-height:44px;justify-content:center;align-items:center;padding:7px 17px;font-size:14px;font-weight:650;line-height:1.4;color:var(--muted);border:1px solid transparent;border-radius:8px;white-space:nowrap}
.q-options label:hover{color:var(--text)}
.q-options input:checked + label{background:var(--mint-bg);border-color:var(--mint-line);color:var(--mint-light)}
.q-options input:focus-visible + label{outline:3px solid var(--mint-light);outline-offset:3px}
.q-unit{margin-top:13px;color:var(--muted);font-size:14px}
.question-figure .only-chat,.question-figure .only-claude{display:none}
.question-figure:has(#q-chat:checked) .only-all,.question-figure:has(#q-claude:checked) .only-all{display:none}
.question-figure:has(#q-chat:checked) .only-chat{display:inline}
.question-figure:has(#q-claude:checked) .only-claude{display:inline}
.plot{position:relative;margin:30px 0 58px 27px;--total:10}
.plot .qcol{--value:var(--both)}
.question-figure:has(#q-chat:checked) .plot,.question-figure:has(#q-claude:checked) .plot{--total:5}
.question-figure:has(#q-chat:checked) .qcol{--value:var(--chat)}
.question-figure:has(#q-claude:checked) .qcol{--value:var(--claude)}
.axis{position:absolute;right:calc(100% + 11px);font:500 13px/1 var(--numbers);color:var(--muted);white-space:nowrap;transform:translateY(50%)}
.axis.max{bottom:100%}
.axis.mid{bottom:50%}
.axis.min{bottom:0}
.question-figure:has(#q-chat:checked) .axis.mid,.question-figure:has(#q-claude:checked) .axis.mid{display:none}
.qplot{position:relative;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));height:180px;background:linear-gradient(#34475e 1px, transparent 1px) left top / 100% 50%, linear-gradient(#203146 1px, transparent 1px) left top / 100% 10%;border-bottom:1px solid #475a75}
.question-figure:has(#q-chat:checked) .qplot,.question-figure:has(#q-claude:checked) .qplot{background:linear-gradient(#2e4158 1px,transparent 1px) left top / 100% 20%}
.qcol{position:relative;min-width:0}
.qfill{position:absolute;bottom:0;left:23%;width:54%;height:calc(100% * var(--value) / var(--total));border-radius:5px 5px 0 0;background:linear-gradient(180deg,var(--mint) 0%,#38c4aa95 54%,#268b8133 100%);transition:height .25s ease-out}
.qfill b{position:absolute;width:100%;text-align:center;bottom:calc(100% + 6px);color:var(--mint-light);font:700 16px/1.25 var(--numbers)}
.qcol.problem .qfill b{color:var(--amber)}
.qcol.problem .qfill::after{content:"";position:absolute;left:0;bottom:0;width:100%;border-top:2px dashed #bc894e}
.qname{position:absolute;top:calc(100% + 13px);width:100%;left:0;color:var(--soft);text-align:center;font-size:14px;line-height:1.45}
.qname span{display:block}
.qcol.problem .qname{color:var(--amber)}
.chart-callout{display:flex;align-items:flex-start;gap:10px;padding:14px 16px;margin-top:27px;border-radius:11px;background:#2c251f;border:1px solid #534435;color:#f3dfc4;font-size:15px}
.chart-callout .ico{color:var(--amber);margin-top:3px}
.chart-callout strong{color:var(--amber)}
.source-figure{margin:22px 0 0}
.source-dial{position:relative;aspect-ratio:1;width:185px;margin:0 auto}
.source-dial svg{width:100%;height:100%}
.source-dial .score-value strong{font-size:36px;color:var(--text)}
.source-dial .score-value small{color:var(--muted)}
.source-legend{display:grid;gap:10px;max-width:355px;margin:16px auto 0}
.source-legend li{display:grid;grid-template-columns:10px minmax(0,1fr) 42px;gap:10px;align-items:center;color:var(--soft);font-size:15px;line-height:1.5}
.source-legend b{text-align:right;font:650 16px/1.3 var(--numbers)}
.source-legend .own{color:var(--mint-light);font-weight:700}
.swatch{display:inline-block;width:10px;height:10px;border-radius:3px;flex-shrink:0}
.source-stat{margin-top:21px;padding:13px 15px;border-left:3px solid var(--mint);background:#132c2e;border-radius:0 9px 9px 0;color:#c9e4df;font-size:15px}
.model-group{margin-top:23px}
.model-group + .model-group{border-top:1px solid var(--line);padding-top:19px}
.model-label{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:16px;font-weight:650}
.model-label small{font-size:13px;color:var(--muted);font-weight:500}
.model-row{display:grid;grid-template-columns:90px minmax(0,1fr) 43px 56px;gap:9px;align-items:center;margin-top:16px;font-size:15px;color:var(--soft)}
.model-row .bar{height:13px}
.ai-name{line-height:1.35}
.ai-name em{display:block;font-style:normal;font-size:13px;color:var(--muted);white-space:nowrap}
.model-row b{color:var(--mint-light);font:700 17px/1.4 var(--numbers);text-align:right}
.model-row small{color:var(--muted);font:500 14px/1.4 var(--numbers);text-align:right}
.model-row.none b{color:var(--muted)}
.model-group .mini{margin-top:15px}
.check-card{background:linear-gradient(135deg,#142131,#101b29 85%)}
.check-figure{margin-top:26px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:26px 32px}
.check-item{min-width:0}
.check-item h4{font-size:17px;color:var(--soft);font-weight:650}
.check-number{margin-top:5px;font:700 34px/1.35 var(--numbers);color:var(--mint);letter-spacing:-.05em}
.check-number small{font-size:17px;color:var(--muted);font-weight:550;letter-spacing:-.03em}
.check-item.bing .check-number{color:var(--amber)}
.segments{display:flex;gap:4px;height:21px;margin-top:12px}
.segments i{flex:1;border-radius:3px;background:var(--mint)}
.segments i.off{background:#293a50;border:1px solid #42536b}
.segments i.issue{background:#483726;border:1px solid #98703d}
.segments i.info{background:#383451;border:1px solid #72689b}
.check-item p{margin-top:9px;font-size:14px;color:var(--muted)}
.check-card .card-note{padding-top:17px;border-top:1px solid var(--line)}
.fix-card{grid-column:1/-1;display:grid;grid-template-columns:.93fr 1.07fr;gap:40px;align-items:center;padding:32px;border-color:#306455;background:radial-gradient(ellipse 500px 300px at 7% 22%,#17443b80,transparent), linear-gradient(125deg,#13272d,#111c2a 65%)}
.fix-card:target{box-shadow:0 0 0 3px #56e6c02e;border-color:var(--mint)}
.fix-card .result-label{justify-content:flex-start}
.fix-card .panel-title{font-size:25px}
.fix-card .panel-desc{color:var(--soft)}
.fix-card .text-link{margin-top:20px}
.fix-steps{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0 0}
.prompt-paper{position:relative;padding:22px 24px;background:#0b1724;border:1px solid #33495e;border-radius:14px}
.prompt-top{display:flex;align-items:center;gap:10px;padding-bottom:14px;margin-bottom:15px;border-bottom:1px solid var(--line)}
.prompt-top .ico{color:var(--mint)}
.prompt-top h4{font-size:17px;color:var(--mint-light)}
.prompt-paper p{color:#d7e4f5;font-size:16px;line-height:1.8;user-select:text}
.prompt-paper .btn{margin-top:17px}
.fix-bottom{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-top:23px}
.fix-bottom p{max-width:770px;color:var(--muted);font-size:16px}
.fix-bottom .btn{flex-shrink:0}
.price-panel{overflow:hidden}
.price-table{width:100%;border-collapse:collapse;table-layout:fixed}
.price-table th,.price-table td{padding:17px 21px;text-align:center;vertical-align:middle}
.price-table th:first-child{width:23%;text-align:left;padding-left:29px}
.price-table tr > * + *{border-left:1px solid var(--line)}
.price-table tbody tr{border-top:1px solid var(--line)}
.price-table thead{background:#142131}
.price-table thead th{padding-top:25px;padding-bottom:23px;font-size:18px;line-height:1.4;font-weight:700}
.price-table thead th:first-child{font-size:16px;color:var(--muted);font-weight:600}
.price-table .plan{display:flex;justify-content:center;align-items:center;gap:9px;flex-wrap:wrap}
.price-table .price{display:block;margin-top:9px;font:750 30px/1.35 var(--numbers);letter-spacing:-.045em;white-space:nowrap;color:var(--text)}
.price-table .price small{font:600 16px/1.4 var(--font);letter-spacing:-.02em;color:var(--soft);margin-left:3px}
.price-table tbody th{color:var(--muted);font-size:16px;font-weight:500}
.price-table tbody td{color:var(--soft);font-size:17px;font-weight:600}
.price-table .answers td{color:var(--mint-light);font-size:19px}
.price-table .no{color:var(--muted);font-size:16px;font-weight:500}
.price-table .model th,.price-table .model td{padding-block:10px}
.price-table .model th{color:var(--soft)}
.price-table .extra th{color:var(--muted)}
.price-table .model td{font-size:16px}
.price-table .model-cap th{width:auto;padding-block:15px 8px;font-size:14px;color:var(--muted);font-weight:600}
.price-table .model-cap + .model{border-top:0}
.cell-bar{display:block;position:relative;height:5px;max-width:120px;margin:5px auto 2px;border-radius:3px;background:#22334a;overflow:hidden}
.cell-bar::before{content:"";position:absolute;inset:0 auto 0 0;width:calc(100% * var(--n) / 120);border-radius:3px;background:var(--mint)}
.price-table .upcoming .cell-bar::before{background:#5f7896}
.price-table .not-yet{display:block;font:500 13px/1.4 var(--font);letter-spacing:-.03em;color:var(--amber)}
.plan-wait{margin-top:13px;font-size:14px;line-height:1.5;color:var(--amber)}
.plan-models{display:grid;gap:5px;margin:15px 0 0;padding:13px 0 0;border-top:1px dashed var(--line);list-style:none}
.plan-models li{display:flex;justify-content:space-between;gap:10px;font-size:15px;color:var(--soft)}
.plan-models .cap{font-size:14px;color:var(--muted)}
.plan-models li + .cap{margin-top:7px}
.plan-models b{font:650 15px/1.5 var(--numbers);white-space:nowrap}
.price-table .upcoming{color:var(--muted);background:#0e182680}
.price-table .upcoming .price{color:var(--soft)}
.price-table .answers .upcoming{color:var(--soft)}
.price-included{display:flex;align-items:flex-start;gap:24px 38px;padding:25px 29px;border-top:1px solid var(--line);background:#0e1927}
.price-included h3{padding-top:1px;flex:0 0 190px;font-size:18px}
.price-included ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 25px;flex:1}
.price-included li{display:flex;align-items:flex-start;gap:8px;font-size:16px;color:var(--soft)}
.price-included .ico{margin-top:4px;color:var(--mint);width:17px;height:17px}
.price-extra{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:28px 48px;margin-top:24px}
.price-extra > div{display:flex;align-items:flex-start;gap:13px}
.price-extra .ico{margin-top:4px;color:var(--mint);width:22px;height:22px}
.price-extra h3{font-size:18px}
.price-extra p{margin-top:6px;color:var(--muted);font-size:16px}
.price-extra strong{color:var(--soft)}
.price-foot{margin-top:23px;display:flex;align-items:center;justify-content:space-between;gap:20px 30px;flex-wrap:wrap}
.price-foot > p{max-width:690px}
.price-compact{display:none}
.trust{display:grid;grid-template-columns:.85fr 1.15fr;align-items:start;gap:55px;padding-block:42px;border-block:1px solid var(--line)}
.trust .section-head{margin:0}
.trust .section-head h2{max-width:440px}
.trust .section-head > p:last-child:not(.kicker){max-width:430px}
.trust .section-actions{margin-top:23px}
.trust-list{display:grid}
.trust-list li{display:grid;grid-template-columns:48px minmax(0,1fr);gap:17px;align-items:start;padding:22px 0;border-top:1px solid var(--line)}
.trust-list li:first-child{padding-top:0;border-top:0}
.trust-list li:last-child{padding-bottom:0}
.trust-icon{display:grid;place-items:center;width:48px;height:48px;border-radius:14px;background:#142a2d;border:1px solid #2b544b;color:var(--mint)}
.trust-icon .ico{width:24px;height:24px}
.trust-list h3{font-size:19px}
.trust-list p{margin-top:5px;color:var(--muted);font-size:16px}
.cautions{margin-top:23px;display:grid;gap:12px}
.cautions p{display:flex;align-items:flex-start;gap:10px;color:var(--muted);font-size:15px}
.cautions .ico{color:var(--blue);width:18px;height:18px;margin-top:4px}
.tools-section{padding-top:77px}
.tools-panel{display:grid;grid-template-columns:.95fr 1.05fr;gap:30px 46px;padding:29px 32px;align-items:center;background:linear-gradient(115deg,#121e2d,#101a28)}
.tools-panel h2{font-size:25px;line-height:1.4}
.tools-panel p{color:var(--muted);margin-top:8px;font-size:16px}
.tools-panel > *{min-width:0}
.tool-actions{margin-top:17px;display:flex;align-items:center;gap:9px;flex-wrap:wrap}
.tool-actions .btn{font-size:14px}
.tool-form{display:flex;gap:11px;align-items:center;padding:6px 6px 6px 16px;border:1px solid var(--line-bright);background:#0c1623;border-radius:13px}
.tool-form:focus-within{border-color:var(--mint)}
.tool-form > .ico{color:var(--muted)}
.tool-form .btn{flex-shrink:0}
.tool-form input{font-size:16px;height:44px}
.registered{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:17px 35px;padding-top:32px}
.registered h2{font-size:18px;letter-spacing:-.035em;color:var(--soft)}
.registered .btn{color:var(--soft)}
.registered .btn .ico{color:var(--muted);width:16px;height:16px}.registered .btn .reg-check{color:var(--mint)}.registered .reg-box{cursor:default}.registered .reg-box:hover{background:transparent;border-color:var(--line-bright)}
.check-dialog{width:min(510px,calc(100% - 32px));max-height:calc(100dvh - 40px);margin:auto;padding:0;overflow:auto;color:var(--text);border:1px solid #40556a;background:var(--panel);border-radius:20px;box-shadow:0 25px 100px #0009}
.check-dialog::backdrop{background:#030812c9;backdrop-filter:blur(5px)}
.dialog-inner{padding:26px 28px 29px}
.dialog-head{display:flex;align-items:center;justify-content:space-between;gap:16px}
.dialog-head > div{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.dialog-head h2{font-size:19px}
.close-button{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--line);border-radius:11px;background:var(--panel-deep);flex-shrink:0}
.close-button:hover{border-color:var(--line-bright)}
.dialog-result{margin-top:19px;font-size:26px}
.dialog-lede{margin-top:8px;color:var(--muted)}
.dialog-findings{margin:22px 0}
.dialog-findings li{border-top:1px solid var(--line);padding:13px 0;display:flex;align-items:flex-start;gap:11px}
.dialog-findings .tag{flex-shrink:0}
.dialog-findings p{color:var(--soft);font-size:16px}
.dialog-inner > .btn{width:100%}
body:has(dialog[open]){overflow:hidden}
.footer{margin-top:83px;background:#090f19;border-top:1px solid var(--line)}
.footer-grid{display:grid;grid-template-columns:1.45fr repeat(4,1fr);gap:30px;padding:46px 0 35px}
.footer h3{font-size:15px;margin-bottom:12px;color:var(--text)}
.footer a:not(.brand){display:flex;align-items:center;min-height:44px;font-size:14px;color:var(--muted)}
.footer a:hover{color:var(--mint)}
.footer-brand p{margin-top:12px;color:var(--muted);font-size:14px}
.footer-bottom{display:flex;align-items:center;justify-content:space-between;gap:15px;flex-wrap:wrap;padding:22px 0 30px;border-top:1px solid var(--line);color:var(--muted);font-size:14px}
.toast{position:fixed;z-index:80;bottom:30px;left:50%;transform:translateX(-50%) translateY(10px);max-width:min(460px,calc(100vw - 36px));width:max-content;padding:15px 23px;border-radius:13px;border:1px solid #4f6a7e;background:#213346;color:var(--text);box-shadow:0 14px 40px #0006;opacity:0;pointer-events:none;transition:opacity .15s, transform .15s;font-size:16px;text-align:center}
.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}
@media (max-width:1120px){
.wrap{width:calc(100% - 64px)}
.top-inner{gap:17px}
.main-menu{gap:19px;margin-left:4px}
.main-menu a,.top-login{font-size:14px}
.top-end{gap:14px}
.hero{padding-top:64px}
.preview-lead{padding-inline:24px}
.preview-lead h3{font-size:28px}
.score{grid-template-columns:156px minmax(0,1fr);gap:20px}
.score-value strong{font-size:40px}
.score-note{padding-inline:12px}
.score-note-top{font-size:14px}
.score-note-top strong{font-size:17px}
.score-note p{font-size:13px}
.comparison{padding-inline:24px}
.rival{grid-template-columns:75px minmax(0,1fr) 48px;gap:9px}
.priority{grid-template-columns:165px minmax(0,1fr) auto;gap:20px;padding-inline:22px}
.priority h3{font-size:20px}
.priority p{font-size:16px}
.flow-step{padding-inline:14px}
.flow-copy p{font-size:16px}
.scope-strip > div{padding-inline:21px}
.result-card{padding-inline:24px}
.model-row{grid-template-columns:88px minmax(0,1fr) 40px 50px;gap:7px}
.check-figure{gap:24px}
.fix-card{padding:28px;gap:26px}
.price-included h3{flex-basis:155px}
.price-table .price{font-size:27px}
.tools-panel{gap:26px;padding:26px 24px}
}
@media (max-width:980px){
.main-menu,.top-end{display:none}
.phone-menu{display:block}
.top-inner{min-height:62px}
.hero{padding:58px 0 42px}
.hero h1{font-size:40px}
.hero-lede{font-size:17px}
.preview-grid{grid-template-areas:"result" "priority" "rivals";grid-template-columns:1fr}
.preview-lead{padding:29px 32px 30px}
.preview-lead h3{font-size:32px}
.score{grid-template-columns:184px minmax(0,1fr);gap:24px}
.score-note{padding:12px 16px}
.score-note p{font-size:14px}
.score-note-top{font-size:15px}
.score-note-top strong{font-size:19px}
.comparison{padding:26px 32px 27px;border-left:0;border-radius:0 0 20px 20px}
.rival{grid-template-columns:100px minmax(0,1fr) 56px;min-height:38px}
.priority{grid-template-columns:160px minmax(0,1fr);border-radius:0;border-bottom:1px solid #4d433b;padding:23px 32px;gap:16px 25px}
.priority .text-link{grid-column:2;justify-self:start}
.zero-block{padding-right:19px}
.home-section{padding-top:70px}
.flow{grid-template-columns:1fr;padding:12px 0}
.flow-step,.flow-step:first-child,.flow-step:last-child{display:grid;grid-template-columns:126px minmax(0,1fr);gap:27px;align-items:center;padding:18px 20px}
.flow-visual{margin:0}
.flow-copy{text-align:left}
.flow-copy h3{justify-content:flex-start;font-size:20px}
.flow-copy p{max-width:none;margin:5px 0 0}
.flow-step:not(:last-child)::after{left:82px;top:calc(100% - 14px);width:1px;height:28px;background:linear-gradient(180deg,#304d54,#52776f)}
.flow-step:not(:last-child)::before{left:78px;right:auto;top:calc(100% + 5px);transform:rotate(135deg)}
.scope-strip{grid-template-columns:1fr;padding:0 25px}
.scope-strip > div{padding:23px 0}
.scope-strip > div + div{border-left:0;border-top:1px solid var(--line)}
.results-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.result-card.question-card,.result-card.source-card,.result-card.model-card,.result-card.check-card{grid-column:1/-1}
.source-figure{display:grid;grid-template-columns:205px minmax(0,1fr);align-items:center;gap:35px;max-width:550px;margin:30px auto 0}
.source-dial{width:205px}
.source-legend{width:100%;max-width:none;gap:15px;margin:0}
.model-row{grid-template-columns:95px minmax(0,1fr) 54px 67px;gap:13px}
.check-figure{gap:28px 36px}
.fix-card{grid-template-columns:1fr}
.price-table .price{font-size:24px}
.price-table th,.price-table td{padding-inline:14px}
.price-table th:first-child{padding-left:22px}
.price-included{flex-direction:column;gap:16px;padding:24px}
.price-included h3{flex-basis:auto}
.price-included ul{width:100%}
.trust{grid-template-columns:1fr;gap:30px;padding-block:34px}
.trust .section-head h2,.trust .section-head > p:last-child:not(.kicker){max-width:none}
.tools-panel{grid-template-columns:minmax(0,1fr)}
.footer-grid{grid-template-columns:repeat(4,1fr)}
.footer-brand{grid-column:1/-1}
}
@media (max-width:820px){
.wrap{width:calc(100% - 48px)}
.preview-name .description{display:none}
.split-head{align-items:flex-start;flex-direction:column;gap:17px}
.hero h1{font-size:38px}
.check-info{gap:8px 16px}
.preview-foot{align-items:flex-start;flex-direction:column}
.price-extra{gap:24px}
.price-table thead th{font-size:17px}
.price-table .price{font-size:22px}
.price-table .price small{font-size:15px}
.price-table th:first-child{width:24%}
.price-table tbody th,.price-table tbody td{font-size:15px}
.price-table .answers td{font-size:17px}
}
@media (max-width:720px){
.wrap{width:calc(100% - 40px)}
.hero{padding:48px 0 36px}
.hero h1{font-size:clamp(30px,6vw,38px);line-height:1.4}
.hero h1 em{display:block}
.hero-lede{max-width:440px;margin-top:14px;font-size:16px}
.check-form{margin-top:24px;min-height:62px;padding:6px 6px 6px 15px;gap:10px}
.check-form .btn{min-height:48px;padding-inline:18px;font-size:16px}
.check-form input{font-size:16px}
.check-form > .ico{width:20px;height:20px}
.check-info{flex-direction:column;align-items:center;gap:5px}
.hero-secondary{margin-top:20px}
.preview{box-shadow:0 0 0 4px #14243275,0 18px 50px #01071255}
.preview-head{min-height:61px;padding:13px 20px;gap:10px}
.preview-name{gap:9px}
.preview-name h2{font-size:18px}
.preview-name > .ico{display:none}
.preview-meta{gap:8px;font-size:13px}
.preview-lead{padding:24px 21px 25px}
.preview-lead h3{font-size:clamp(24px,5.25vw,30px)}
.hero-scope{font-size:15px}
.score{margin-top:19px;grid-template-columns:154px minmax(0,1fr);gap:20px}
.score-value strong{font-size:39px}
.score-note{padding-inline:12px}
.score-note-top{font-size:14px}
.score-note-top strong{font-size:17px}
.score-note p{font-size:13px}
.priority{grid-template-columns:1fr;gap:15px;padding:21px}
.zero-block{border-right:0;padding:0}
.zero-block svg{height:16px;margin-top:7px}
.zero-top strong{font-size:24px}
.zero-top span{font-size:15px}
.priority .text-link{grid-column:1;justify-self:start}
.priority h3{font-size:21px}
.priority p{font-size:16px}
.comparison{padding:22px 20px 23px}
.comparison h3{font-size:21px}
.preview-foot{padding:21px 0 0;gap:17px}
.home-section{padding-top:62px}
.section-head{margin-bottom:21px}
.section-head > p:last-child:not(.kicker){font-size:16px}
.section-head h2{font-size:28px}
.split-head{margin-bottom:22px}
.panel-title{font-size:21px}
.flow-step,.flow-step:first-child,.flow-step:last-child{grid-template-columns:100px minmax(0,1fr);padding:17px 0;gap:20px}
.flow-visual{width:100px;height:85px}
.flow-visual > svg{width:100px;height:auto}
.flow-copy h3{font-size:18px}
.flow-step:not(:last-child)::after{left:50px}
.flow-step:not(:last-child)::before{left:46px}
.flow-number{font-size:32px;top:10px}
.flow-number small{font-size:17px}
.flow-cells{left:1px;right:1px;gap:2px;height:17px;bottom:14px}
.scope-strip{margin-top:23px;padding-inline:21px;border-radius:16px}
.scope-strip > div{padding-block:21px}
.results-grid{gap:16px}
.result-card{padding:22px 21px}
.result-card .panel-title{font-size:21px}
.result-card .result-label{margin-bottom:13px}
.q-options label{padding-inline:16px}
.plot{margin:20px 0 0}
.qplot,.question-figure:has(#q-chat:checked) .qplot,.question-figure:has(#q-claude:checked) .qplot{display:grid;grid-template-columns:1fr;gap:0;height:auto;background:none;border:0}
.qcol{display:grid;grid-template-columns:102px minmax(0,1fr);align-items:center;padding-right:29px;height:38px}
.qcol::before{content:"";position:absolute;left:102px;right:29px;height:12px;border-radius:3px;background:#223147}
.qname{position:static;grid-column:1;grid-row:1;padding-right:8px;text-align:left;font-size:14px;line-height:1.4}
.qname span{display:inline}
.qfill{position:relative;grid-column:2;grid-row:1;left:auto;bottom:auto;width:calc(100% * var(--value) / var(--total));height:12px;border-radius:3px;background:linear-gradient(90deg,#278c7e,var(--mint));transition:width .25s ease-out}
.qfill b{top:50%;bottom:auto;left:calc(100% + 9px);transform:translateY(-50%);text-align:left;width:auto;font-size:15px}
.qcol.problem .qfill::after,.axis{display:none}
.chart-callout{margin-top:17px}
.source-figure{grid-template-columns:155px minmax(0,1fr);gap:20px}
.source-dial{width:155px}
.source-legend{gap:13px}
.source-legend li{font-size:14px}
.check-figure{gap:24px 23px}
.check-number{font-size:30px}
.check-number small{font-size:15px}
.segments{gap:3px;height:18px}
.fix-card{padding:23px 21px;gap:21px}
.fix-card .panel-title{font-size:23px}
.prompt-paper{padding:17px 16px}
.fix-bottom{flex-direction:column;align-items:flex-start;gap:17px}
.price-table{display:none}
.price-compact{display:block}
.plan-row{padding:22px 21px}
.plan-row + .plan-row{border-top:1px solid var(--line)}
.plan-row.upcoming{background:#0e182680}
.plan-name{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.plan-name h3{display:flex;align-items:center;gap:9px;font-size:20px}
.plan-name > strong{font:750 26px/1.35 var(--numbers);letter-spacing:-.045em;white-space:nowrap}
.plan-name > strong small{font-size:15px;color:var(--soft);margin-left:3px}
.plan-row dl{display:grid;grid-template-columns:1fr 1fr;gap:12px 22px;margin-top:17px}
.plan-row dl > div{display:flex;justify-content:space-between;align-items:center;gap:6px}
.plan-row dt{color:var(--muted);font-size:14px}
.plan-row dd{color:var(--soft);font-size:16px;font-weight:650;white-space:nowrap}
.plan-row dd.mint{color:var(--mint-light)}
.price-included{padding:22px 21px}
.price-included ul{grid-template-columns:1fr}
.price-extra{grid-template-columns:1fr;gap:21px}
.price-foot{align-items:flex-start;flex-direction:column;gap:17px}
.trust{padding-block:28px;gap:27px}
.trust-list li{grid-template-columns:42px minmax(0,1fr);gap:14px}
.trust-icon{width:42px;height:42px;border-radius:12px}
.trust-icon .ico{width:21px;height:21px}
.tools-section{padding-top:60px}
.tools-panel{padding:23px 21px;gap:20px}
.tools-panel h2{font-size:23px}
.registered{align-items:flex-start;flex-direction:column;padding-top:28px}
.footer{margin-top:60px}
.footer-grid{grid-template-columns:repeat(2,1fr);gap:26px 24px;padding-top:30px}
}
@media (max-width:500px){
.top-inner{min-height:62px}
.brand{font-size:22px}
.brand-area{gap:10px}
.example{font-size:13px;padding:4px 8px}
.hero{padding-top:42px;padding-bottom:32px}
.hero h1{font-size:clamp(29px,8.1vw,35px)}
.hero-lede{max-width:350px}
.hero-lede .models{display:block}
.check-form{gap:9px;padding-left:13px;border-radius:14px}
.check-form .btn{gap:5px;padding-inline:13px;font-size:15px}
.check-form .btn .ico{width:17px;height:17px}
.check-form > .ico{width:18px;height:18px}
.check-info{font-size:14px}
.hero-secondary{flex-wrap:wrap;gap:10px 12px}
.hero-secondary .btn{font-size:14px;padding-inline:15px}
.hero-secondary .mini{font-size:13px}
.panel,.preview{border-radius:16px}
.preview-head{border-radius:16px 16px 0 0;padding:13px 17px}
.preview-name{gap:8px}
.preview-name h2{font-size:17px}
.preview-meta time{display:none}
.preview-meta .tag{padding-inline:8px}
.preview-lead{padding:22px 17px 23px}
.preview-lead h3{font-size:clamp(22px,6.1vw,27px)}
.hero-scope{margin-top:8px;font-size:14px}
.score{margin-top:19px;grid-template-columns:113px minmax(0,1fr);gap:14px}
.score-value{gap:2px}
.score-value strong{font-size:32px}
.score-value small{font-size:13px}
.score-note{padding:9px 10px}
.score-note-top{font-size:13px;gap:5px}
.score-note-top strong{font-size:15px;white-space:nowrap}
.score-note p{font-size:13px;line-height:1.5;margin-top:4px}
.score-notes{gap:8px}
.score-note-top .desktop-word{display:none}
.priority{padding:20px 18px 21px}
.priority h3{font-size:20px}
.priority .text-link{width:100%}
.comparison{border-radius:0 0 16px 16px;padding-inline:17px}
.comparison h3{font-size:20px}
.rival{grid-template-columns:70px minmax(0,1fr) 43px;gap:9px;padding-inline:7px;font-size:14px}
.rival > b{font-size:15px}
.comparison-foot{font-size:14px}
.preview-foot .text-link{justify-content:center}
.section-head h2{font-size:26px}
.section-head .kicker{font-size:14px;margin-bottom:10px}
.kicker{flex-wrap:wrap}
.flow-step,.flow-step:first-child,.flow-step:last-child{grid-template-columns:87px minmax(0,1fr);gap:16px;padding-block:20px}
.flow-visual{width:87px;height:78px}
.flow-visual > svg{width:87px}
.flow-step:not(:last-child)::after{left:43px}
.flow-step:not(:last-child)::before{left:39px}
.flow-number{top:9px;font-size:29px}
.flow-number small{font-size:16px}
.flow-cells{bottom:13px}
.flow-copy p{font-size:16px}
.flow-note{font-size:14px}
.result-card{padding-inline:20px}
.q-options{display:flex;width:100%}
.q-options label{flex:1;padding-inline:11px}
.qcol{grid-template-columns:95px minmax(0,1fr)}
.qcol::before{left:95px}
.qname{font-size:14px}
.source-figure{grid-template-columns:1fr;gap:20px;margin:23px 0}
.source-dial{width:min(190px,75%);margin-inline:auto}
.source-legend{gap:12px}
.source-legend li{font-size:15px}
.source-legend li b{font-size:17px}
.model-label{flex-wrap:wrap;gap:5px 10px}
.model-row{grid-template-columns:88px minmax(0,1fr) 40px 48px;gap:8px;font-size:14px}
.model-row b{font-size:16px}
.model-row small{font-size:13px}
.check-figure{gap:21px 18px}
.check-item h4{font-size:16px}
.check-number{font-size:28px}
.check-number small{font-size:14px}
.segments{gap:3px;height:18px}
.check-item p{font-size:13px}
.fix-card .panel-title{font-size:22px}
.prompt-paper .btn{width:100%}
.fix-bottom .btn{width:100%}
.price-foot .section-actions{width:100%}
.price-foot .section-actions .btn{flex:1 1 auto}
.price-extra > div{gap:10px}
.trust .section-actions{gap:10px}
.trust-list h3{font-size:18px}
.tool-actions .btn{padding-inline:12px}
.tool-form{padding-left:12px;gap:8px}
.tool-form .btn{padding-inline:14px;font-size:14px}
.registered .section-actions{width:100%;gap:10px}
.registered .btn{justify-content:flex-start;width:100%}.registered .btn .ico:not(.reg-check){margin-left:auto}
.dialog-inner{padding:21px}
.footer-grid{gap:22px 16px}
}
@media (max-width:360px){
.wrap{width:calc(100% - 32px)}
.hero h1{font-size:28px}
.check-form{gap:6px;padding-left:11px}
.check-form > .ico{display:none}
.check-form .btn{padding-inline:12px}
.hero-secondary{flex-direction:column}
.preview-lead{padding-inline:15px}
.score{grid-template-columns:100px minmax(0,1fr);gap:13px}
.score-value strong{font-size:29px}
.score-value small{font-size:13px}
.score-note{padding-inline:8px}
.score-note-top{flex-wrap:wrap;gap:1px 7px}
.priority{padding:18px}
.comparison{padding-inline:16px}
.flow-step,.flow-step:first-child,.flow-step:last-child{grid-template-columns:75px minmax(0,1fr);gap:14px}
.flow-visual{width:75px}
.flow-visual > svg{width:75px}
.flow-step:not(:last-child)::after{left:37px}
.flow-step:not(:last-child)::before{left:33px}
.result-card{padding-inline:17px}
.q-options label{padding-inline:8px}
.model-row{grid-template-columns:86px minmax(0,1fr) 36px 44px;gap:5px}
.check-figure{grid-template-columns:1fr}
.plan-row{padding-inline:17px}
.plan-row dl{gap:10px 14px}
.plan-row dt{font-size:13px}
.plan-row dd{font-size:15px}
}
@media (prefers-reduced-motion:reduce){
*,*::before,*::after{animation:none !important;transition:none !important;scroll-behavior:auto !important}
}
@media print{
@page{size:A4;margin:14mm}
body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
.wrap{width:100%}
.top{position:static}
.top-inner{min-height:45px}
.main-menu,.top-end,.phone-menu,.skip,.footer,.toast,.check-form,.tool-form,.check-dialog,.btn,.text-link,.hero-secondary,.q-options{display:none !important}
.hero{padding-block:24px}
.home-section,.tools-section{padding-top:40px}
.preview,.panel,.flow-step,.trust-list li,.price-extra > div{break-inside:avoid}
.preview{box-shadow:none}
.section-head,.panel-title{break-after:avoid}
.price-table{display:table}
.price-compact{display:none}
.results-grid{display:block}
.results-grid > * + *{margin-top:20px}
}
.tool-form,.tool-form>*{min-width:0}
@media(max-width:360px){
.tool-form{flex-wrap:wrap}
.tool-form{grid-template-columns:minmax(0,1fr)}
.tool-form .btn{width:100%}
}
.main-menu a[aria-current],.top-login[aria-current]{color:var(--mint-light);font-weight:700;position:relative}
.main-menu a[aria-current]::after{content:"";position:absolute;left:0;right:0;bottom:3px;height:2px;border-radius:2px;background:var(--mint)}
.phone-check{display:none}
.subnav{background:#0d1522;border-bottom:1px solid #1e2a3c}
.subnav .wrap{display:flex;align-items:center;gap:6px;padding-block:8px;overflow-x:auto;scrollbar-width:none}
.subnav .wrap::-webkit-scrollbar{display:none}
.subnav a{display:inline-flex;align-items:center;min-height:44px;padding:7px 15px;border:1px solid transparent;border-radius:10px;color:var(--soft);font-size:15px;font-weight:600;white-space:nowrap;flex:none}
.subnav a:hover{border-color:var(--line-bright);color:var(--text)}
.subnav a[aria-current]{background:var(--mint-bg);border-color:var(--mint-line);color:var(--mint-light)}
.subnav .out{margin-left:auto;color:var(--muted)}
.phone-links .two-links{display:grid;grid-template-columns:1fr 1fr;gap:0 18px;margin-top:12px}
.phone-links .two-links a{font-size:15px;font-weight:500;color:var(--soft)}
.footer-grid.wide{grid-template-columns:1.3fr repeat(5, 1fr)}
.footer-brand p + p{margin-top:4px}
@media (max-width:980px){
.phone-check{display:inline-flex;margin-left:auto}
.phone-menu{margin-left:0}
.top-inner{gap:12px}
.footer-grid.wide{grid-template-columns:repeat(5, 1fr)}
}
@media (max-width:720px){
.footer-grid.wide{grid-template-columns:repeat(2, 1fr)}
.subnav .wrap{width:100%;padding-inline:20px;-webkit-mask-image:linear-gradient(90deg, #000 calc(100% - 44px), #0003);mask-image:linear-gradient(90deg, #000 calc(100% - 44px), #0003)}
.subnav a{padding-inline:12px;font-size:14px}
.subnav .out{margin-left:0;margin-right:30px}
}
.goto{padding-top:78px}
.goto > h2{font-size:25px;margin-bottom:18px}
.go-grid{display:grid;grid-template-columns:repeat(auto-fit, minmax(min(270px, 100%), 1fr));gap:14px}
.go{display:grid;grid-template-columns:42px minmax(0, 1fr) 20px;gap:14px;align-items:center;min-height:84px;padding:15px 18px;text-align:left;border:1px solid #35465e;border-radius:16px;background:#131f2f;transition:border-color .15s, background-color .15s;width:100%}
.go:hover{border-color:var(--mint);background:#15282f}
.go b{display:block;font-size:17px;line-height:1.45}
.go small{display:block;margin-top:2px;font-size:14px;line-height:1.5;color:var(--muted)}
.go > .ico{color:var(--mint)}
.go.main{background:var(--mint-bg);border-color:#3b8876}
.goto + .last-call{margin-top:40px}
.sym{display:grid;place-items:center;width:50px;height:50px;border-radius:15px;background:#193435;color:var(--mint);margin-bottom:17px;flex:none}
.sym .ico{width:27px;height:27px}
.sym.cool{background:#1c2c44;color:#b3c9ef}
.sym.warm{background:#35291f;color:var(--amber)}
.sym.small{width:42px;height:42px;border-radius:12px;margin:0}
.sym.small .ico{width:22px;height:22px}
`;
