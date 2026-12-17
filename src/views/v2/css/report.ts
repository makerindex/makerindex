// 새 디자인(12/15 확정) 모양: 샘플 리포트(나중에 조사 결과도). 바탕은 design/mockup-v1/New*.html 과 design/mockup-v2/kit.css
export const CSS_REPORT = String.raw`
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
.meta{min-height:82px;display:flex;align-items:center;justify-content:space-between;gap:18px;padding-block:14px}
.crumbs,.meta-end{display:flex;align-items:center;gap:13px;flex-wrap:wrap}
.crumbs a{display:inline-flex;align-items:center;min-height:44px;font-size:15px;color:var(--muted)}
.crumbs a:hover{color:var(--mint)}
.crumbs .ico{width:14px;height:14px;color:#8498b6}
.crumbs strong{font-size:19px}
.domain{padding-left:15px;border-left:1px solid var(--line-bright);color:var(--muted);font-size:14px}
.meta-end{color:var(--muted);font-size:14px}
.meta-end .btn{margin-left:6px}
.phone-date{display:none}
.overview{position:relative;background:radial-gradient(ellipse 430px 310px at calc(50% - 415px) 42%, #13382f4d, transparent 95%), linear-gradient(180deg, #0d1522, var(--bg) 100%)}
.hero-grid{display:grid;grid-template-columns:1.12fr 1fr;grid-template-areas:"lead compare" "priority priority";gap:23px 42px;align-items:start}
.hero-lead{grid-area:lead;padding-top:10px;min-width:0}
.hero-lead h1{font-size:clamp(35px,3.58vw,46px);line-height:1.32;font-weight:780}
.hero-lead h1 em{color:var(--mint)}
.hero-scope{margin-top:12px;color:var(--muted);font-size:16px}
.score{display:grid;grid-template-columns:184px minmax(0,1fr);gap:24px;align-items:center;margin-top:20px;max-width:553px}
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
.comparison{grid-area:compare;padding:21px 23px 5px;background:linear-gradient(140deg,#142031,#101a29)}
.comparison h2{font-size:22px;letter-spacing:-.045em}
.comparison-caption{font-size:14px;color:var(--muted);margin-top:4px}
.rivals{display:grid;gap:2px;margin:13px 0 10px}
.rival{display:grid;grid-template-columns:85px minmax(0,1fr) 56px;gap:12px;align-items:center;min-height:32px;padding:3px 11px;color:var(--soft);border:1px solid transparent;border-radius:8px;font-size:15px;line-height:1.4}
.rival > b{text-align:right;font:650 16px/1.3 var(--numbers)}
.rival.self{padding-block:7px;border-color:var(--mint-line);background:linear-gradient(90deg,#153b35,#12302e);color:var(--mint-light);font-weight:750}
.rival.self > b{color:var(--mint)}
.bar{position:relative;display:block;width:100%;height:9px;border-radius:3px;background:var(--track);overflow:hidden}
.bar > i{display:block;width:calc(100% * var(--n) / var(--all));height:100%;border-radius:inherit;background:linear-gradient(90deg,#536e94,#91a6c6);transform-origin:left}
.self .bar{background:#244640}
.self .bar > i,.bar.brand-bar > i{background:linear-gradient(90deg,#278c7e,var(--mint))}
.rivals .bar > i{animation:fill .65s ease-out both}
@keyframes fill{from { transform: scaleX(0); } to { transform: scaleX(1); }}
.comparison-foot{color:var(--muted);font-size:13px}
.comparison .detail-line{margin-top:11px}
.comparison .detail-line > summary{min-height:46px;font-size:14px}
.comparison-table{width:100%;border-collapse:collapse;margin-bottom:12px}
.comparison-table th,.comparison-table td{padding:10px 5px;border-bottom:1px solid var(--line);vertical-align:middle;text-align:right;font-size:14px;font-weight:500}
.comparison-table th{font-size:13px;color:var(--muted)}
.comparison-table :is(th,td):first-child{text-align:left}
.comparison-table td small{display:block;color:var(--muted);font-size:13px}
.comparison-table .mine td{color:var(--mint)}
.priority{grid-area:priority;padding:23px 27px;display:grid;grid-template-columns:178px minmax(0,1fr) auto;gap:28px;align-items:center;border:1px solid #4d433b;background:radial-gradient(ellipse 320px 160px at 0 50%, #5137244d, transparent), linear-gradient(100deg,#1d2029,#131e2d 75%);border-radius:18px}
.zero-block{padding-right:25px;border-right:1px solid #4d443d}
.zero-top{display:flex;align-items:center;justify-content:space-between;gap:6px}
.zero-top span{color:#e9d6bd;font-size:14px}
.zero-top strong{color:var(--amber);font:700 23px/1.3 var(--numbers);white-space:nowrap}
.zero-top strong small{font-size:15px;color:#ddba8f}
.zero-block svg{width:100%;height:20px;margin-top:10px}
.priority h2{font-size:22px;letter-spacing:-.04em;line-height:1.45}
.priority h2 em{color:var(--amber)}
.priority p{color:var(--soft);font-size:16px;margin-top:5px}
.priority .btn{min-height:50px}
.contents{margin-top:27px;padding:8px 0;display:grid;grid-template-columns:repeat(6,1fr);border-block:1px solid var(--line)}
.contents a{position:relative;display:flex;justify-content:center;align-items:center;gap:7px;min-height:46px;color:var(--soft);font-size:15px;font-weight:550;border-radius:8px}
.contents a + a::before{content:"";position:absolute;left:0;top:30%;bottom:30%;width:1px;background:var(--line)}
.contents a:hover{background:var(--raised);color:var(--mint)}
.contents a span{color:var(--mint);font-size:14px}
.report-section{padding-top:82px}
.section-head{margin-bottom:26px;max-width:940px}
.kicker{display:flex;align-items:center;gap:10px;margin-bottom:12px;font-size:15px;font-weight:700;letter-spacing:-.01em;color:var(--mint)}
.kicker .num{font-size:14px;letter-spacing:.04em}
.kicker::before{content:"";display:block;width:20px;height:2px;background:var(--mint)}
.section-head h2{font-size:clamp(28px,2.65vw,36px);line-height:1.38}
.section-head > p:last-child:not(.kicker){margin-top:11px;font-size:17px;color:var(--muted)}
.two-col{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
.scrape-check{margin-top:20px}.head-tags{display:flex;flex-wrap:wrap;gap:6px}.scrape-split{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;margin-top:6px}.scrape-split h4.sub{margin-top:18px;font-size:15px;color:var(--muted);font-weight:650}.scrape-split .finding-list{margin-top:10px}
.card-head{display:flex;align-items:start;justify-content:space-between;gap:14px}
.card-head .tag{margin-top:2px}
.chart-note{display:flex;gap:10px;align-items:flex-start;margin-top:20px;padding:15px 17px;background:var(--panel-deep);border:1px solid var(--line);border-radius:var(--small-radius);color:var(--soft);font-size:15px}
.chart-note .ico{color:var(--muted);margin-top:3px}
.chart-note.warning{background:#282320;border-color:#514334;color:#ead9c4}
.chart-note.warning .ico{color:var(--amber)}
.question-panel{overflow:hidden}
.question-top{padding:28px 32px 0}
.question-top .panel-title{font-size:23px}
.chart-unit{color:var(--muted);font-size:14px;margin-top:7px}
.question-figure{padding:0 33px 0 30px}
.plot-frame{position:relative;margin:46px 0 88px 34px}
.axis-label{position:absolute;right:calc(100% + 12px);font:500 13px/1 var(--numbers);color:var(--muted);transform:translateY(50%)}
.axis-label.a10{bottom:100%}
.axis-label.a5{bottom:50%}
.axis-label.a0{bottom:0}
.qplot{position:relative;display:grid;grid-template-columns:repeat(16,minmax(0,1fr));height:220px;background:linear-gradient(#314259 1px, transparent 1px) left top / 100% 50%, linear-gradient(#1e3043 1px, transparent 1px) left top / 100% 10%;border-bottom:1px solid #475a75}
.qcol{position:relative;min-width:0}
.qfill{position:absolute;bottom:0;left:23%;width:54%;height:calc(var(--q) * 10%);border-radius:5px 5px 0 0;background:linear-gradient(180deg,var(--mint) 0%,#38c4aa95 54%,#268b8133 100%)}
.qfill b{position:absolute;width:100%;text-align:center;bottom:calc(100% + 6px);color:var(--mint-light);font:700 16px/1.25 var(--numbers)}
.qcol.zero .qfill b{color:var(--muted)}
.qcol.problem .qfill b{color:var(--amber)}
.qcol.problem .qfill::after{content:"";position:absolute;left:0;bottom:0;width:100%;border-top:2px dashed #bc894e}
.qname{position:absolute;top:calc(100% + 13px);width:100%;left:0;color:var(--soft);text-align:center;font-size:14px;line-height:1.45}
.qname span{display:block}
.qcol.problem .qname{color:var(--amber)}
.plot-call{position:absolute;font-size:14px;font-weight:650;line-height:1.5;padding:8px 13px;border-radius:8px;pointer-events:none}
.best-call{left:8%;top:0;color:var(--mint-light);border:1px solid var(--mint-line);background:#153a35}
.best-line{position:absolute;left:3.125%;top:19px;width:4.875%;height:22px;border-left:1px solid #639e92;border-top:1px solid #639e92;border-radius:5px 0 0 0}
.best-line::after{content:"";position:absolute;bottom:-3px;left:-3px;width:5px;height:5px;background:var(--mint);border-radius:50%}
.compare-bracket{position:absolute;left:78.125%;right:3.125%;bottom:17%;height:15%;border:1px solid #96774f;border-bottom:0;border-radius:6px 6px 0 0}
.compare-call{left:87.5%;transform:translateX(-50%);bottom:32%;margin-bottom:7px;color:var(--amber);border:1px solid #625039;background:#302820;white-space:nowrap}
.mobile-chart-caption{display:none}
.topic-links{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--line);background:#0f1927}
.topic{padding:23px 26px 17px;min-width:0}
.topic + .topic{border-left:1px solid var(--line)}
.topic-heading{display:flex;align-items:center;justify-content:space-between;gap:10px}
.topic h4{font-size:19px}
.topic-heading strong{font:700 22px/1.3 var(--numbers);color:var(--amber)}
.topic-heading strong small{color:var(--muted);font-size:15px}
.topic p{margin-top:9px;font-size:16px;color:var(--soft)}
.topic .text-link{margin-top:7px}
.topic-note{padding:17px 28px;border-top:1px solid var(--line);font-size:14px;color:var(--muted)}
.fold-panel{margin-top:16px;padding-inline:28px}
.fold-panel > summary{min-height:68px;padding:13px 0;font-size:17px;color:var(--text)}
.fold-panel[open] > summary{border-bottom:1px solid var(--line)}
.fold-panel .detail-body{padding:21px 0 26px}
.summary-title{display:flex;align-items:center;gap:11px;flex-wrap:wrap}
.summary-title small{font-weight:500;color:var(--muted)}
.filter{align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:20px}
.filter button{min-height:44px;padding:9px 16px;font-size:14px;font-weight:650;border-radius:9px;color:var(--soft);border:1px solid var(--line);background:var(--panel-deep)}
.filter button[aria-pressed="true"]{color:var(--mint-light);border-color:var(--mint-line);background:var(--mint-bg)}
.filter button:hover{border-color:var(--mint)}
.question-list li,.qtable-head{display:grid;grid-template-columns:86px minmax(0,1fr) 128px 128px;align-items:center;gap:20px;padding:15px 8px;border-bottom:1px solid var(--line)}
.qtable-head{color:var(--muted);font-size:14px;padding-top:5px}
.qtype{font-size:14px;color:var(--muted)}
.qtype .num{color:var(--soft);font-weight:650;margin-right:8px}
.qtext{font-size:16px;color:var(--text)}
.hits{display:flex;align-items:center;gap:10px;font:600 15px/1.4 var(--numbers);color:var(--soft)}
.hits i{position:relative;width:60px;height:16px;background:repeating-linear-gradient(90deg,#35465e 0 9px,transparent 9px 12px);border-radius:2px}
.hits i::before{content:"";position:absolute;inset:0 auto 0 0;width:calc(var(--n) * 20%);background:repeating-linear-gradient(90deg,var(--mint) 0 9px,transparent 9px 12px)}
.hits .model{display:none}
.question-list li:last-child{border-bottom:0}
.qfoot{margin-top:18px}
.diagnosis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:27px 0;background:linear-gradient(125deg,#142131,#101a28)}
.stage{position:relative;padding:0 29px}
.stage + .stage{border-left:1px solid var(--line-bright)}
.stage + .stage::before{content:"→";position:absolute;left:-15px;top:5px;width:29px;height:29px;border-radius:50%;background:#27374c;color:var(--soft);font-size:18px;line-height:27px;text-align:center}
.stage h3{font-size:20px}
.stage-number{margin-top:13px;font:700 37px/1.3 var(--numbers);color:var(--mint);letter-spacing:-.05em}
.stage-number small{font-size:20px;color:var(--muted);font-weight:550;letter-spacing:-.03em}
.stage p{color:var(--soft)}
.stage > p:not(.stage-number){margin-top:16px}
.segments{display:flex;gap:5px;height:22px;margin-top:14px}
.segments i{flex:1;border-radius:3px;background:var(--mint)}
.segments i.info{background:#383451;border:1px solid #72689b}
.segments i.off{background:#293a50;border:1px solid #42536b}
.segments i.issue{background:#483726;border:1px solid #98703d}
.search-block{margin-top:15px;display:grid;gap:13px}
.search-line{display:grid;grid-template-columns:56px minmax(0,1fr) 53px;gap:10px;align-items:center;font-size:14px;font-weight:600;color:var(--soft)}
.search-line .segments{margin:0;height:19px;gap:3px}
.search-line strong{text-align:right;font-size:15px}
.stage .bar{height:22px;margin-top:14px;border-radius:5px}
.stage .bar i{border-radius:5px}
.diagnostic-note{margin-top:13px;color:var(--muted);font-size:14px}
.checks{margin-top:20px}
.checks .pad{padding-bottom:12px}
.checks .panel-desc{font-size:16px;color:var(--soft)}
.finding-list{margin-top:19px}
.finding{display:flex;gap:12px;align-items:flex-start;padding:13px 0;border-top:1px solid var(--line)}
.finding .status{flex-shrink:0;margin-top:3px}
.status{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--mint-bg);border:1px solid var(--mint-line);font-size:14px;font-weight:750;line-height:1;color:var(--mint)}
.status.issue{background:var(--amber-bg);border-color:#705737;color:var(--amber)}
.status.info{color:var(--violet);background:#29273d;border-color:#514b70}
.finding h4{font-size:17px}
.finding p{color:var(--muted);margin-top:4px}
.finding .text-link{font-size:14px}
.checks .detail-line{margin-top:3px}
.pass-list{display:grid;gap:12px}
.pass-list li{display:flex;gap:11px;align-items:flex-start;font-size:16px;color:var(--soft)}
.pass-list .status{margin-top:2px}
.search-actions{margin-top:16px;padding:14px 24px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px 28px}
.search-actions > p{color:var(--soft)}
.search-actions > div{display:flex;gap:24px;flex-wrap:wrap}
.model-panel{padding-bottom:24px}
.model-group{margin-top:25px}
.model-group + .model-group{border-top:1px solid var(--line);padding-top:21px}
.model-label{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:16px;font-weight:650}
.model-label small{font-size:13px;color:var(--muted);font-weight:500}
.model-row{display:grid;grid-template-columns:92px minmax(0,1fr) 46px 62px;gap:11px;align-items:center;margin-top:17px;font-size:15px;color:var(--soft)}
.model-row .bar{height:13px}
.ai-name{line-height:1.35}
.ai-name em{display:block;font-style:normal;font-size:13px;color:var(--muted);white-space:nowrap}
.model-row b{color:var(--mint-light);font:700 17px/1.4 var(--numbers);text-align:right}
.model-row small{color:var(--muted);font:500 14px/1.4 var(--numbers);text-align:right}
.model-row.none b{color:var(--muted)}
.model-group .mini{margin-top:15px}
.stacked{display:flex;height:26px;overflow:hidden;border-radius:7px;margin:24px 0 17px;background:var(--track)}
.stacked i{flex:var(--count) 0 0}
.correct{background:var(--mint)}
.wrong{background:var(--coral)}
.unknown{background:#7589aa}
.name-legend{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.name-legend > div + div{border-left:1px solid var(--line);padding-left:15px}
.name-legend span{font-size:14px;color:var(--soft);display:flex;align-items:center;gap:7px}
.name-legend strong{display:block;margin-top:4px;font:700 26px/1.3 var(--numbers)}
.swatch{display:inline-block;width:10px;height:10px;border-radius:3px;flex-shrink:0}
.name-legend .correct-count{color:var(--mint)}
.name-legend .wrong-count{color:var(--coral)}
.name-evidence{position:relative;margin-top:24px;padding:15px 18px;border:1px solid #574737;border-radius:12px;background:#29231f;color:#f3dfc4}
.name-evidence h4{font-size:17px;color:var(--amber)}
.name-evidence p{margin-top:6px;font-size:16px}
.name-evidence .text-link{margin-top:3px;font-size:14px}
.name-table{width:100%;border-collapse:collapse}
.name-table th,.name-table td{padding:12px 5px;border-bottom:1px solid var(--line);font-size:14px;text-align:center;line-height:1.6}
.name-table th{font-size:13px;color:var(--muted);font-weight:550}
.name-table :is(th,td):first-child{text-align:left;width:55%}
.name-table tfoot td{font-weight:700;border:0}
.name-table .bad{color:var(--coral)}
.tier-panel,#learned{margin-top:20px}
.learned-table small{display:block;font-size:12px;color:var(--muted)}
#learned .text-link{margin-top:14px}
.ll-table :is(th,td):first-child{width:auto}
.ll-table tbody th{font-size:15px;color:var(--text);font-weight:600}
.ll-table :is(th,td):nth-child(2){text-align:left}
.ll-table td b{font-weight:700;color:var(--mint-light)}
.ll-table :is(th,td):last-child{min-width:68px}
.ll-table td:last-child{white-space:nowrap}
.ll-table .ltag{display:inline-flex;align-items:center;gap:5px;font-weight:700;line-height:1.5;white-space:nowrap}
.ll-table .ltag .ico{width:15px;height:15px;stroke-width:2.4}
.ltag.yes{color:var(--mint)}.ltag.short{color:var(--amber)}.ltag.no,.ltag.maybe{color:var(--soft)}
.ll-table .ll-sep > *{border-top:1px solid var(--line-bright)}
.ll-why{margin-top:20px}
.tier-panel .model-row{grid-template-columns:232px minmax(0,1fr) 46px 62px}
.model-foot{margin-top:16px;max-width:960px;font-size:15px;color:var(--muted)}
.source-panels{display:grid;grid-template-columns:1fr 1fr;gap:20px}
.source-figure{display:grid;grid-template-columns:minmax(160px,195px) minmax(0,1fr);align-items:center;gap:24px;margin:31px 0 25px}
.source-dial{position:relative;aspect-ratio:1}
.source-dial svg{width:100%;height:100%}
.source-dial .score-value strong{font-size:36px;color:var(--text)}
.source-dial .score-value small{color:var(--muted)}
.source-legend{display:grid;gap:15px}
.source-legend li{display:grid;grid-template-columns:10px minmax(0,1fr) 33px;gap:10px;align-items:center;color:var(--soft);font-size:14px;line-height:1.5}
.source-legend b{text-align:right;font:650 16px/1.3 var(--numbers)}
.source-legend .own{color:var(--mint-light);font-weight:700}
.source-stat{margin-top:16px;padding:16px 18px;border-left:3px solid var(--mint);background:#132c2e;border-radius:0 9px 9px 0;color:#c9e4df;font-size:16px}
.featured-source{margin-top:22px;padding:18px 20px;border-radius:13px;background:#1b2839;border:1px solid #364860}
.featured-source p{color:var(--soft)}
.featured-source strong{color:var(--text)}
.featured-source .source-number{display:flex;gap:12px;align-items:baseline;margin-bottom:8px}
.source-number b{font:750 34px/1.3 var(--numbers);color:var(--amber);letter-spacing:-.04em}
.source-number span{font-size:15px;color:var(--soft)}
.source-actions{margin-top:11px;display:flex;gap:14px 25px;flex-wrap:wrap}
.source-actions .text-link{font-size:14px}
.source-list li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px;align-items:center;padding:13px 0;border-bottom:1px solid var(--line)}
.source-list li:last-child{border-bottom:0}
.source-list li > div{color:var(--text)}
.source-list small{display:block;color:var(--muted);font-size:14px;margin-top:3px}
.source-list b{font-size:17px;color:var(--soft)}
.source-list .mine > div,.source-list .mine b{color:var(--mint)}
.task-head{display:grid;grid-template-columns:minmax(0,1fr) 195px;gap:30px;align-items:end;margin-bottom:25px}
.task-head .section-head{margin:0}
.progress-card{display:grid;gap:10px;padding:13px 16px;background:var(--panel);border:1px solid var(--line);border-radius:12px}
.js .progress-card.with-js{display:grid !important}
.progress-label{display:flex;align-items:center;justify-content:space-between;gap:10px}
.progress-label span{font-size:14px;color:var(--soft)}
.progress-label output{font:700 18px/1.4 var(--numbers);color:var(--mint)}
.progress-line{display:flex;gap:4px}
.progress-line i{flex:1;height:9px;border-radius:2px;background:#35465c}
.progress-line i.done{background:var(--mint)}
.task-list{display:grid;gap:14px}
.task{display:grid;grid-template-columns:45px minmax(0,1fr) auto;gap:19px;align-items:start;padding:24px 26px;border:1px solid var(--line);border-radius:16px;background:var(--panel)}
.task.first{border-color:#347761;background:radial-gradient(ellipse 500px 245px at 0 0,#17443b80,transparent), linear-gradient(125deg,#13272d,#111c2a 65%)}
.task:target{border-color:var(--mint);box-shadow:0 0 0 3px #56e6c020}
.task-no{display:inline-flex;width:43px;height:43px;align-items:center;justify-content:center;border:1px solid var(--line-bright);border-radius:13px;background:var(--raised);color:var(--soft);font:700 19px/1 var(--numbers)}
.task.first .task-no{color:var(--ink);background:var(--mint);border-color:var(--mint)}
.task-content{min-width:0}
.task-tags{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}
.task-tags .stage-label{color:var(--muted);font-size:14px;margin-left:2px}
.task h3{font-size:21px;margin-bottom:7px}
.task .reason{max-width:800px;color:var(--soft);font-size:16px}
.task .explain{color:var(--muted);font-size:15px;margin-top:7px}
.done-label{position:relative;display:flex;justify-content:center;align-items:center;gap:9px;min-height:46px;padding:9px 14px;border-radius:10px;border:1px solid var(--line-bright);background:var(--panel-deep);color:var(--soft);font-size:15px;font-weight:650;white-space:nowrap}
.done-label input{width:20px;height:20px;margin:0;accent-color:var(--mint)}
.done-label:hover{border-color:var(--mint)}
.task:has(input:checked){border-color:var(--mint-line);background:#102824}
.task:has(input:checked) .done-label{border-color:var(--mint-line);background:var(--mint-bg);color:var(--mint)}
.task:has(input:checked) .task-no{color:var(--mint);background:#1a3c35;border-color:var(--mint-line)}
.task-tools{display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-top:13px}
.task-tools .text-link{font-size:14px}
.prompt{margin-top:14px;border-top:1px solid var(--line)}
.prompt summary{padding:8px 0;min-height:48px;max-width:265px}
.prompt-box{margin-top:3px;margin-bottom:4px;padding:18px 20px;background:#0b1623;border:1px solid #33495e;border-radius:12px}
.prompt-box p{font-size:16px;color:#d7e4f5;line-height:1.8;user-select:text}
.prompt-box .btn{margin-top:15px}
.task-foot{margin-top:15px;color:var(--muted);font-size:14px}
.recheck{margin-top:24px;padding:26px 29px;display:flex;align-items:center;justify-content:space-between;gap:30px;background:linear-gradient(120deg,#142b30,#122131);border-color:#2c514f}
.recheck h3{font-size:21px}
.recheck p{color:var(--soft);margin-top:7px;max-width:725px}
.recheck .btn{flex-shrink:0}
.trust-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
.trust-cards > div{padding:25px 27px}
.trust-cards > div + div{border-left:1px solid var(--line)}
.trust-cards strong{display:block;font:700 31px/1.25 var(--numbers);letter-spacing:-.035em;color:var(--text)}
.trust-cards strong small{font:600 17px/1.4 var(--font);margin-left:4px;color:var(--soft)}
.trust-cards p{margin-top:7px;font-size:16px;color:var(--muted)}
.cautions{display:grid;gap:12px;margin:24px 0}
.cautions p{display:flex;gap:12px;color:var(--soft)}
.cautions .ico{color:var(--blue);margin-top:4px}
.answer-example{padding:22px 0}
.answer-example + .answer-example{border-top:1px solid var(--line)}
.answer-meta{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:13px}
.answer-meta strong{font-size:17px}
.answer-meta small{color:var(--muted)}
.answer-example h4{font-size:18px}
.answer-example blockquote{margin-top:14px;padding:18px 21px;border:1px solid var(--line);border-radius:11px;background:#0c1623;white-space:pre-line;color:var(--soft);line-height:1.85;font-size:16px}
.answer-example .finding-answer{display:flex;gap:9px;margin-top:12px;color:var(--amber)}
.answer-example .finding-answer .ico{margin-top:4px}
.try-list{margin-top:14px}
.try-list li{padding:15px 0;display:flex;align-items:center;justify-content:space-between;gap:16px;border-top:1px solid var(--line)}
.try-list .btn{flex-shrink:0}
.method-grid{display:grid;grid-template-columns:1fr 1fr;gap:0 36px;margin-bottom:20px}
.method-grid > div{display:grid;grid-template-columns:115px 1fr;gap:15px;padding:13px 0;border-bottom:1px solid var(--line)}
.method-grid dt{color:var(--muted);font-size:15px}
.method-grid dd{color:var(--text)}
.method-text p{color:var(--soft)}
.method-text h4{margin:24px 0 9px;font-size:18px}
.method-text ul{display:grid;gap:12px}
.method-text li{position:relative;padding-left:18px;color:var(--soft)}
.method-text li::before{content:"";position:absolute;left:0;top:.7em;width:6px;height:6px;background:var(--mint);border-radius:50%}
.return-row{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin-top:32px}
.return-row .text-link{color:var(--soft)}
.footer{margin-top:83px;background:#090f19;border-top:1px solid var(--line)}
.footer-grid{display:grid;grid-template-columns:1.45fr repeat(4,1fr);gap:30px;padding:46px 0 35px}
.footer h3{font-size:15px;margin-bottom:12px;color:var(--text)}
.footer a:not(.brand){display:flex;align-items:center;min-height:44px;font-size:14px;color:var(--muted)}
.footer a:hover{color:var(--mint)}
.footer-brand p{margin-top:12px;color:var(--muted);font-size:14px}
.footer-bottom{display:flex;align-items:center;justify-content:space-between;gap:15px;flex-wrap:wrap;padding:22px 0 30px;border-top:1px solid var(--line);color:var(--muted);font-size:14px}
.toast{position:fixed;z-index:80;bottom:30px;left:50%;transform:translateX(-50%) translateY(10px);max-width:min(460px,calc(100vw - 36px));width:max-content;padding:15px 23px;border-radius:13px;border:1px solid #4f6a7e;background:#213346;color:var(--text);box-shadow:0 14px 40px #0006;opacity:0;pointer-events:none;transition:opacity .15s, transform .15s;font-size:16px;text-align:center}
.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}
/* 지난 조사와 비교(12/17): 1년 안에 다시 맡긴 고객의 리포트 맨 위 */
.before-after{margin-top:28px}
.ba-table{width:100%;border-collapse:collapse;margin:12px 0 4px;font-size:15px}
.ba-table th,.ba-table td{padding:11px 8px;border-top:1px solid var(--line);text-align:left;vertical-align:middle}
.ba-table thead th{border-top:0;color:var(--muted);font-weight:600;font-size:14px}
.ba-table tbody th{font-weight:600}
.ba-table td.num{white-space:nowrap;font-family:var(--numbers)}
.ba-table td small{color:var(--muted);margin-left:4px}
.ba-table .tag{white-space:nowrap}
.ba-table tbody th{word-break:keep-all}
@media (max-width:560px){
.ba-table thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.ba-table tr{display:grid;grid-template-columns:1fr 1fr auto;column-gap:12px;align-items:end;padding:12px 0;border-top:1px solid var(--line)}
.ba-table th,.ba-table td{border:0;padding:0}
.ba-table tbody th{grid-column:1/-1;margin-bottom:6px}
.ba-table td.num::before{content:attr(data-l);display:block;margin-bottom:2px;color:var(--muted);font:500 12px/1.4 var(--font)}
.ba-table td:empty{display:none}
}
@media (max-width:1120px){
.wrap{width:calc(100% - 64px)}
.top-inner{gap:17px}
.main-menu{gap:19px;margin-left:4px}
.main-menu a,.top-login{font-size:14px}
.top-end{gap:14px}
.hero-grid{gap:21px 28px}
.hero-lead h1{font-size:clamp(32px,3.55vw,40px)}
.score{grid-template-columns:156px minmax(0,1fr);gap:20px}
.score-value strong{font-size:40px}
.score-note{padding-inline:12px}
.score-note-top{font-size:14px}
.score-note-top strong{font-size:17px}
.score-note p{font-size:13px}
.comparison{padding-inline:19px}
.rival{grid-template-columns:75px minmax(0,1fr) 48px;gap:9px}
.priority{grid-template-columns:165px minmax(0,1fr) auto;gap:20px;padding-inline:22px}
.priority h2{font-size:20px}
.priority p{font-size:15px}
.pad{padding-inline:24px}
.source-figure{grid-template-columns:155px minmax(0,1fr);gap:17px}
.source-legend{gap:12px}
.source-legend li{gap:8px}
.stage{padding-inline:23px}
.qname{font-size:13px}
.topic{padding-inline:20px}
.model-row{grid-template-columns:90px minmax(0,1fr) 42px 55px;gap:8px}
}
@media (max-width:980px){
.main-menu,.top-end{display:none}
.phone-menu{display:block}
.top-inner{min-height:62px}
.hero-grid{grid-template-areas:"lead" "priority" "compare";grid-template-columns:1fr;gap:20px}
.hero-lead{padding:6px 0 3px}
.hero-lead h1{font-size:40px}
.score{grid-template-columns:184px minmax(0,1fr);gap:24px}
.score-note{padding:12px 16px}
.score-note p{font-size:14px}
.score-note-top{font-size:15px}
.score-note-top strong{font-size:19px}
.comparison{padding:24px 26px 8px}
.rival{grid-template-columns:100px minmax(0,1fr) 56px;min-height:38px}
.priority{grid-template-columns:150px minmax(0,1fr)}
.priority .btn{grid-column:2;justify-self:start}
.zero-block{padding-right:17px}
.contents{grid-template-columns:repeat(3,minmax(0,1fr))}
.contents a:nth-child(4)::before{display:none}
.report-section{padding-top:65px}
.question-figure{padding-inline:20px}
.question-top{padding-inline:24px}
.qname{font-size:13px}
.plot-frame{margin-left:24px}
.topic-links{grid-template-columns:1fr}
.topic{padding:19px 24px 12px}
.topic + .topic{border-left:0;border-top:1px solid var(--line)}
.topic p{margin-top:5px}
.topic .text-link{margin-top:4px}
.topic-note{padding-inline:24px}
.question-list li,.qtable-head{grid-template-columns:80px minmax(0,1fr) 108px 108px;gap:12px}
.hits{gap:6px}
.diagnosis{grid-template-columns:1fr;padding:0 25px}
.stage{padding:24px 0}
.stage + .stage{border-left:0;border-top:1px solid var(--line-bright)}
.stage + .stage::before{content:"↓";top:-15px;left:auto;right:0}
.stage .segments,.stage .bar,.search-block{max-width:470px}
.stage-number{font-size:33px}
.two-col,.source-panels{grid-template-columns:1fr}
.scrape-split{grid-template-columns:1fr;gap:0}
.source-figure{grid-template-columns:210px minmax(0,1fr);max-width:540px;gap:35px}
.source-legend li{font-size:16px}
.source-legend{gap:17px}
.model-row{grid-template-columns:95px minmax(0,1fr) 54px 67px;gap:13px}
.footer-grid{grid-template-columns:repeat(4,1fr)}
.footer-brand{grid-column:1/-1}
.method-grid{grid-template-columns:1fr}
}
@media (max-width:820px){
.wrap{width:calc(100% - 48px)}
.domain{display:none}
.qplot{height:200px}
.qname{font-size:13px}
.compare-call{font-size:13px;padding:7px 9px}
.filter button{padding-inline:13px}
.question-list li{grid-template-columns:1fr 1fr;padding:20px 2px;gap:11px 20px}
.qtable-head{display:none}
.qtype,.qtext{grid-column:1/-1}
.hits .model{display:inline-block;color:var(--muted);font:500 13px/1.4 var(--font)}
.hits{gap:8px;flex-wrap:wrap}
.recheck{flex-direction:column;align-items:start;gap:20px}
.task{grid-template-columns:42px minmax(0,1fr)}
.task .done-label{grid-column:2;justify-self:start}
.task h3{font-size:20px}
.task-head{grid-template-columns:1fr;gap:18px}
.progress-card{max-width:280px}
.trust-cards > div{padding-inline:20px}
}
@media (max-width:720px){
.wrap{width:calc(100% - 40px)}
.meta{min-height:68px;padding-block:10px;gap:10px}
.meta-end .date-desktop,.meta-end .tag{display:none}
.meta-end .btn{margin-left:0}
.phone-date{display:block;margin-top:-5px;margin-bottom:20px;font-size:14px;color:var(--muted)}
.hero-lead h1{font-size:clamp(28px,6.3vw,38px)}
.hero-scope{font-size:15px}
.priority{grid-template-columns:1fr;gap:15px;padding:21px}
.zero-block{border-right:0;padding:0}
.zero-block svg{height:16px;margin-top:7px}
.zero-top strong{font-size:24px}
.zero-top span{font-size:15px}
.priority .btn{grid-column:1;justify-self:stretch}
.priority h2{font-size:21px}
.priority p{font-size:16px}
.contents a{font-size:14px}
.comparison{padding:22px 20px 8px}
.comparison h2{font-size:21px}
.section-head{margin-bottom:21px}
.section-head > p:last-child:not(.kicker){font-size:16px}
.section-head h2{font-size:28px}
.report-section{padding-top:59px}
.panel-title{font-size:21px}
.question-top{padding:23px 21px 0}
.question-top .panel-title{font-size:21px}
.question-figure{padding-inline:21px}
.plot-frame{margin:24px 0 21px}
.qplot{display:grid;grid-template-columns:1fr;gap:0;height:auto;background:none;border:0}
.qcol{display:grid;grid-template-columns:102px minmax(0,1fr);align-items:center;padding-right:29px;height:38px}
.qcol::before{content:"";position:absolute;left:102px;right:29px;height:12px;border-radius:3px;background:#223147}
.qname{position:static;grid-column:1;grid-row:1;padding-right:8px;text-align:left;font-size:14px;line-height:1.4}
.qname span{display:inline}
.qfill{position:relative;grid-column:2;grid-row:1;left:auto;bottom:auto;width:calc(var(--q) * 10%);height:12px;border-radius:3px;background:linear-gradient(90deg,#278c7e,var(--mint))}
.qfill b{top:50%;bottom:auto;left:calc(100% + 9px);transform:translateY(-50%);text-align:left;width:auto;font-size:15px}
.qcol.problem .qfill::after{display:none}
.axis-label,.best-call,.best-line,.compare-call,.compare-bracket{display:none}
.mobile-chart-caption{display:flex;align-items:start;gap:10px;margin-top:16px;padding:12px 14px;border-radius:10px;border:1px solid var(--mint-line);background:var(--mint-bg);color:var(--mint-light);font-size:15px}
.mobile-chart-caption .ico{margin-top:2px}
.topic{padding:20px 21px 12px}
.topic-note{padding:17px 21px}
.fold-panel{padding-inline:20px}
.fold-panel > summary{font-size:16px;min-height:62px}
.filter{gap:7px}
.filter button{padding-inline:12px;font-size:14px}
.pad{padding:23px 21px}
.card-head{flex-wrap:wrap;gap:10px}
.checks .pad{padding-bottom:10px}
.search-actions{padding:19px 21px}
.search-actions > div{gap:6px 21px}
.source-figure{grid-template-columns:155px minmax(0,1fr);gap:20px}
.source-legend{gap:13px}
.source-legend li{font-size:14px}
.trust-cards{grid-template-columns:1fr}
.trust-cards > div{padding:19px 21px;display:flex;align-items:center;gap:20px}
.trust-cards > div + div{border-left:0;border-top:1px solid var(--line)}
.trust-cards strong{min-width:85px;font-size:29px}
.trust-cards p{margin:0}
.task{padding:20px;gap:15px;grid-template-columns:38px minmax(0,1fr)}
.task-no{width:38px;height:38px;font-size:17px;border-radius:11px}
.task-content{display:contents}
.task-tags{grid-column:2;grid-row:1;margin:0;align-self:center}
.task-content > :not(.task-tags),.task .done-label{grid-column:1/-1}
.task .done-label{justify-self:stretch}
.task h3{margin:0;font-size:20px}
.task .reason,.task .explain,.task .prompt,.task .task-tools{margin:0}
.task .prompt summary{max-width:100%}
.task-tools .btn{flex:1 1 auto}
.task .prompt-box{padding:15px}
.task .prompt-box .btn{width:100%}
.recheck{padding:23px 21px}
.recheck .btn{width:100%}
.footer{margin-top:60px}
.footer-grid{grid-template-columns:repeat(2,1fr);gap:26px 24px;padding-top:30px}
}
@media (max-width:500px){
.top-inner{min-height:62px}
.brand{font-size:22px}
.brand-area{gap:10px}
.example{font-size:13px;padding:4px 8px}
.crumbs{gap:8px}
.crumbs strong{font-size:18px}
.meta-end .btn{padding-inline:12px;font-size:14px}
.hero-lead{padding-top:2px}
.hero-lead h1{font-size:clamp(26px,7.1vw,33px);line-height:1.4}
.hero-scope{margin-top:10px}
.score{margin-top:19px;grid-template-columns:127px minmax(0,1fr);gap:16px}
.score-value{gap:2px}
.score-value strong{font-size:34px}
.score-value small{font-size:13px}
.score-note{padding:9px 11px}
.score-note-top{font-size:13px;gap:5px}
.score-note-top strong{font-size:16px}
.score-note p{font-size:13px;line-height:1.5;margin-top:4px}
.score-notes{gap:8px}
.score-note-top .desktop-word{display:none}
.hero-grid{gap:20px}
.priority{border-radius:16px}
.rival{grid-template-columns:70px minmax(0,1fr) 43px;gap:9px;padding-inline:7px;font-size:14px}
.rival > b{font-size:15px}
.comparison-table th,.comparison-table td{padding-inline:3px;font-size:13px}
.comparison-table :is(th,td):first-child{width:35%}
.comparison-foot{font-size:14px}
.contents{margin-top:22px}
.contents a{font-size:14px;gap:4px}
.contents a span{font-size:13px}
.section-head h2{font-size:26px}
.section-head .kicker{font-size:14px;margin-bottom:10px}
.panel,.task{border-radius:16px}
.qcol{grid-template-columns:95px minmax(0,1fr)}
.qcol::before{left:95px}
.qname{font-size:14px}
.question-list li{gap:9px}
.hits{gap:6px;flex-wrap:wrap;font-size:14px}
.hits .model{flex:0 0 100%;font-size:14px}
.filter button{padding-inline:11px;font-size:13px}
.diagnosis{padding-inline:21px}
.stage .segments{gap:4px}
.stage .search-line .segments{gap:3px}
.stage .search-line{grid-template-columns:51px minmax(0,1fr) 49px;gap:9px}
.stage .search-line strong{font-size:14px}
.model-label{flex-wrap:wrap;gap:5px 10px}
.model-row{grid-template-columns:88px minmax(0,1fr) 40px 48px;gap:8px;font-size:14px}
.tier-panel .model-row{grid-template-columns:minmax(0,1fr) 42px 56px;row-gap:5px}
.tier-panel .ai-name{grid-column:1 / -1}
.tier-panel .ai-name em{white-space:normal}
.model-row b{font-size:16px}
.model-row small{font-size:13px}
.name-legend{gap:8px}
.name-legend > div + div{padding-left:10px}
.name-legend span{gap:5px;font-size:13px}
.name-legend strong{font-size:24px}
.name-table :is(th,td):first-child{width:49%}
.name-table th,.name-table td{padding-inline:3px}
.source-figure{grid-template-columns:1fr;gap:24px;margin:24px 0}
.source-dial{width:min(205px,75%);margin-inline:auto}
.source-legend{gap:14px}
.source-legend li{font-size:15px}
.source-legend li b{font-size:17px}
.source-actions{gap:0 16px}
.task-tags{gap:6px}
.task-tags .stage-label{font-size:13px}
.try-list li{align-items:start;flex-direction:column;gap:10px}
.try-list .btn{min-width:100px}
.answer-example blockquote{padding:15px}
.answer-meta{gap:8px}
.method-grid > div{grid-template-columns:85px 1fr;gap:12px}
.return-row .btn{width:100%}
.footer-grid{gap:22px 16px}
}
@media (max-width:360px){
.wrap{width:calc(100% - 32px)}
.score{grid-template-columns:108px minmax(0,1fr);gap:14px}
.score-value strong{font-size:30px}
.score-value small{font-size:13px}
.score-note{padding-inline:9px}
.score-note-top{flex-wrap:wrap;gap:1px 7px}
.hero-lead h1{font-size:25px}
.priority{padding:18px}
.comparison{padding-inline:16px}
.contents{grid-template-columns:repeat(2,minmax(0,1fr))}
.contents a:nth-child(4)::before{display:block}
.contents a:nth-child(odd)::before{display:none}
.model-row{grid-template-columns:86px minmax(0,1fr) 36px 44px;gap:5px}
.task{padding:17px}
}
@media (prefers-reduced-motion:reduce){
*,*::before,*::after{animation:none !important;transition:none !important;scroll-behavior:auto !important}
}
@media print{
@page{size:A4;margin:14mm}
:root{color-scheme:light;--bg:#fff;--panel:#fff;--panel-deep:#f5f7fa;--raised:#f1f4f7;--line:#b8c4d1;--line-bright:#98aabc;--text:#102035;--soft:#263b50;--muted:#465b73;--mint:#00755c;--mint-light:#006c56;--mint-line:#80b2a6;--mint-bg:#e4f5ef;--amber:#8a4b00;--amber-bg:#fff0dd;--coral:#ac243c;--violet:#5443a0;--track:#e6edf4}
html,body{background:white;font-size:10.5pt}
body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
.wrap{width:100%}
.top{position:static;background:white;border-bottom:1px solid var(--line)}
.top-inner{min-height:45px}
.brand{color:#18273c}
.brand .brand-mark{margin-left:0}
.brand .brand-mark-tile{display:inline}
.main-menu,.top-end,.phone-menu,.skip,.footer,.contents,.btn,.text-link,.done-label,.filter,.toast,.return-row,.js .with-js,.js .with-js.flex,.js .progress-card.with-js{display:none !important}
.example{color:#57428c;background:#f2edff}
.overview,.comparison,.priority,.diagnosis,.recheck,.task,.task.first,.score-note,.score-note.web,.topic-links,.featured-source,.prompt-box,.name-evidence,.chart-note,.chart-note.warning,.source-stat,.answer-example blockquote{background:white;color:var(--text);box-shadow:none}
.score-note.web p,.score-note p,.zero-top span,.zero-top strong small,.prompt-box p,.name-evidence p,.source-stat{color:var(--soft)}
.hero-grid{grid-template-columns:1fr;grid-template-areas:"lead" "priority" "compare"}
.hero-lead h1{font-size:27pt}
.score{max-width:500px}
.score-dial::before{display:none}
.priority{grid-template-columns:150px 1fr}
.section-head h2{font-size:22pt}
.section-head,.panel-title,.fold-panel > summary{break-after:avoid}
.report-section{padding-top:32px}
.panel,.task,.answer-example,.stage,.topic,.try-list li,.question-list li,.finding,.source-list li,.chart-note{break-inside:avoid}
.question-panel,.fold-panel,.comparison{break-inside:auto}
.two-col,.source-panels{display:block}
.scrape-split{display:block}
.two-col > * + *,.source-panels > * + *{margin-top:16px}
.task{display:block}
.task-content{display:block}
.task-no{float:right}
.task-tags,.task h3{margin-bottom:8px}
.task .prompt{margin-top:12px}
.task-list{display:block}
.task-list > li{margin-bottom:13px}
details > summary::after{display:none}
.self.rival{background:#e7f6ef}
.rival.self .bar{background:#cce6dd}
.rival .bar i,.bar.brand-bar i{animation:none}
.chart-note .ico,.finding-answer .ico{color:var(--amber)}
.question-list li{display:grid;grid-template-columns:1fr 1fr}
.qtable-head{display:none}
.qtype,.qtext{grid-column:1/-1}
.hits .model{display:inline}
.prompt-box p,.answer-example blockquote{font-size:10.5pt}
.phone-date{display:none}
.meta-end .date-desktop,.meta-end .tag{display:inline-flex}
}
.axis-label{white-space:nowrap}
.best-line{height:13px}
main .text-link{min-height:44px;padding:9px 15px;border:1px solid var(--mint-line);border-radius:999px;background:#56e6c00d}
main .text-link:hover{background:var(--mint-bg);border-color:var(--mint);text-decoration:none}
@media print{
main .text-link{border-color:#999;background:none}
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
.meta .crumbs .example{margin-left:2px}
@media(max-width:720px){
.meta .crumbs,.meta .meta-end{width:100%}
.meta{flex-wrap:wrap;row-gap:10px}
}
.sample-band{background:#2c263a;border-bottom:1px solid #4b4064;color:#e6dcff}
.sample-band .wrap{display:flex;align-items:center;justify-content:space-between;gap:10px 16px;padding-block:11px;font-size:16px;flex-wrap:wrap}
.sample-band span a{color:#fff;font-weight:650;text-decoration:underline;text-underline-offset:3px}
.sample-end{padding-top:80px}
.sample-end h2{font-size:clamp(26px,2.65vw,34px)}
.sample-end>p{margin-top:9px;color:var(--soft)}
.se-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-top:22px}
.se-grid .panel{display:flex;flex-direction:column;align-items:flex-start;gap:4px}
.se-grid .panel-desc{margin-bottom:20px}
.se-grid .btn{margin-top:auto}
.se-hot{background:linear-gradient(150deg,#132e30,#11232b 72%);border-color:#34715f}
.se-acts{display:flex;flex-wrap:wrap;gap:9px;margin-top:auto}
@media(max-width:820px){
.se-grid{grid-template-columns:1fr}
}
.meta-end .btn{margin-left:0}
.share-box{margin:18px 0 26px}
.share-box .summary-title .ico{width:18px;height:18px;margin-right:8px;vertical-align:-3px}
.share-box form{margin:0}
.share-box .url-line{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:14px}
.share-box code{flex:1 1 260px;min-width:0;padding:11px 14px;border:1px solid var(--line-bright);border-radius:11px;background:#0c1623;font-size:14px;overflow-wrap:anywhere}
.share-said{display:flex;gap:9px;align-items:flex-start;margin-bottom:10px;color:var(--mint)}
.share-said .ico{flex:none;width:18px;height:18px;margin-top:4px}
.acts{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.acts.top-gap{margin-top:22px}
.notebox{display:flex;gap:11px;padding:15px 17px;border-radius:13px;border:1px solid var(--line);background:#0e1927;color:var(--soft);font-size:15px;line-height:1.65}
.notebox .ico{margin-top:3px;color:var(--mint)}
/* 고객 리포트(report-main.ts): 질문 수와 반복 수가 상품마다 달라서 칸 수를 값으로 받는다 */
.qplot.free{grid-template-columns:repeat(var(--qs),minmax(0,1fr));background:linear-gradient(#1e3043 1px,transparent 1px) left top / 100% calc(100% / var(--qmax))}
.tier-panel .model-row{grid-template-columns:minmax(232px,330px) minmax(0,1fr) 46px 62px}
.tier-panel .ai-name em{white-space:normal}
.qplot.free .qfill{height:calc(var(--q) / var(--qmax) * 100%);max-width:74px;margin-inline:auto;right:23%}
.hits.free i{width:calc(var(--of) * 12px);max-width:100%}
.hits.free i::before{width:calc(var(--n) * 12px)}
.hero-lead h1 em{display:inline-block}
.rivals.free .rival{grid-template-columns:128px minmax(0,1fr) 56px}
.named-bars .self .bar,.rivals.free .self .bar{background:#24374a}
.model-panel.free .model-row{grid-template-columns:124px minmax(0,1fr) 46px 62px}
.finding .text-link{margin-top:9px}
.panel-desc + .pass-list{margin-top:20px}
.all-answers{display:flex;width:fit-content;align-items:center;gap:6px;min-height:34px;color:var(--mint);font-size:14px;font-weight:650;white-space:nowrap}
.all-answers .ico{width:15px;height:15px}
.all-answers:hover{color:var(--mint-light);text-decoration:underline}
.priority .segments{height:20px;margin-top:10px;gap:4px}
.search-line.wide{grid-template-columns:minmax(0,1fr) auto}
.stage .segments i.issue{background:#483726}
.finding p{overflow-wrap:anywhere}
.check-foot{margin-top:14px;padding-bottom:8px}
.pass-list .status{flex-shrink:0}
.pass-list b{display:block;font-weight:650;color:var(--text)}
.pass-list small{color:var(--muted)}
#search-check .source-actions{padding-bottom:10px}
.named-bars{display:grid;gap:15px;margin-top:22px}
.named-bars li{display:grid;grid-template-columns:minmax(0,190px) minmax(0,1fr) 32px;gap:14px;align-items:center}
.named-bars b{display:block;font-size:16px;font-weight:650;line-height:1.4}
.named-bars small{display:block;line-height:1.45;color:var(--muted)}
.named-bars .bar{height:14px;border-radius:5px}
.named-bars em{text-align:right;font:700 18px/1.3 var(--numbers)}
.named-bars .self{margin-top:3px;padding-top:17px;border-top:1px solid var(--line)}
.named-bars .self b,.named-bars .self em{color:var(--mint)}
.named-links{margin-top:18px}
.named-links li{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:13px 0;border-top:1px solid var(--line)}
.source-panels.odd > :first-child{grid-column:1/-1}
.source-list a{display:inline;color:var(--text);overflow-wrap:anywhere}
.source-list a .ico{display:inline-block;width:14px;height:14px;margin-left:6px;vertical-align:-1px;color:var(--muted)}
.source-list a:hover{color:var(--mint)}
.answer-example .from{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:12px;font-size:14px;color:var(--muted)}
.answer-example .from a{display:inline-flex;align-items:center;gap:5px;min-height:30px;color:var(--soft);overflow-wrap:anywhere}
.answer-example .from a:hover{color:var(--mint)}
.answer-example .from .ico{width:13px;height:13px}
.answer-example blockquote .rest > summary{display:inline-flex;min-height:44px;margin-top:6px;color:var(--mint)}
.answer-example .tag .ico{width:14px;height:14px}
.report-tm{margin-top:26px}
.meta > .crumbs .domain{overflow-wrap:anywhere}
.answers-top{padding-bottom:34px}
.answers-top h1{max-width:900px;font-size:clamp(25px,3vw,36px);line-height:1.42}
.answers-body .notebox{margin-top:26px}
.way-block{padding-top:24px}
.way-block h2{font-size:22px}
.way-block h2 small{margin-left:7px;font-size:15px;font-weight:500;letter-spacing:-.02em;color:var(--muted)}
.answers-nav{display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;margin-top:28px}
.task .prompt-box p,.answer-example blockquote{white-space:pre-line}
@media (max-width:820px){
.all-answers{min-height:44px}
}
@media (max-width:720px){
.qplot.free{grid-template-columns:1fr;background:none}
.tier-panel .model-row{grid-template-columns:minmax(0,1fr) 42px 56px}
.qplot.free .qfill{right:auto;width:calc(var(--q) / var(--qmax) * 100%);height:12px;max-width:none;margin-inline:0}
.priority .segments{height:16px;margin-top:8px}
.rivals.free .rival{grid-template-columns:104px minmax(0,1fr) 43px}
.model-panel.free .model-row{grid-template-columns:108px minmax(0,1fr) 40px 48px}
.named-bars{gap:17px}
.named-bars li{grid-template-columns:minmax(0,1fr) 34px;gap:8px 12px}
.named-bars li > span:first-child{grid-column:1}
.named-bars em{grid-column:2;grid-row:1;font-size:20px}
.named-bars .bar{grid-column:1/-1;height:11px}
.named-links li{flex-direction:column;align-items:start;gap:2px}
.answers-nav .btn{flex:1 1 40%}
}
@media print{
.rivals.free .self .bar,.named-bars .self .bar{background:#cce6dd}
.share-box,.all-answers,.answers-nav,#all-answers,.named-links,.report-tm ~ *{display:none !important}
.check-foot,.comparison-foot,.qfoot{break-before:avoid}
.named-bars li,.named-links li{break-inside:avoid}
.section-head,.detail-line,.comparison-table,.named-bars,.name-table{break-inside:avoid}
.section-head h2,.section-head p{break-after:avoid}
.score-dial circle[stroke="#253b44"]{stroke:#d9e2ea}
.score-dial circle[stroke="#254440"]{stroke:#b8c4d1}
.hits i{background:repeating-linear-gradient(90deg,#d5dee8 0 9px,transparent 9px 12px)}
.status.info,.tag.idea{background:#eeeaf8;color:#4d3f86;border-color:#b5abd6}
mark{background:#d3f0e5;color:#0b4436;box-shadow:none}
.stage + .stage::before{background:#e7edf3;color:#263b50}
.priority .segments i.issue,.stage .segments i.issue{background:#f7e3c8;border-color:#c98b4a}
.stage .segments i.info{background:#e3dcf5;border-color:#9a8cc9}
.stage .segments i.off{background:#e4eaf1}
.answer-example{break-inside:auto}
.answer-example .answer-meta,.answer-example h4{break-after:avoid}
.answer-example blockquote .rest > summary{display:none}
.hero-lead h1 em{color:var(--mint)}
.bar,.segments i,.hits i,.stacked i,.swatch{-webkit-print-color-adjust:exact;print-color-adjust:exact}
.source-panels.odd > :first-child{margin-bottom:16px}
}

/* 질문별 근거 한눈에(할 일 66): 샘플 리포트와 고객 리포트가 같이 씀 */
.answer-example .from.with b{font-weight:600;color:var(--text)}
.evidence{margin-bottom:20px}
.ev-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px 34px;margin-top:12px}
.ev-grid h3,.ev-grid h4{font-size:15px;color:var(--muted);font-weight:600;margin:0 0 6px}
.ev-names,.ev-src{list-style:none;padding:0;margin:0}
.ev-names li,.ev-src li{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--line);font-size:15px}
.ev-names li span,.ev-src li>span,.ev-src li a{flex:1;min-width:0;overflow-wrap:anywhere}
.ev-names li.me span,.ev-src li.mine>span{color:var(--mint);font-weight:650}
.ev-names small,.ev-src small{font-size:12px;color:var(--muted);font-weight:400}
.ev-src li a{display:inline-flex;align-items:center;gap:5px;color:var(--soft)}
.ev-src .ico{width:13px;height:13px}
@media (max-width:720px){.ev-grid{grid-template-columns:1fr}}
`;
