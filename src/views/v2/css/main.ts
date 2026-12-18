// 새 디자인(12/15 확정) 모양: 조사 소개·무료 점검·요금·연구·운영자 소개 등 대부분의 새 페이지. 바탕은 design/mockup-v1/New*.html 과 design/mockup-v2/kit.css
export const CSS_MAIN = String.raw`
:root{color-scheme:dark;--bg:#0b111c;--panel:#111b29;--panel-deep:#0e1724;--raised:#182537;--line:#2b3a50;--line-bright:#40536d;--text:#f1f5fc;--soft:#c5d1e1;--muted:#a5b6cd;--mint:#56e6c0;--mint-light:#9bf4d9;--mint-bg:#12332f;--mint-line:#286858;--amber:#ffca82;--amber-bg:#35291f;--coral:#ff9ba5;--violet:#b7acff;--blue:#8ba9de;--other:#8096b7;--track:#233248;--ink:#06251e;--radius:20px;--small-radius:12px;--font:"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif;--numbers:Inter, "Segoe UI", Arial, var(--font)}
*{box-sizing:border-box}
html{scroll-padding-top:88px;-webkit-text-size-adjust:100%}
body{margin:0;font-family:var(--font);font-size:16px;font-weight:400;line-height:1.65;letter-spacing:-.025em;word-break:keep-all;overflow-wrap:anywhere;background:var(--bg);color:var(--text);font-variant-numeric:tabular-nums}
body,button,input{-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
button,input,summary{font:inherit}
button,summary,label,input[type="checkbox"]{cursor:pointer}
button{color:inherit;letter-spacing:inherit;border:0;background:none;padding:0}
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
ul,ol{padding:0;list-style:none}
small{font-size:14px}
.num{font-family:var(--numbers);letter-spacing:-.025em}
.mint{color:var(--mint)}
.amber{color:var(--amber)}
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
.text-link{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:9px 15px;border:1px solid var(--mint-line);border-radius:999px;background:#56e6c00d;color:var(--mint);font-weight:650;font-size:15px;line-height:1.5}
.text-link:hover{background:var(--mint-bg);border-color:var(--mint);color:var(--mint-light)}
.text-link .ico{width:16px;height:16px}
.tag{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:7px;border:1px solid var(--line);background:var(--raised);color:var(--soft);font-size:13px;line-height:1.5;font-weight:650;white-space:nowrap}
.tag.good{background:var(--mint-bg);border-color:var(--mint-line);color:var(--mint-light)}
.tag.warn{background:var(--amber-bg);border-color:#645038;color:var(--amber)}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);min-width:0}
.pad{padding:30px 32px}
.panel-title{font-size:22px;line-height:1.45}
.panel-desc{margin-top:8px;color:var(--muted)}
.with-js{display:none !important}
.js .with-js{display:inline-flex !important}
.js .with-js[hidden]{display:none !important}
details > summary{list-style:none;display:flex;justify-content:space-between;align-items:center;gap:16px;min-height:48px;color:var(--soft);font-size:15px;font-weight:650;line-height:1.5}
details > summary::-webkit-details-marker{display:none}
details > summary:not(.menu-trigger)::after{content:"";flex:0 0 8px;width:8px;height:8px;border-right:1.8px solid currentColor;border-bottom:1.8px solid currentColor;transform:rotate(45deg);margin:0 4px 4px 0}
details[open] > summary:not(.menu-trigger)::after{transform:rotate(225deg);margin-top:8px}
details > summary:hover{color:var(--mint)}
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
.overview{position:relative;background:radial-gradient(ellipse 420px 350px at calc(50% + 320px) 42%,#16473e45,transparent 96%), radial-gradient(ellipse 400px 300px at 7% 25%,#14332f35,transparent), linear-gradient(180deg,#0d1522,var(--bg) 100%)}
.hero{display:grid;grid-template-columns:1fr 1.03fr;gap:54px;align-items:center;padding:53px 0 35px}
.intro{min-width:0}
.kicker{display:flex;align-items:center;gap:10px;margin-bottom:12px;font-size:15px;font-weight:700;letter-spacing:-.01em;color:var(--mint)}
.kicker .num{font-size:14px;letter-spacing:.04em}
.kicker::before{content:"";display:block;width:20px;height:2px;background:var(--mint)}
.intro .kicker{margin-bottom:17px}
.intro h1{font-size:clamp(35px,3.58vw,46px);line-height:1.32;font-weight:780}
.intro h1 em{color:var(--mint)}
.intro-copy{max-width:490px;margin-top:19px;font-size:18px;color:var(--soft);line-height:1.75}
.hero-actions{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin-top:27px}
.hero-actions .btn{min-height:52px;padding-inline:18px}
.hero-actions .primary{padding-inline:23px;font-size:16px}
.hero-facts{margin-top:17px;display:flex;align-items:center;gap:8px 18px;flex-wrap:wrap}
.hero-facts span{display:inline-flex;align-items:center;gap:5px;font-size:14px;color:var(--muted)}
.hero-facts .ico{width:16px;height:16px;color:var(--mint)}
.hero-facts strong{color:var(--soft)}
.tester{position:relative;isolation:isolate;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 6px;padding:24px 26px 22px;background:radial-gradient(ellipse 250px 210px at 24% 62%,#17403770,transparent), linear-gradient(135deg,#152234,#101b2a 76%);border-color:#344b5d;box-shadow:0 20px 55px #02081035}
.tester::before{content:"";height:1px;position:absolute;left:11%;right:11%;top:-1px;background:linear-gradient(90deg,transparent,#51c9ac8a,transparent)}
.test-caption{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:15px}
.test-caption strong{font-size:20px;line-height:1.4;letter-spacing:-.04em}
.test-opt + label{display:flex;justify-content:center;align-items:center;min-height:46px;padding:7px 6px;color:var(--soft);background:#101a28;border:1px solid #33455d;border-radius:9px;font-size:15px;font-weight:600;text-align:center}
.test-opt + label:hover{border-color:#668ca1}
.test-opt:checked + label{background:#153a34;border-color:#368c76;color:var(--mint-light);font-weight:750}
.test-opt:focus-visible + label{outline:3px solid var(--mint-light);outline-offset:3px}
.case{grid-column:1/-1;display:none;min-width:0}
#case-a:checked ~ #answer-a,#case-b:checked ~ #answer-b,#case-c:checked ~ #answer-c{display:block}
.sample-question{display:flex;gap:10px;align-items:flex-start;margin-top:19px;min-height:53px;font-size:17px;font-weight:650;line-height:1.55}
.sample-question .ico{margin-top:3px;color:var(--muted)}
.sample-result{display:grid;grid-template-columns:148px minmax(0,1fr);align-items:center;gap:25px;padding:4px 0 14px}
.result-ring{position:relative;width:100%;aspect-ratio:1}
.result-ring svg{width:100%;height:100%}
.result-ring .ring-track{fill:none;stroke:#283e48;stroke-width:13}
.result-ring .ring-value{fill:none;stroke:var(--mint);stroke-width:13;filter:drop-shadow(0 0 5px #56e6c045)}
.ring-label{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
.ring-label strong{font:750 39px/1.15 var(--numbers);color:var(--mint);letter-spacing:-.055em}
.ring-label strong small{font-size:20px;color:var(--muted);font-weight:550}
.ring-label > span{font-size:13px;color:var(--soft)}
.case.zero .ring-label strong{color:var(--amber)}
.model-results{display:grid;gap:14px}
.model-top{display:flex;justify-content:space-between;align-items:center;gap:6px}
.model-top span{font-size:15px;font-weight:600;color:var(--soft)}
.model-top strong{font:700 18px/1.3 var(--numbers);color:var(--mint-light)}
.case.zero .model-top strong{color:var(--amber)}
.cells{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;margin-top:7px}
.cells i{height:17px;border-radius:3px;background:#2a3b51;border:1px solid #40536c}
.cells i.on{border-color:transparent;background:linear-gradient(145deg,#67ebc8,#33bc9f)}
.case.zero .cells i{border-color:#7d6040;background:#3d3125}
.test-unit{font-size:13px;line-height:1.5;color:var(--muted)}
.test-insight{display:flex;gap:10px;align-items:flex-start;padding:12px 15px;border-radius:10px;background:#0e1927;border:1px solid var(--line);color:var(--soft);font-size:15px;line-height:1.6}
.test-insight .ico{color:var(--mint);margin-top:3px}
.case.zero .test-insight{background:#2b251f;border-color:#604a34;color:#f0ddc6}
.case.zero .test-insight .ico{color:var(--amber)}
.scope-strip{display:grid;grid-template-columns:50px minmax(0,1fr) auto;gap:20px;align-items:center;padding:21px 26px;background:linear-gradient(110deg,#13232e,#111b29 80%);border:1px solid #2d4252;border-radius:16px}
.scope-symbol{display:grid;place-items:center;width:50px;height:50px;border-radius:15px;background:#193435;color:var(--mint)}
.scope-symbol .ico{width:28px;height:28px}
.scope-strip h2{font-size:20px;letter-spacing:-.04em}
.scope-strip p{margin-top:4px;color:var(--muted);font-size:16px}
.scope-strip .text-link{padding-inline:22px}
.section{padding-top:82px}
.section-head{margin-bottom:26px;max-width:940px}
.section-head h2{font-size:clamp(28px,2.65vw,36px);line-height:1.38}
.section-head > p:last-child:not(.kicker){margin-top:11px;font-size:17px;color:var(--muted)}
.summary-layout{display:grid;grid-template-columns:1fr 1.02fr;align-items:center;gap:45px}
.comparison{padding:24px 25px 22px;background:linear-gradient(140deg,#142031,#101a29)}
.comparison-head{display:flex;gap:12px;align-items:flex-start;justify-content:space-between}
.comparison-head .example{margin-top:2px}
.comparison-caption{margin-top:7px;color:var(--muted);font-size:14px}
.rivals{display:grid;gap:3px;margin:19px 0 12px}
.rival{display:grid;grid-template-columns:83px minmax(0,1fr) 52px;gap:12px;align-items:center;min-height:35px;padding:4px 10px;color:var(--soft);border:1px solid transparent;border-radius:8px;font-size:15px;line-height:1.4}
.rival > b{text-align:right;font:650 16px/1.3 var(--numbers)}
.rival.self{padding-block:8px;border-color:var(--mint-line);background:linear-gradient(90deg,#153b35,#12302e);color:var(--mint-light);font-weight:750}
.rival.self > b{color:var(--mint)}
.bar{position:relative;display:block;width:100%;height:10px;border-radius:3px;background:var(--track);overflow:hidden}
.bar > i{display:block;width:calc(100% * var(--n) / var(--all));height:100%;border-radius:inherit;background:linear-gradient(90deg,#536e94,#91a6c6)}
.self .bar{background:#244640}
.self .bar > i{background:linear-gradient(90deg,#278c7e,var(--mint))}
.comparison-foot{border-top:1px solid var(--line);padding-top:14px;color:var(--muted);font-size:14px}
.what-list{display:grid}
.what-list li{display:grid;grid-template-columns:35px minmax(0,1fr);gap:15px;padding:16px 0}
.what-list li:first-child{padding-top:0}
.what-list li + li{border-top:1px solid var(--line)}
.what-list .ico{width:26px;height:26px;color:var(--mint);margin:3px 0 0 3px}
.what-list h3{font-size:19px}
.what-list p{margin-top:5px;color:var(--muted);font-size:16px}
.summary-detail .btn{margin-top:6px}
.process-layout{display:grid;grid-template-columns:1.05fr 1fr;gap:40px;align-items:start}
.timeline{padding:3px 0}
.timeline li{position:relative;display:grid;grid-template-columns:40px minmax(0,1fr) auto;align-items:center;gap:16px;padding:15px 0}
.timeline li:first-child{padding-top:0}
.timeline li:last-child{padding-bottom:0}
.timeline li:not(:last-child)::before{content:"";position:absolute;width:1px;top:50%;bottom:-50%;left:19px;background:#354c61}
.timeline li:first-child::before{bottom:-60%}
.step-no{position:relative;z-index:1;width:40px;height:40px;display:grid;place-items:center;border-radius:50%;color:var(--mint-light);border:1px solid var(--mint-line);background:#12302e;font:700 15px/1 var(--numbers)}
.timeline .launch .step-no{background:#263549;border-color:#4b6281;color:var(--text)}
.timeline h3{font-size:18px}
.timeline p{margin-top:4px;color:var(--muted);font-size:16px}
.timeline .btn{font-size:14px;padding-inline:12px;white-space:nowrap}
.change-map{padding:25px 26px;background:linear-gradient(145deg,#142031,#101a28)}
.change-map figcaption{font-size:21px;font-weight:750;letter-spacing:-.045em}
.change-origin{width:fit-content;margin:25px auto 0;display:flex;align-items:center;gap:11px;border:1px solid #3b5068;background:#1a2a3c;border-radius:12px;padding:12px 20px;font-size:16px;font-weight:650}
.change-origin .ico{width:24px;height:24px;color:var(--soft)}
.fork{width:100%;height:46px}
.branch-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.branch{position:relative;min-width:0;padding:17px 15px 19px;background:#101b29;border:1px solid var(--line);border-radius:13px}
.branch.now{background:#112d2d;border-color:#2d6658}
.branch.later{background:#172334;border-color:#364b65}
.branch-heading{display:flex;align-items:center;gap:7px}
.branch-heading .ico{width:21px;height:21px}
.branch h3{font-size:17px}
.branch.now .branch-heading{color:var(--mint-light)}
.branch.later .branch-heading{color:#bed4f6}
.branch ul{display:grid;gap:11px;margin-top:16px}
.branch li{position:relative;padding-left:13px;font-size:16px;line-height:1.55;color:var(--soft)}
.branch li::before{content:"";position:absolute;left:0;top:.65em;width:5px;height:5px;border-radius:50%;background:#8ba9de}
.branch.now li::before{background:var(--mint)}
.map-note{display:flex;gap:9px;margin-top:19px;color:var(--muted);font-size:15px;line-height:1.65}
.map-note .ico{margin-top:3px}
.price-section{padding-top:87px}
.price-heading{display:flex;justify-content:space-between;align-items:end;gap:25px;margin-bottom:26px}
.price-heading .section-head{margin:0}
.price-heading .btn{flex-shrink:0}
.price-board{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1fr) minmax(0,1fr);border:1px solid #34465d;border-radius:20px;overflow:hidden;background:var(--panel)}
.plan{min-width:0;padding:29px 28px 30px;display:flex;flex-direction:column;--plan-main:#aabedb;--plan-start:#57739b;--plan-dim:#2b3a50;--plan-edge:#41546e}
.plan.free{background:#0f1926;--plan-main:#8fa3bf;--plan-start:#4c5f7c;--plan-dim:#1c2839;--plan-edge:#2c3b50}
.plan.basic{border-left:1px solid #34465d}
.plan.standard{background:radial-gradient(ellipse 380px 250px at 100% 0,#1b5d4c60,transparent), linear-gradient(150deg,#132e30,#11232b 72%);box-shadow:inset 0 3px 0 #56e6c0;border-left:1px solid #34715f;--plan-main:#56e6c0;--plan-start:#298e7e;--plan-dim:#23413f;--plan-edge:#38645c}
.plan-title{display:flex;align-items:center;gap:12px;min-height:37px}
.plan-title h3{font-size:25px}
.standard .plan-title h3{color:var(--mint-light)}
.plan-price{margin-top:11px;font:750 42px/1.22 var(--numbers);letter-spacing:-.055em}
.plan-price small{font:650 20px/1.4 var(--font);margin-left:4px}
.plan-description{margin-top:7px;color:var(--soft);font-size:16px}
.metrics{margin-top:24px;padding:21px 0 23px;display:grid;gap:23px;border-block:1px solid #35455b}
.standard .metrics{border-color:#30504d}
.metric-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:9px}
.metric-head dt{font-size:16px;font-weight:600;color:var(--soft)}
.metric-head dd{font:700 23px/1.3 var(--numbers);color:var(--text)}
.metric-head dd small{font:600 15px/1.4 var(--font);margin-left:3px}
.standard .metric-head dd{color:var(--mint-light)}
.question-units{display:grid;grid-template-columns:repeat(20,minmax(0,1fr));gap:4px;height:24px}
.question-units i{border-radius:3px;background:var(--plan-dim);border:1px solid var(--plan-edge)}
.question-units i.on{background:linear-gradient(180deg,var(--plan-main),var(--plan-start));border:0}
.answer-meter{height:24px;display:block;border-radius:5px;background:var(--plan-dim);overflow:hidden}
.answer-meter i{display:block;height:100%;width:calc(100% * var(--n) / 500);background:linear-gradient(90deg,var(--plan-start),var(--plan-main));border-radius:5px}
.site-units{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
.site-units i{display:block;position:relative;height:33px;border-radius:5px;background:var(--plan-dim);border:1px solid var(--plan-edge)}
.site-units i::before{content:"";position:absolute;left:0;right:0;top:8px;border-top:1px solid var(--plan-edge)}
.site-units i::after{content:"";position:absolute;width:3px;height:3px;left:5px;top:3px;border-radius:50%;background:var(--plan-edge);box-shadow:5px 0 var(--plan-edge)}
.site-units i.on{background:#293e58;border-color:var(--plan-main)}
.standard .site-units i.on{background:#1b4a42}
.site-units i.on::before{border-color:var(--plan-main)}
.site-units i.on::after{background:var(--plan-main);box-shadow:5px 0 var(--plan-main)}
.site-units i.on span{display:block;position:absolute;left:17%;top:15px;width:66%;height:3px;border-radius:2px;background:var(--plan-main)}
.site-units i.on span::after{content:"";position:absolute;top:7px;width:66%;height:3px;border-radius:2px;background:var(--plan-main)}
.metric-head .no{font:600 16px/1.6 var(--font);color:var(--muted)}
.check-units{display:grid;grid-template-columns:repeat(19,minmax(0,1fr));gap:4px;height:24px}
.check-units i{border-radius:50%;width:100%;max-width:11px;aspect-ratio:1;align-self:center;background:var(--plan-dim);border:1px solid var(--plan-edge)}
.check-units i.on{background:var(--plan-main);border-color:var(--plan-main)}
.model-units p{margin:0 0 6px;font-size:14px;line-height:1.5;color:var(--muted)}
.model-units ul + p{margin-top:12px}
.model-units ul{display:grid;gap:5px;margin:0;padding:0;list-style:none}
.model-units li{position:relative;isolation:isolate;display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:32px;padding:4px 10px;border-radius:6px;overflow:hidden;font-size:15px;line-height:1.4;color:var(--muted);background:var(--plan-dim)}
.model-units li.on{color:var(--text)}
.model-units li.on::before{content:"";position:absolute;z-index:-1;inset:0 auto 0 0;width:calc(100% * var(--n) / 80);background:var(--plan-fill)}
.model-units small{font-size:13px;color:inherit;opacity:.8}
.model-units b{font:700 15px/1.4 var(--numbers);white-space:nowrap}
.plan{--plan-fill:#3c5475}
.plan.standard{--plan-fill:#1f6657}
.plan-repeat{margin:16px 0 20px;color:var(--soft);font-size:16px}
.plan .btn{margin-top:auto;width:100%;min-height:52px;font-size:16px}
.price-unit-note{margin-top:15px;font-size:15px;line-height:1.7;color:var(--muted)}
.price-unit-note p + p{margin-top:3px}
.future-plan{display:grid;grid-template-columns:minmax(130px,.7fr) minmax(150px,.9fr) 2.6fr;gap:24px;align-items:center;margin-top:18px;padding:23px 30px;background:#101926}
.future-plan .plan-title h3{font-size:21px}
.future-price{font:700 26px/1.4 var(--numbers);color:var(--soft)}
.future-price small{font:600 16px/1.4 var(--font)}
.future-info{color:var(--soft);font-size:16px}
.future-info p + p{margin-top:5px;font-size:15px;color:var(--muted)}
.future-info .btn{margin-top:12px}
.included{margin-top:35px}
.included h3{font-size:23px}
.included ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 40px;margin-top:15px}
.included li{padding:13px 0;border-bottom:1px solid var(--line);display:flex;align-items:flex-start;gap:12px;color:var(--soft);font-size:16px}
.included li .ico{color:var(--mint);margin-top:4px}
.compare{margin-top:44px}
.compare h2{font-size:27px;line-height:1.4}
.compare table{width:100%;margin-top:18px;border-collapse:separate;border-spacing:0;table-layout:fixed;border:1px solid var(--line);border-radius:16px;background:var(--panel)}
.compare th,.compare td{padding:13px 12px;text-align:center;vertical-align:middle;border-top:1px solid var(--line);font-size:16px;line-height:1.5}
.compare th[scope=row]{width:34%;padding-left:24px;text-align:left;font-weight:500;color:var(--soft)}
.compare td{color:var(--text);font-weight:600}
.compare td .ico{display:block;width:20px;height:20px;margin:0 auto;color:var(--mint)}
.compare .dash{color:#5d6f88;font-weight:500}
.compare small{display:block;font-size:14px;font-weight:500;color:var(--muted)}
.compare td strong{color:var(--mint-light);font-size:18px}
.compare th strong{color:var(--text);font-weight:700}
.compare thead th,.compare thead td{position:sticky;top:var(--bar,69px);z-index:2;border-top:0;border-bottom:1px solid #34465d;background:#142131;font-size:17px;font-weight:700}
.compare thead tr > :first-child{width:34%;border-radius:16px 0 0 0}
.compare thead tr > :last-child{border-radius:0 16px 0 0}
.compare thead b{display:block;margin-top:2px;font:700 18px/1.4 var(--numbers);letter-spacing:-.03em;color:var(--text)}
.compare thead .pick{color:var(--mint-light);box-shadow:inset 0 3px 0 var(--mint)}
.compare .cap th{padding:22px 24px 9px;text-align:left;font-size:15px;font-weight:700;color:var(--mint-light);background:#0f1a28}
.compare .later{color:var(--muted)}
.compare thead .later b{color:var(--soft)}
.compare td.later .ico,.compare td.later strong{color:#8fa3bf}
.not-yet{display:block;font:500 13px/1.4 var(--font);letter-spacing:-.03em;color:var(--amber)}
.metric-head .not-yet{display:inline;margin-left:6px}
.compare .soon{font-size:14px;font-weight:500;color:var(--muted)}
.compare-go{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:12px;margin-top:16px}
.included > .text-link{margin-top:8px}
.again{margin-top:25px;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:25px;padding:23px 27px;background:#121e2c}
.again h3{font-size:19px}
.again p{margin-top:6px;color:var(--soft)}
.disclosures{display:grid;grid-template-columns:1.12fr 1fr;border-block:1px solid var(--line)}
.disclosure{padding:25px 30px 25px 0;display:flex;align-items:start;gap:15px}
.disclosure:nth-child(even){padding-left:30px;padding-right:0;border-left:1px solid var(--line)}
.disclosure:nth-child(n+3){border-top:1px solid var(--line)}
.disclosure > .ico{width:24px;height:24px;margin-top:3px;color:var(--blue)}
.disclosure h3{font-size:19px}
.disclosure p{color:var(--muted);margin-top:7px;font-size:16px}
.disclosure p + p{margin-top:12px}
.disclosure .text-link{margin-top:13px}
.refund{position:relative;padding:26px 30px;margin-top:22px;background:linear-gradient(120deg,#182431,#111d2b)}
.refund-top{display:flex;align-items:center;justify-content:space-between;gap:15px}
.refund h3{font-size:22px}
.refund-line{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;margin-top:25px}
.refund-line i{display:block;height:3px;background:var(--mint)}
.refund-line i:first-child{border-radius:5px 0 0 5px}
.refund-line i:last-child{background:#b18b5c;border-radius:0 5px 5px 0}
.start-label{display:flex;align-items:center;gap:7px;padding:7px 15px;font-size:15px;font-weight:700;color:var(--text);border-radius:9px;background:#25364b;border:1px solid #49607e}
.refund-sides{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));margin-top:13px}
.refund-sides > div{text-align:center;padding:0 15px}
.refund-sides span{font-size:15px;color:var(--muted)}
.refund-sides strong{display:block;margin-top:3px;font-size:21px;line-height:1.5}
.refund > p{color:var(--soft);font-size:16px;margin-top:23px;text-align:center}
.faq-layout{display:grid;grid-template-columns:.78fr 1.65fr;gap:60px;align-items:start}
.faq-layout .section-head{margin:0}
.faq{border-top:1px solid var(--line-bright)}
.faq details{border-bottom:1px solid var(--line)}
.faq summary{min-height:75px;padding:17px 3px;color:var(--text);font-size:18px}
.faq details[open] summary{color:var(--mint-light)}
.faq-answer{padding:0 28px 23px 3px;color:var(--soft);font-size:16px}
.faq-answer p + p{margin-top:12px}
.faq-answer .text-link{margin-top:15px}
.contact{margin-top:40px;padding:25px 28px;display:flex;justify-content:space-between;align-items:center;gap:25px;flex-wrap:wrap}
.contact h3{font-size:21px}
.contact p{color:var(--muted);margin-top:5px}
.contact-actions{display:flex;flex-wrap:wrap;gap:9px}
.last-call{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:30px;margin-top:65px;padding:32px;border-color:#2c5c54;background:radial-gradient(ellipse 400px 200px at 0 100%,#19544570,transparent), linear-gradient(115deg,#142d30,#122131)}
.last-call h2{font-size:26px}
.last-call p{margin-top:8px;color:var(--soft)}
.last-actions{display:flex;gap:10px;flex-wrap:wrap}
.last-actions .btn{min-height:50px}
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
.hero{gap:30px}
.intro h1{font-size:clamp(32px,3.55vw,40px)}
.intro-copy{font-size:17px}
.hero-actions .btn{padding-inline:14px}
.hero-actions .primary{padding-inline:17px}
.tester{padding-inline:21px}
.sample-result{grid-template-columns:132px minmax(0,1fr);gap:19px}
.summary-layout,.process-layout{gap:28px}
.rival{grid-template-columns:75px minmax(0,1fr) 48px;gap:9px}
.change-map{padding-inline:20px}
.branch{padding-inline:12px}
.branch-heading{align-items:flex-start}
.branch-heading .ico{margin-top:2px}
.timeline li{gap:12px}
.plan{padding-inline:22px}
.check-units{gap:3px}
.pad{padding-inline:24px}
}
@media (max-width:980px){
.main-menu,.top-end{display:none}
.phone-menu{display:block}
.top-inner{min-height:62px}
.hero{grid-template-columns:1fr;gap:30px;padding-top:39px}
.intro h1{font-size:40px}
.intro-copy{max-width:660px}
.hero-actions .btn{padding-inline:20px}
.tester{padding:25px 28px}
.sample-question{min-height:0}
.sample-result{grid-template-columns:165px minmax(0,1fr);gap:34px;padding-block:18px}
.model-results{max-width:440px}
.section,.price-section{padding-top:65px}
.summary-layout,.process-layout{grid-template-columns:1fr;gap:27px}
.rival{grid-template-columns:100px minmax(0,1fr) 56px;min-height:38px}
.what-list li{padding-block:18px}
.change-map{padding:26px 28px}
.branch{padding:19px 20px}
.timeline li{gap:19px}
.timeline .btn{padding-inline:18px}
.future-plan{grid-template-columns:1fr auto;gap:10px 20px}
.future-info{grid-column:1/-1}
.plan-price{font-size:36px}
.plan{padding-inline:24px}
.question-units{gap:3px}
.faq-layout{grid-template-columns:1fr;gap:21px}
.last-call{grid-template-columns:1fr;gap:20px}
.footer-grid{grid-template-columns:repeat(4,1fr)}
.footer-brand{grid-column:1/-1}
}
@media (max-width:820px){
.wrap{width:calc(100% - 48px)}
.scope-strip{gap:16px;padding:20px}
.price-board{grid-template-columns:repeat(2,minmax(0,1fr))}
.plan.free{grid-column:1/-1;border-bottom:1px solid #34465d}
.plan.basic{border-left:0}
.plan.free .nil{display:none}
.plan.free .metrics{margin-top:15px;padding-block:16px}
.plan{padding-inline:21px}
.included ul{column-gap:22px}
.disclosures{grid-template-columns:1fr}
.disclosure,.disclosure:nth-child(even){padding:22px 0;border-left:0}
.disclosure + .disclosure{border-top:1px solid var(--line)}
}
@media (max-width:720px){
.wrap{width:calc(100% - 40px)}
.hero{padding-top:30px;padding-bottom:23px;gap:27px}
.intro h1{font-size:clamp(28px,6.3vw,38px)}
.intro-copy{font-size:16px;margin-top:15px}
.intro .kicker{margin-bottom:12px}
.hero-actions{margin-top:22px}
.hero-actions .btn{min-height:49px;padding-inline:15px}
.tester{padding:21px 20px}
.test-caption strong{font-size:19px}
.sample-result{grid-template-columns:135px minmax(0,1fr);gap:20px}
.scope-strip{grid-template-columns:39px minmax(0,1fr);gap:13px}
.scope-symbol{width:39px;height:39px;border-radius:11px}
.scope-symbol .ico{width:23px;height:23px}
.scope-strip h2{font-size:18px}
.scope-strip .text-link{grid-column:2;justify-self:start}
.section,.price-section{padding-top:59px}
.section-head{margin-bottom:21px}
.section-head > p:last-child:not(.kicker){font-size:16px}
.section-head h2{font-size:28px}
.panel-title{font-size:21px}
.comparison{padding:22px 20px 19px}
.what-list li{grid-template-columns:29px minmax(0,1fr);gap:11px}
.what-list .ico{width:23px;height:23px;margin-left:1px}
.summary-detail .btn{width:100%}
.timeline li{gap:12px}
.timeline .btn{padding-inline:11px}
.change-map{padding:22px 20px}
.branch-grid{gap:9px}
.branch{padding:15px 13px}
.branch-heading{flex-direction:column;gap:7px}
.branch li{padding-left:11px}
.price-heading{display:grid;gap:15px;margin-bottom:19px}
.price-heading .btn{justify-self:start}
.plan{padding:23px 17px}
.plan-title{gap:8px}
.plan-title h3{font-size:22px}
.plan-price{font-size:33px}
.plan-price small{font-size:17px}
.plan-description{min-height:53px}
.metrics{gap:21px;margin-top:17px}
.metric-head{flex-wrap:wrap;gap:3px 9px}
.metric-head dd{font-size:20px}
.site-units{gap:5px}
.question-units{gap:2px;height:21px}
.question-units i{border-radius:2px}
.answer-meter{height:21px}
.plan .btn{padding-inline:9px;font-size:15px}
.future-plan{padding:20px}
.future-price{font-size:23px}
.included ul{grid-template-columns:1fr}
.compare h2{font-size:23px}
.compare,.compare table,.compare thead,.compare tbody{display:block}
.compare tr{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid var(--line)}
.compare tbody:first-of-type tr:first-child,.compare thead tr{border-top:0}
.compare thead{position:sticky;top:var(--bar,61px);z-index:2}
.compare thead th{position:static;padding:10px 4px;font-size:14px}
.compare thead .corner{display:none}
.compare thead th:nth-child(2){border-radius:16px 0 0 0}
.compare thead b{font-size:15px}
.compare th,.compare td{border-top:0}
.compare th[scope=row]{grid-column:1/-1;width:auto;padding:12px 16px 0;font-size:15px}
.compare th[scope=row] small{display:inline;margin-left:7px;font-size:13px}
.compare td{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:6px 4px 12px;font-size:15px;line-height:1.4}
.compare td small,.compare thead small{font-size:12px;letter-spacing:-.04em}
.compare td strong{font-size:16px}
.compare .soon{font-size:12px;letter-spacing:-.04em}
.compare .cap{grid-template-columns:1fr}
.compare .cap th{padding:18px 16px 8px}
.compare-go .btn{flex:1 1 140px}
.compare thead b,.compare thead small{white-space:nowrap}
.again{grid-template-columns:1fr;gap:16px;padding:21px}
.again .text-link{justify-self:start}
.refund{padding:21px}
.refund-top{align-items:flex-start;flex-wrap:wrap}
.refund h3{font-size:20px}
.refund-sides > div{padding-inline:8px}
.refund-sides strong{font-size:18px}
.contact{padding:23px 21px;margin-top:27px;gap:18px}
.last-call{padding:24px 22px;margin-top:48px}
.last-call h2{font-size:23px}
.last-actions .btn{flex:1 1 auto}
.pad{padding:23px 21px}
.footer{margin-top:60px}
.footer-grid{grid-template-columns:repeat(2,1fr);gap:26px 24px;padding-top:30px}
}
@media (max-width:500px){
.top-inner{min-height:62px}
.brand{font-size:22px}
.brand-area{gap:10px}
.example{font-size:13px;padding:4px 8px}
.intro h1{font-size:clamp(27px,7.5vw,34px);line-height:1.4}
.hero-actions{display:grid;grid-template-columns:1.4fr 1fr;gap:9px}
.hero-actions .primary{grid-column:1/-1;min-height:51px}
.hero-actions .btn{padding-inline:10px}
.hero-facts{gap:6px 12px}
.hero-facts span{font-size:13px;gap:3px}
.hero-facts .ico{width:15px;height:15px}
.tester{padding:19px 17px 17px;gap:0 5px}
.test-caption{margin-bottom:14px}
.test-caption strong{font-size:18px}
.test-opt + label{font-size:14px;padding-inline:3px}
.sample-question{font-size:16px;gap:8px;margin-top:17px;min-height:50px}
.sample-question .ico{width:17px;height:17px}
.sample-result{grid-template-columns:116px minmax(0,1fr);gap:15px;padding:9px 0 16px}
.ring-label strong{font-size:32px}
.ring-label strong small{font-size:16px}
.ring-label > span{font-size:13px}
.model-results{gap:11px}
.model-top span{font-size:14px}
.model-top strong{font-size:16px}
.cells{gap:4px;margin-top:6px}
.cells i{height:14px}
.test-unit{font-size:13px}
.test-insight{font-size:15px;padding:12px}
.scope-strip{padding:19px 17px}
.scope-strip .text-link{grid-column:1/-1;width:100%}
.section-head h2{font-size:26px}
.section-head .kicker{font-size:14px;margin-bottom:10px}
.panel,.price-board{border-radius:16px}
.comparison-head{flex-wrap:wrap;gap:8px}
.comparison-head .example{order:-1}
.comparison-head h3{width:100%}
.rival{grid-template-columns:70px minmax(0,1fr) 43px;gap:9px;padding-inline:7px;font-size:14px}
.rival > b{font-size:15px}
.timeline li{grid-template-columns:36px minmax(0,1fr);gap:8px 13px;align-items:start;padding-block:14px}
.step-no{width:36px;height:36px;font-size:14px}
.timeline li:not(:last-child)::before{left:17px;top:28px;bottom:-21px}
.timeline li:first-child::before{top:20px}
.timeline h3{padding-top:4px}
.timeline p{margin-top:6px}
.timeline .btn{grid-column:2;justify-self:start;padding-inline:16px}
.change-map{padding:21px 16px}
.change-map figcaption{font-size:20px}
.change-origin{margin-top:21px}
.fork{height:37px}
.branch{padding:14px 11px}
.branch h3{font-size:16px}
.branch ul{gap:14px}
.branch li{font-size:16px;padding-left:0}
.branch li::before{display:none}
.branch li + li{padding-top:11px;border-top:1px solid #34495a}
.branch.now li + li{border-color:#30534c}
.map-note{font-size:15px}
.plan{padding:19px 14px}
.plan-title{gap:4px 7px;min-height:32px;flex-wrap:wrap}
.plan-title h3{font-size:21px}
.plan-title .tag{padding:3px 7px;font-size:13px}
.plan-price{font-size:28px;margin-top:9px;white-space:nowrap}
.plan-price small{font-size:15px;margin-left:2px}
.plan-description{min-height:53px;font-size:16px}
.metrics{padding-block:18px;gap:19px}
.metric-head{display:grid;grid-template-columns:1fr;gap:2px}
.check-units{gap:2px}
.model-units p{font-size:13px}
.model-units li{min-height:42px;padding:4px 8px;gap:4px;font-size:14px;line-height:1.3}
.model-units small{display:block;font-size:12px}
.model-units b{font-size:14px}
.plan.free .plan-description,.plan.free .plan-repeat{min-height:0}
.metric-head dt{font-size:15px}
.metric-head dd{font-size:22px}
.question-units{gap:2px;height:20px}
.site-units{gap:4px}
.site-units i{height:30px}
.site-units i::after{left:3px}
.plan-repeat{margin-block:14px 17px;font-size:15px}
.plan .btn{gap:5px;font-size:14px;min-height:48px;padding-inline:5px}
.plan .btn .ico{width:15px;height:15px}
.future-plan{gap:11px;padding:18px}
.future-plan .plan-title{gap:7px}
.future-plan .plan-title h3{font-size:19px}
.future-price{font-size:21px}
.future-price small{font-size:14px}
.included h3{font-size:21px}
.disclosure{gap:11px}
.disclosure > .ico{width:21px;height:21px}
.disclosure h3{font-size:18px}
.refund{padding-inline:17px}
.refund-line{margin-top:20px}
.start-label{padding:7px 10px;font-size:14px}
.refund-sides span{font-size:14px}
.refund-sides strong{font-size:17px}
.refund > p{text-align:left}
.faq summary{font-size:17px;min-height:67px}
.faq-answer{padding-right:14px}
.contact-actions{display:grid;width:100%;grid-template-columns:1fr 1fr}
.contact-actions .btn{padding-inline:9px;font-size:14px}
.contact-actions .btn:last-child{grid-column:1/-1}
.last-actions{display:grid;grid-template-columns:1fr}
.footer-grid{gap:22px 16px}
}
@media (max-width:360px){
.compare thead b{font-size:13px;letter-spacing:-.05em}
.compare thead th{padding-inline:2px}
.compare td small,.compare thead small{font-size:11px}
.compare td{padding-inline:2px;font-size:14px}
.wrap{width:calc(100% - 32px)}
.intro h1{font-size:25px}
.hero-facts{column-gap:9px}
.tester{padding-inline:14px}
.test-caption{gap:6px}
.test-caption strong{font-size:17px}
.test-opt + label{font-size:13px}
.sample-result{grid-template-columns:100px minmax(0,1fr);gap:12px}
.ring-label strong{font-size:27px}
.ring-label strong small{font-size:15px}
.comparison{padding-inline:16px}
.plan{padding-inline:10px}
.model-units li{padding-inline:6px;font-size:13px;letter-spacing:-.03em}
.model-units b{font-size:13px}
.plan-price{font-size:24px}
.plan-title{gap:5px}
.plan-description{min-height:79px}
.question-units{gap:1px}
.site-units{gap:3px}
.plan .btn .ico{display:none}
.future-plan{grid-template-columns:1fr}
.future-info{grid-column:1}
.branch{padding-inline:9px}
}
@media (prefers-reduced-motion:reduce){
*,*::before,*::after{animation:none !important;transition:none !important;scroll-behavior:auto !important}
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
.ph{padding:46px 0 40px}
.ph.split{display:grid;grid-template-columns:1fr 1.02fr;gap:54px;align-items:center}
.ph.form-split{display:grid;grid-template-columns:minmax(0, 1fr) auto;gap:40px;align-items:end}
.ph h1{font-size:clamp(33px, 3.5vw, 46px);line-height:1.32;font-weight:780}
.ph.calm h1{font-size:clamp(29px, 2.9vw, 38px)}
.ph h1 em{color:var(--mint)}
.ph .lead{margin-top:16px;max-width:640px;font-size:18px;line-height:1.75;color:var(--soft)}
.ph .kicker{margin-bottom:15px}
.ph .crumbs{margin-bottom:12px;font-size:15px;color:var(--muted)}
.ph .kicker .example,.ph .crumbs .example{margin-left:2px}
.ph .crumbs a{display:inline-flex;align-items:center;min-height:44px;color:var(--soft);font-weight:600}
.ph .crumbs a:hover{color:var(--mint)}
.crumbs{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.crumbs .ico{width:14px;height:14px;color:#8498b6}
.body-first{padding-top:34px !important}
.section.tight{padding-top:52px}
.btn.big{min-height:54px;font-size:17px;padding-inline:26px}
.btn.full{width:100%}
.btn[disabled]{opacity:.55;cursor:default}
.acts{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.acts.top-gap{margin-top:22px}
.mini .ico{width:16px;height:16px;display:inline-block;vertical-align:-3px;margin-right:5px;color:var(--mint)}
.go-form{display:flex;align-items:center;gap:12px;margin-top:26px;padding:7px 7px 7px 19px;min-height:70px;max-width:644px;border-radius:17px;border:1px solid #48635f;background:#111f2c;box-shadow:0 0 0 5px #56e6c008, 0 14px 38px #0209123d}
.go-form:focus-within{border-color:var(--mint);box-shadow:0 0 0 4px #56e6c01b, 0 14px 38px #0209123d}
.go-form > .ico{width:23px;height:23px;color:var(--muted)}
.go-form input{flex:1 1 auto;min-width:0;height:50px;padding:0;border:0;background:transparent;color:var(--text);font-family:var(--font);font-size:17px;letter-spacing:-.02em;caret-color:var(--mint)}
.go-form input::placeholder,.field input::placeholder{color:var(--muted);opacity:1}
.go-form input:focus-visible{outline:none}
.go-form .btn{flex-shrink:0;min-height:54px;padding-inline:24px;font-size:16px}
.under-form{display:flex;flex-wrap:wrap;gap:6px 20px;margin-top:14px;font-size:14px;color:var(--muted)}
.under-form span{display:inline-flex;align-items:center;gap:6px}
.under-form .ico{width:16px;height:16px;color:var(--mint)}
.cards{display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:18px}
.cards.two{grid-template-columns:repeat(2, minmax(0, 1fr))}
.card{display:flex;flex-direction:column;align-items:flex-start;padding:26px 26px 24px;background:linear-gradient(150deg, #142031, #101a28);border:1px solid var(--line);border-radius:var(--radius);min-width:0}
.card.hot{background:linear-gradient(150deg, #132e30, #11232b 72%);border-color:#34715f}
.card h3{font-size:20px}
.card p{margin-top:8px;color:var(--soft)}
.card .btn,.card .text-link{margin-top:auto}
.card .acts{margin-top:auto}
.card .grow{flex:1;min-height:20px}
.sym{display:grid;place-items:center;width:50px;height:50px;border-radius:15px;background:#193435;color:var(--mint);margin-bottom:17px;flex:none}
.sym .ico{width:27px;height:27px}
.sym.cool{background:#1c2c44;color:#b3c9ef}
.sym.warm{background:#35291f;color:var(--amber)}
.sym.small{width:42px;height:42px;border-radius:12px;margin:0}
.sym.small .ico{width:22px;height:22px}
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
.lines > li,.lines > div{display:grid;grid-template-columns:auto minmax(0, 1fr) auto;gap:16px 18px;align-items:center;padding:19px 26px;border-top:1px solid var(--line)}
.lines > :first-child{border-top:0}
.lines h3,.lines b.t{display:block;font-size:18px;line-height:1.45;font-weight:700;letter-spacing:-.04em}
.lines p{margin-top:3px;color:var(--muted);font-size:15px}
.lines .right{display:flex;align-items:center;justify-content:flex-end;gap:9px;flex-wrap:wrap}
.mark{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--mint-bg);border:1px solid var(--mint-line);color:var(--mint-light);font:700 15px/1 var(--numbers);flex:none}
.mark .ico{width:17px;height:17px;stroke-width:2.4}
.mark.warn{background:var(--amber-bg);border-color:#7b6242;color:var(--amber)}
.mark.info{background:#29273d;border-color:#514b70;color:var(--violet)}
.mark.off{background:#1a2738;border-color:var(--line-bright);color:var(--muted)}
.steps4{display:grid;grid-template-columns:repeat(4, minmax(0, 1fr));padding:22px 0 4px}
.steps4 li{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;font-size:15px;font-weight:600;color:var(--muted);line-height:1.4}
.steps4 li::before{content:"";position:absolute;top:18px;left:-50%;width:100%;height:2px;background:#2c3d54}
.steps4 li:first-child::before{display:none}
.steps4 li.on::before,.steps4 li.done::before{background:var(--mint)}
.steps4 i{position:relative;z-index:1;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#152133;border:1px solid var(--line-bright);font:700 15px/1 var(--numbers);color:var(--muted)}
.steps4 .done i{background:#173f38;border-color:#3b8876;color:var(--mint)}
.steps4 .on{color:var(--text);font-weight:750}
.steps4 .on i{background:var(--mint);border-color:var(--mint);color:var(--ink);box-shadow:0 0 0 6px #56e6c01c}
.steps4 .ico{width:18px;height:18px;stroke-width:2.6}
.work{display:grid;grid-template-columns:minmax(0, 1.55fr) minmax(0, 1fr);gap:26px;align-items:start;padding-top:30px}
.side{position:sticky;top:88px;display:grid;gap:16px}
.stack{display:grid;gap:18px}
.field{display:grid;gap:7px}
.field + .field,.field + fieldset{margin-top:22px}
.field label,fieldset legend{font-size:17px;font-weight:700;padding:0}
.field small,fieldset small{font-size:15px;color:var(--muted);line-height:1.6}
.field input{width:100%;height:52px;padding:0 16px;border:1px solid var(--line-bright);border-radius:12px;background:#0c1623;color:var(--text);font-family:var(--font);font-size:17px;letter-spacing:-.02em;caret-color:var(--mint)}
.field input:focus{border-color:var(--mint)}
fieldset{border:0;padding:0;margin:0;min-width:0}
.pick2{display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:12px;margin-top:11px}
.pick-opt{position:relative}
.pick-opt input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer}
.pick-opt label{display:block;padding:17px 18px 18px;border:1px solid var(--line-bright);border-radius:14px;background:#101a28;height:100%}
.pick-opt input:checked + label{border-color:var(--mint);background:#12302e;box-shadow:inset 0 0 0 1px var(--mint)}
.pick-opt input:focus-visible + label{outline:3px solid var(--mint-light);outline-offset:3px}
.pick-opt .pt{display:flex;align-items:center;gap:9px;font-size:18px;font-weight:700}
.pick-opt .pt::before{content:"";width:20px;height:20px;border-radius:50%;border:2px solid #6e86a6;flex:none}
.pick-opt input:checked + label .pt::before{border:6px solid var(--mint)}
.pick-opt .pp{display:block;margin-top:8px;font:750 25px/1.3 var(--numbers);letter-spacing:-.045em}
.pick-opt .pp small{font:600 16px/1.4 var(--font);margin-left:2px}
.pick-opt .pd{display:block;margin-top:4px;font-size:15px;color:var(--muted)}
.squares{display:grid;grid-template-columns:repeat(20, minmax(0, 1fr));gap:4px;height:22px}
.squares.ten{grid-template-columns:repeat(10, minmax(0, 1fr))}
.squares i{border-radius:3px;background:#233248;border:1px solid #3b4e68}
.squares i.on{border:0;background:linear-gradient(180deg, #67ebc8, #2fa890)}
.squares i.warn{background:#3d3125;border-color:#7d6040}
.sumlist{display:grid}
.sumlist > div{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding:12px 0;border-top:1px solid var(--line)}
.sumlist > div:first-child{border-top:0}
.sumlist dt{color:var(--muted);font-size:15px;flex:none}
.sumlist dd{font-weight:650;text-align:right}
.bigprice{font:750 40px/1.25 var(--numbers);letter-spacing:-.055em}
.bigprice small{font:650 19px/1.4 var(--font);margin-left:3px;letter-spacing:0}
.notebox{display:flex;gap:11px;padding:15px 17px;border-radius:13px;border:1px solid var(--line);background:#0e1927;color:var(--soft);font-size:15px;line-height:1.65}
.notebox .ico{margin-top:3px;color:var(--mint)}
.notebox.warn{background:var(--amber-bg);border-color:#604a34;color:#f0ddc6}
.notebox.warn .ico{color:var(--amber)}
.moneyline{display:grid;gap:0}
.moneyline li{position:relative;display:grid;grid-template-columns:22px minmax(0, 1fr) auto;gap:13px;padding:9px 0;align-items:center;font-size:15px;color:var(--soft)}
.moneyline li::before{content:"";position:absolute;left:10px;top:0;bottom:0;width:2px;background:#2c3d54}
.moneyline li:first-child::before{top:50%}
.moneyline li:last-child::before{bottom:50%}
.moneyline i{position:relative;z-index:1;width:14px;height:14px;margin-left:4px;border-radius:50%;background:#24364c;border:2px solid #5b7392}
.moneyline .free i{background:var(--mint);border-color:var(--mint)}
.moneyline .now{color:var(--text);font-weight:700}
.moneyline .now i{box-shadow:0 0 0 5px #56e6c026}
.qgroup{padding:24px 26px 26px}
.qgroup-head{display:flex;gap:14px;align-items:flex-start;margin-bottom:16px}
.qgroup-head p{margin-top:3px;font-size:15px;color:var(--muted)}
.qline{display:grid;grid-template-columns:30px minmax(0, 1fr) auto;gap:10px;align-items:center;padding:8px 8px 8px 14px;border:1px solid #33455d;border-radius:13px;background:#0d1826}
.qline + .qline{margin-top:9px}
.qline:focus-within{border-color:var(--mint)}
.qline .n{font:700 14px/1 var(--numbers);color:var(--mint)}
.qline textarea{width:100%;border:0;background:transparent;color:var(--text);font:500 16px/1.55 var(--font);letter-spacing:-.02em;resize:none;padding:9px 0;field-sizing:content;min-height:46px}
.qline textarea:focus-visible{outline:none}
.checks{display:grid;gap:8px;margin-top:13px}
.checks label,.agree{display:flex;align-items:center;gap:11px;min-height:46px;padding:9px 14px;border:1px solid #33455d;border-radius:11px;background:#0d1826;font-size:16px}
.checks input,.agree input{width:21px;height:21px;margin:0;accent-color:var(--mint);flex:none}
.checks label:has(input:checked),.agree:has(input:checked){border-color:#3b8876;background:var(--mint-bg)}
.agree{align-items:flex-start;padding:15px 16px;line-height:1.6}
.agree input{margin-top:3px}
.eyes{padding:24px 24px 22px;background:linear-gradient(135deg, #152234, #101b2a 76%);border-color:#344b5d;box-shadow:0 20px 55px #02081035}
.eyes figcaption{font-size:20px;font-weight:750;letter-spacing:-.045em;line-height:1.45}
.eyes-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:17px}
.eye-name{display:flex;align-items:center;gap:7px;margin-bottom:8px;font-size:14px;font-weight:650;color:var(--soft)}
.eye-name .ico{width:18px;height:18px}
.mock{border:1px solid #3a4e68;border-radius:12px;overflow:hidden;background:#0d1725}
.mock-top{display:flex;gap:5px;padding:8px 10px;background:#1a2839}
.mock-top i{width:7px;height:7px;border-radius:50%;background:#4b607d}
.mock-in{display:grid;gap:9px;padding:13px}
.mock-in b{font-size:14px}
.mock-bars{display:grid;gap:6px}
.mock-bars i{display:block;height:8px;border-radius:4px;background:#3d526d}
.mock-bars i:nth-child(2){width:82%}
.mock-bars i:nth-child(3){width:58%}
.mock-cells{display:grid;grid-template-columns:repeat(3, 1fr);gap:5px}
.mock-cells i{height:25px;border-radius:5px;background:#2a5b56;border:1px solid #3f8577}
.mock-blank{display:grid;place-items:center;min-height:56px;border:1px dashed #8a6b44;border-radius:8px;background:#2c241c;color:var(--amber);font-size:14px;font-weight:650}
.trio{display:grid;grid-template-columns:repeat(3, minmax(0, 1fr))}
.trio > div{position:relative;padding:27px 28px 25px}
.trio > div + div{border-left:1px solid var(--line)}
.trio > div + div::before{content:"→";position:absolute;top:34px;left:-17px;display:grid;place-items:center;width:33px;height:33px;border-radius:50%;background:#1b2b40;border:1px solid var(--line-bright);color:var(--mint);font-weight:700;line-height:1}
.trio h3{font-size:20px}
.trio ul{display:grid;gap:9px;margin-top:15px}
.trio li{display:grid;grid-template-columns:30px minmax(0, 1fr);gap:11px;align-items:start;color:var(--soft)}
.trio li i{display:grid;place-items:center;width:28px;height:28px;border-radius:8px;background:#17342f;color:var(--mint-light);border:1px solid var(--mint-line);font:700 14px/1 var(--numbers)}
.versus{width:100%;border-collapse:collapse;text-align:left}
.versus th,.versus td{padding:15px 22px;border-top:1px solid var(--line);vertical-align:middle}
.versus thead th{border-top:0;padding-block:22px 18px;font-size:18px;vertical-align:bottom}
.versus thead small{display:block;font-weight:500;color:var(--muted)}
.versus tbody th{font-weight:550;font-size:16px;color:var(--soft)}
.versus td,.versus thead th + th{text-align:center;width:25%}
.versus .hot{background:#122b2d}
.versus .yes{display:inline-grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--mint);color:var(--ink)}
.versus .yes .ico{width:17px;height:17px;stroke-width:3}
.versus .no{color:var(--muted);font-size:15px}
.scrollx{overflow-x:auto}
.table{width:100%;border-collapse:collapse;text-align:left;font-size:16px}
.table th,.table td{padding:14px 20px;border-top:1px solid var(--line);vertical-align:top}
.table thead th{border-top:0;font-size:14px;color:var(--muted);font-weight:650;padding-block:16px 12px;white-space:nowrap}
.table tbody th{font-weight:650}
.table td{color:var(--soft)}
.table .num{text-align:right;white-space:nowrap}
.stats{display:grid;grid-template-columns:repeat(4, minmax(0, 1fr))}
.stats > div{padding:17px 20px;border-left:1px solid var(--line)}
.stats > div:first-child{border-left:0}
.stats strong{display:block;font:750 29px/1.3 var(--numbers);letter-spacing:-.045em}
.stats span{font-size:14px;color:var(--muted);line-height:1.5;display:block}
.dial{position:relative;width:190px;aspect-ratio:1;flex:none}
.dial svg{width:100%;height:100%}
.dial-in{position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:1px}
.dial-in strong{font:750 42px/1.15 var(--numbers);color:var(--mint);letter-spacing:-.055em}
.dial-in span{font-size:14px;color:var(--soft)}
.dial.small{width:108px}
.dial.small strong{font-size:25px}
.dial.small span{font-size:13px}
.survey{display:grid;grid-template-columns:132px minmax(0, 1fr) auto;gap:26px;align-items:center;padding:25px 28px}
.survey + .survey{margin-top:15px}
.survey h2{font-size:22px;display:flex;flex-wrap:wrap;align-items:center;gap:6px 11px;letter-spacing:-.04em}
.survey .what{margin-top:5px;color:var(--soft)}
.survey .when{margin-top:2px;font-size:14px;color:var(--muted)}
.survey .right{display:grid;gap:9px;min-width:180px}
.survey .pic{display:grid;place-items:center}
.survey .progress{margin-top:13px;max-width:420px}
.survey .progress > span{display:flex;justify-content:space-between;gap:10px;font-size:14px;color:var(--muted);margin-bottom:6px}
.meter{display:block;height:10px;border-radius:5px;background:var(--track);overflow:hidden}
.meter i{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg, #278c7e, var(--mint))}
.meter.cool i{background:linear-gradient(90deg, #536e94, #91a6c6)}
.log > li{position:relative;display:grid;grid-template-columns:44px minmax(0, 1fr) auto;gap:18px;align-items:center;padding:17px 0}
.log > li::before{content:"";position:absolute;left:21px;top:0;bottom:0;width:1px;background:#2f425a}
.log > li:first-child::before{top:50%}
.log > li:last-child::before{bottom:50%}
.log .sym{position:relative;z-index:1;width:44px;height:44px;border-radius:50%;margin:0;border:1px solid #2d4a52}
.log .sym .ico{width:21px;height:21px}
.log b{font-size:18px;letter-spacing:-.03em}
.log p{color:var(--muted);font-size:15px}
.grid86{display:grid;grid-template-columns:repeat(22, minmax(0, 1fr));gap:4px}
.grid86 i{aspect-ratio:1;border-radius:3px;background:#26374e;border:1px solid #3c506b}
.grid86 i.on{background:linear-gradient(145deg, #67ebc8, #33bc9f);border-color:transparent}
.grid86 i.warn{background:#43341f;border-color:#c49a64}
.legend{display:flex;flex-wrap:wrap;gap:7px 18px;margin-top:13px;font-size:14px;color:var(--muted)}
.legend span{display:inline-flex;align-items:center;gap:7px}
.legend i{width:13px;height:13px;border-radius:3px;background:#26374e;border:1px solid #3c506b}
.legend i.on{background:var(--mint);border-color:var(--mint)}
.legend i.warn{background:#43341f;border-color:#c49a64}
.paper{display:grid;grid-template-columns:1fr 1.02fr;gap:34px;align-items:center;padding:31px 34px}
.paper + .paper{margin-top:18px}
.paper h2{font-size:25px;line-height:1.42;letter-spacing:-.05em;margin-top:9px}
.paper .paper-text > p{margin-top:11px;color:var(--soft)}
.paper figure{padding:21px 22px;border:1px solid var(--line);border-radius:15px;background:#0e1825}
.paper figcaption{font-size:16px;font-weight:700;margin-bottom:14px}
.hbars{display:grid;gap:12px}
.hbars > li{display:grid;grid-template-columns:118px minmax(0, 1fr) 62px;gap:12px;align-items:center;font-size:15px;color:var(--soft)}
.hbars .bar{height:18px;border-radius:5px}
.hbars .bar > i{border-radius:5px}
.hbars b{text-align:right;font:700 18px/1.3 var(--numbers)}
.hbars .self b{color:var(--mint)}
.hbars .warn b{color:var(--amber)}
.hbars .warn .bar > i{background:linear-gradient(90deg, #8d6a3e, #e0b06d)}
.reader > *{min-width:0}
.reader{display:grid;grid-template-columns:236px minmax(0, 1fr);gap:54px;align-items:start;padding-top:40px}
.toc{position:sticky;top:88px;max-height:calc(100vh - 110px);overflow:auto;scrollbar-width:thin}
.toc b{display:block;padding:0 12px 8px;font-size:14px;color:var(--muted)}
.toc a{display:flex;align-items:center;min-height:44px;padding:6px 12px;border-left:2px solid var(--line);color:var(--soft);font-size:15px;line-height:1.45}
.toc a:hover{border-color:var(--mint);color:var(--mint-light)}
.prose{max-width:760px}
.prose > section + section{margin-top:42px;padding-top:38px;border-top:1px solid var(--line)}
.prose h2{font-size:25px;letter-spacing:-.045em}
.prose p{margin-top:13px;font-size:17px;line-height:1.8;color:#d3dde9}
.prose p strong{color:var(--text)}
.prose blockquote{margin:24px 0 4px;padding:5px 0 5px 20px;border-left:3px solid var(--mint);font-size:20px;font-weight:700;line-height:1.6;letter-spacing:-.04em}
.prose .table{margin:0}
.prose .panel{margin-top:20px}
.prose ul.dots{display:grid;gap:9px;margin-top:14px}
.prose ul.dots li{position:relative;padding-left:18px;font-size:17px;line-height:1.75;color:#d3dde9}
.prose ul.dots li::before{content:"";position:absolute;left:2px;top:.74em;width:6px;height:6px;border-radius:50%;background:var(--mint)}
code{font-family:Consolas, "SF Mono", Menlo, monospace;font-size:.92em;padding:2px 6px;border-radius:6px;background:#1a2839;border:1px solid #2c3d54;color:#cfe3ff;letter-spacing:0}
.codebox{position:relative;margin-top:16px;border:1px solid #32455e;border-radius:14px;background:#0a121d}
.codebox pre{margin:0;padding:18px 20px;overflow-x:auto;font:14px/1.75 Consolas, "SF Mono", Menlo, monospace;letter-spacing:0;color:#cfe0f5;word-break:normal;overflow-wrap:normal}
.codebox .codetop{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:7px 8px 7px 20px;border-bottom:1px solid #26364b;font-size:14px;color:var(--muted)}
.glance{display:grid;grid-template-columns:repeat(auto-fit, minmax(min(230px, 100%), 1fr));gap:14px}
.glance > div{display:flex;gap:14px;align-items:flex-start;padding:19px 20px;border:1px solid var(--line);border-radius:16px;background:#111c2b}
.glance b{display:block;font-size:17px;line-height:1.45}
.glance p{margin-top:3px;font-size:15px;color:var(--muted)}
.glance .pie{flex:none;width:46px;height:46px}
.way3{display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:34px;counter-reset:w}
.way3 > li{position:relative;padding:24px 24px 23px;border:1px solid var(--line);border-radius:18px;background:linear-gradient(150deg, #142031, #101a28);display:flex;flex-direction:column;align-items:flex-start}
.way3 > li + li::before{content:"→";position:absolute;left:-27px;top:50%;transform:translateY(-50%);font-size:22px;font-weight:700;color:var(--mint);line-height:1}
.way3 .n{display:grid;place-items:center;width:36px;height:36px;margin-bottom:14px;border-radius:50%;border:1px solid var(--mint-line);background:#12302e;color:var(--mint-light);font:700 15px/1 var(--numbers)}
.way3 h3{font-size:19px}
.way3 p{margin-top:6px;color:var(--soft)}
.way3 .btn,.way3 .text-link{margin-top:15px}
.trade{display:grid;grid-template-columns:180px minmax(0, 1fr) 180px;align-items:center;gap:18px;padding:32px 30px}
.trade .end{display:grid;justify-items:center;gap:11px;padding:23px 12px;border:1px solid #3a4f69;border-radius:18px;background:#16243a;text-align:center;font-weight:700}
.trade .end.me{background:var(--mint-bg);border-color:#3b8876}
.trade .end .ico{width:38px;height:38px;color:var(--mint)}
.trade .flow2{display:grid;gap:16px}
.trade .arrow{position:relative;padding:11px 18px;border:1px solid #33485f;border-radius:12px;background:#0e1927;text-align:center;font-size:16px}
.trade .arrow b{color:var(--mint-light)}
.trade .arrow.to::after,.trade .arrow.from::after{position:absolute;top:50%;transform:translateY(-50%);color:var(--mint);font-size:22px;font-weight:700;line-height:1}
.trade .arrow.to::after{content:"→";right:-19px}
.trade .arrow.from::after{content:"←";left:-19px}
.trade .never{border-style:dashed;border-color:#6e5a3d;background:#241e18;color:#f0ddc6}
.chat{display:grid;gap:13px;padding:23px 23px 24px;background:linear-gradient(135deg, #152234, #101b2a 76%);border-color:#344b5d;box-shadow:0 20px 55px #02081035}
.chat figcaption{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:18px;font-weight:750;letter-spacing:-.04em}
.bub{max-width:88%;padding:13px 17px;border-radius:17px;font-size:16px;line-height:1.6}
.bub.me{justify-self:end;background:#22405f;border-bottom-right-radius:5px}
.bub.ai{background:#16243a;border:1px solid #2f435d;border-bottom-left-radius:5px;max-width:100%}
.used{display:inline-flex;align-items:center;gap:7px;margin-bottom:9px;font-size:14px;font-weight:650;color:var(--mint)}
.found{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:10px;padding:12px 14px;border:1px solid #33485f;border-radius:12px;background:#0d1826}
.found small{display:block;color:var(--muted)}
.tabs{display:grid;grid-template-columns:repeat(var(--cols, 3), minmax(0, 1fr));gap:0 8px}
.tabs > label{display:flex;justify-content:center;align-items:center;min-height:50px;padding:8px 10px;border:1px solid #33455d;border-radius:12px;background:#101a28;color:var(--soft);font-weight:650;text-align:center;line-height:1.35}
.tabs > input:checked + label{background:#153a34;border-color:#368c76;color:var(--mint-light)}
.tabs > input:focus-visible + label{outline:3px solid var(--mint-light);outline-offset:3px}
.tabs > .tab{grid-column:1 / -1;display:none;margin-top:14px}
.tabs > input:nth-of-type(1):checked ~ .tab:nth-of-type(1),.tabs > input:nth-of-type(2):checked ~ .tab:nth-of-type(2),.tabs > input:nth-of-type(3):checked ~ .tab:nth-of-type(3){display:block}
.todo{display:grid;gap:15px;counter-reset:t}
.todo li{display:grid;grid-template-columns:34px minmax(0, 1fr);gap:14px;align-items:start;counter-increment:t;font-size:17px;line-height:1.65;color:var(--soft)}
.todo li::before{content:counter(t);display:grid;place-items:center;width:32px;height:32px;border-radius:50%;border:1px solid var(--mint-line);background:#12302e;color:var(--mint-light);font:700 15px/1 var(--numbers)}
.todo strong{color:var(--text)}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
.chip{min-height:44px;padding:8px 17px;border:1px solid var(--line-bright);border-radius:999px;background:#111d2d;color:var(--soft);font-size:15px;font-weight:600}
.chip:hover{border-color:#7a96b6}
.chip[aria-pressed="true"]{background:var(--mint-bg);border-color:var(--mint);color:var(--mint-light)}
.tool-card{position:relative}
.tool-card .tags{display:flex;flex-wrap:wrap;gap:6px;margin:15px 0 18px}
.tool-card h3{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
.facts{display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:0 34px}
.facts li{display:grid;grid-template-columns:34px minmax(0, 1fr);gap:13px;padding:16px 0;border-top:1px solid var(--line);align-items:start}
.facts li:nth-child(-n+2){border-top:0}
.facts b{display:block;font-size:17px}
.facts small{display:block;color:var(--muted)}
.person{display:grid;grid-template-columns:136px minmax(0, 1fr);gap:24px;align-items:center;padding:26px 28px}
.photo{display:grid;place-items:center;text-align:center;width:136px;aspect-ratio:1;border:2px dashed #48607e;border-radius:20px;background:#0e1825;color:var(--muted);font-size:14px;line-height:1.5}
.person h3{font-size:22px}
.person .role{margin-top:2px;color:var(--mint);font-weight:650;font-size:15px}
.person p:last-child{margin-top:10px;color:var(--soft)}
.ladder{display:grid;gap:11px}
.ladder li{display:grid;grid-template-columns:48px minmax(0, 1fr);gap:18px;align-items:center;padding:17px 22px;border-radius:15px;border:1px solid #33485f;background:#131f30}
.ladder li:nth-child(1){background:linear-gradient(90deg, #17433b, #12302e);border-color:#3b8876}
.ladder li:nth-child(2){margin-right:7%;background:linear-gradient(90deg, #163a35, #122a2d);border-color:#2f6c5f}
.ladder li:nth-child(3){margin-right:14%}
.ladder .n{font:780 32px/1 var(--numbers);color:var(--mint);text-align:center}
.ladder b{font-size:19px}
.ladder p{color:var(--soft);font-size:15px}
.notused{display:grid;align-content:center;gap:15px;padding:27px;border-style:dashed;border-color:#6e5a3d;background:#1c1a1a}
.notused h3{font-size:20px;color:var(--amber)}
.notused li{display:flex;gap:11px;align-items:center;font-size:17px;color:var(--soft)}
.notused li + li{margin-top:11px}
.notused .ico{color:var(--amber)}
.lasting > li{display:grid;grid-template-columns:238px minmax(0, 1fr) 128px;gap:18px;align-items:center;padding:13px 26px;border-top:1px solid var(--line)}
.lasting > li:first-child{border-top:0}
.lasting b{font-size:17px;line-height:1.45;letter-spacing:-.03em}
.lasting small{display:block;color:var(--muted);font-size:14px;line-height:1.5}
.lasting .meter{height:16px}
.lasting em{font-size:15px;font-weight:650;text-align:right;color:var(--soft)}
.lasting .self{background:linear-gradient(90deg, #143630, #122a2d)}
.lasting .self b,.lasting .self em{color:var(--mint-light)}
.center-box{max-width:520px;margin:0 auto;padding:38px 38px 34px;text-align:center}
.center-box h1{font-size:32px}
.reads{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:24px 0;text-align:left}
.reads > div{padding:16px 17px;border:1px solid var(--line);border-radius:14px;background:#0e1927;font-size:15px}
.reads b{display:flex;gap:8px;align-items:center;margin-bottom:5px;font-size:16px}
.reads .ico{color:var(--mint)}
.reads .off .ico{color:var(--amber)}
.reads p{color:var(--muted);line-height:1.6}
.sample-band{background:#2c263a;border-bottom:1px solid #4b4064;color:#e6dcff}
.sample-band .wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-block:11px;font-size:16px;flex-wrap:wrap}
.own-acts{display:flex;flex-wrap:wrap;gap:9px}
@media (max-width:1120px){
.ph.split{gap:32px}
.survey{grid-template-columns:112px minmax(0, 1fr) auto;gap:20px;padding:22px}
.reader{gap:34px;grid-template-columns:204px minmax(0, 1fr)}
}
@media (max-width:980px){
.ph{padding:38px 0 32px}
.ph.split,.ph.form-split{grid-template-columns:1fr;gap:29px;align-items:start}
.work{grid-template-columns:1fr}
.side{position:static}
.paper{grid-template-columns:1fr;gap:23px;padding:27px}
.reader{grid-template-columns:minmax(0, 1fr);gap:26px}
.toc{position:static;max-height:none;display:flex;flex-wrap:wrap;gap:8px}
.toc b{width:100%;padding:0}
.toc a{border:1px solid var(--line-bright);border-radius:10px;padding:7px 13px}
.survey{grid-template-columns:112px minmax(0, 1fr)}
.survey .right{grid-column:1 / -1;display:flex;flex-wrap:wrap}
.goto{padding-top:62px}
.way3{gap:30px}
.way3 > li + li::before{left:-24px;font-size:19px}
}
@media (max-width:820px){
.cards,.cards.two{grid-template-columns:1fr}
.trio{grid-template-columns:1fr}
.trio > div + div{border-left:0;border-top:1px solid var(--line)}
.trio > div + div::before{content:"↓";top:-17px;left:auto;right:24px}
.way3{grid-template-columns:1fr;gap:32px}
.way3 > li + li::before{content:"↓";left:32px;top:-17px}
.trade{grid-template-columns:1fr;gap:14px}
.trade .end{grid-template-columns:auto auto;justify-content:center;align-items:center;padding:13px}
.trade .end .ico{width:28px;height:28px}
.trade .arrow.to::after{content:"↓";right:14px}
.trade .arrow.from::after{content:"↑";left:14px}
.trade .arrow{padding-inline:38px}
.facts{grid-template-columns:1fr}
.facts li:nth-child(2){border-top:1px solid var(--line)}
.stats{grid-template-columns:1fr 1fr}
.stats > div:nth-child(3){border-left:0}
.stats > div:nth-child(n+3){border-top:1px solid var(--line)}
.lasting > li{grid-template-columns:minmax(0, 1fr) auto;gap:9px 14px;padding:15px 20px}
.lasting .meter{grid-column:1 / -1;grid-row:2;height:12px}
}
@media (max-width:720px){
.ph{padding:28px 0 28px}
.ph h1{font-size:clamp(28px, 7.4vw, 36px);line-height:1.38}
.ph.calm h1{font-size:clamp(26px, 6.8vw, 32px)}
.ph .lead{font-size:16px;margin-top:13px}
.card{padding:22px 21px 21px}
.go-form{margin-top:22px;min-height:62px;padding:6px 6px 6px 14px;gap:9px;border-radius:14px}
.go-form input{font-size:16px}
.go-form .btn{min-height:50px;padding-inline:15px;font-size:15px;gap:5px}
.lines > li,.lines > div{padding:17px 18px;gap:11px 14px;grid-template-columns:auto minmax(0, 1fr)}
.lines .right{grid-column:1 / -1;justify-content:flex-start}
.steps4 li{font-size:13px}
.qgroup{padding:20px 17px}
.qline{grid-template-columns:20px minmax(0, 1fr);padding:7px 10px 10px 12px}
.qline .btn{grid-column:2;justify-self:start}
.paper{padding:22px 19px}
.paper h2{font-size:22px}
.paper figure{padding:17px 15px}
.grid86{gap:3px;grid-template-columns:repeat(16, minmax(0, 1fr))}
.hbars > li{grid-template-columns:92px minmax(0, 1fr) 50px;gap:9px;font-size:14px}
.survey{padding:20px 18px;gap:15px;grid-template-columns:92px minmax(0, 1fr)}
.survey h2{font-size:19px}
.survey .right .btn{flex:1 1 auto}
.survey .dial.small{width:92px}
.log > li{grid-template-columns:44px minmax(0, 1fr);gap:10px 14px}
.log .acts{grid-column:2}
.prose p,.prose ul.dots li{font-size:16px}
.prose h2{font-size:22px}
.versus th,.versus td{padding:12px 11px}
.versus thead th{font-size:16px}
.versus td,.versus thead th + th{width:26%}
.person{grid-template-columns:92px minmax(0, 1fr);gap:16px;padding:20px 18px;align-items:start}
.photo{width:92px;border-radius:15px;font-size:13px}
.trade{padding:20px 17px}
.center-box{padding:28px 20px 24px}
.eyes{padding:19px 16px}
.eyes-grid{gap:9px}
.ladder li{padding:14px 15px;gap:12px;grid-template-columns:34px minmax(0, 1fr)}
.ladder li:nth-child(2){margin-right:3%}
.ladder li:nth-child(3){margin-right:6%}
.ladder .n{font-size:26px}
.ph .hero-actions .btn{flex:1 1 auto}
table.fold thead{display:none}
table.fold tr{display:block;padding:13px 18px;border-top:1px solid var(--line)}
table.fold tr:first-child{border-top:0}
table.fold th,table.fold td{display:block;padding:2px 0;border:0;text-align:left}
table.fold td[data-h]::before{content:attr(data-h) " ";color:var(--muted);font-size:14px}
}
@media (max-width:500px){
.pick-opt label{padding:14px 13px}
.pick-opt .pt{flex-wrap:wrap;gap:4px 8px;white-space:nowrap}
.pick-opt .pp{font-size:21px}
.reads{grid-template-columns:1fr}
.stats > div{padding:14px 15px}
.stats strong{font-size:24px}
.chat{padding:18px 15px}
.btn.big{padding-inline:18px;font-size:16px}
.bigprice{font-size:34px}
.tabs > label{font-size:15px;padding-inline:6px}
}
@media (max-width:360px){
.go-form > .ico{display:none}
.phone-check{padding-inline:13px !important}
.dial{width:160px}
}
.todo-plain{display:grid;gap:10px;margin-top:15px}
.todo-plain li{display:flex;gap:10px;align-items:flex-start;color:var(--soft)}
.todo-plain .ico{margin-top:4px;color:var(--mint)}
.todo-plain.no .ico{color:var(--amber)}

/* 「하지 않는 것」 칸(할 일 64)과 정보를 다루는 방법 페이지(할 일 67) */
.disclosure.wide{grid-column:1/-1}
.nots{margin-top:10px;display:grid;grid-template-columns:1fr 1fr;gap:10px 32px}
.nots li{color:var(--muted);font-size:16px;line-height:1.6}
.nots b{display:block;color:var(--text);font-weight:650}
.disclosure.wide .text-link{margin-top:14px}
@media (max-width:720px){.nots{grid-template-columns:1fr}}

/* 요금 맨 위 「결제하면 얻는 것」 세 가지와 비교표 아래 환불 한 줄(할 일 77) */
.gets{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin:24px 0 18px;padding:18px 20px}
.gets b{display:block;font-size:17px;line-height:1.45}
.gets span{display:block;margin-top:4px;font-size:15px;line-height:1.6;color:var(--soft)}
@media (max-width:760px){.gets{grid-template-columns:1fr;gap:14px}}
.free-refund{margin:16px 0;padding:0 8px;font-size:15px;color:var(--soft)}
`;
