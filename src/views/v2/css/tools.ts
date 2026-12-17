// 새 디자인 2단계에서 더한 모양: 도구 찾기, 도구 페이지, 모음, 연결, 올리기, 안내 글(약관·API). main + extra 뒤에 붙는다
export const CSS_TOOLS = String.raw`
.tag.off{background:#1a2738;border-color:var(--line-bright);color:var(--muted)}
.tag.new{background:#1c2c44;border-color:#3c5577;color:#c4d6f5}
.tag.bad{background:#3a1f28;border-color:#7d4350;color:var(--coral)}
.mark.bad{background:#3a1f28;border-color:#7d4350;color:var(--coral)}
.notebox.bad{background:#3a1f28;border-color:#7d4350;color:#ffdde1}
.notebox.bad .ico{color:var(--coral)}
.tag .ico{width:14px;height:14px;flex:none}
.inline-link{font-weight:600}
code{font-family:Consolas,"SF Mono",Menlo,monospace;letter-spacing:0}
.codebox pre code{all:unset}
a.chip{display:inline-flex;align-items:center;gap:7px}
a.chip:hover{border-color:var(--mint);color:var(--mint-light)}
a.chip[aria-current]{background:var(--mint-bg);border-color:var(--mint);color:var(--mint-light)}
a.chip .ico{width:14px;height:14px}
.chip.flat{display:inline-flex;align-items:center;border-style:dashed;color:var(--muted)}
.chip.flat:hover{border-color:var(--line-bright)}
.chips.flush{margin-top:0}
.ask-side .bub{margin:17px 0 17px auto;width:fit-content}
input[type=search]::-webkit-search-cancel-button{filter:invert(1) opacity(.6)}

.result-head{margin-bottom:18px}
.result-head h2{font-size:26px}
.result-head p{margin-top:6px;color:var(--muted);font-size:16px}
#results{scroll-margin-top:60px}
.filter-box{margin-bottom:18px}
.filter-box>summary{display:flex;justify-content:flex-start;align-items:center;gap:10px;min-height:56px;padding:12px 22px;font-weight:650}
.filter-box>summary .ico{width:19px;height:19px;color:var(--mint)}
.filter-box>summary::after{margin-left:auto}
.filter-box form{padding:6px 24px 24px;border-top:1px solid var(--line)}
.filter-cols{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px 28px;padding:18px 0 20px}
.filter-cols legend,.filter-cols .legend{display:block;margin-bottom:6px;font-size:15px;font-weight:650;color:var(--muted)}
.pickbox{display:flex;align-items:center;gap:10px;min-height:44px;font-size:16px;cursor:pointer}
.pickbox input{width:20px;height:20px;margin:0;flex:none;accent-color:var(--mint)}
.filter-cols select{width:100%;min-height:50px;padding:10px 14px;border:1px solid var(--line-bright);border-radius:12px;background:#0c1623;color:var(--text);font:inherit}
.chips.on-filters{margin:0 0 18px}
.tool-card h3 a{display:block}
.tool-card h3 a:hover,.coll h3 a:hover{color:var(--mint)}
.marks{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.tool-card .tags{margin:14px 0 0}
.card .by{margin-top:12px;font-size:14px;line-height:1.55;color:var(--muted)}
.tool-card .by{margin-bottom:17px}
.tool-card.archived{border-style:dashed;background:#0f1825}
.card .btn{align-self:flex-start}
.coll .by{margin:0 0 14px}
.pager{display:flex;align-items:center;justify-content:center;gap:16px;margin-top:26px}
.pager span{color:var(--muted);font:600 16px/1 var(--numbers)}
.none-found{display:grid;grid-template-columns:50px minmax(0,1fr);gap:20px;align-items:start}
.none-found .sym{margin:0}
.none-found .acts{margin-top:20px}
.list-note{margin-top:16px}

.ph .marks{margin-top:18px}
.glance-card{padding:24px 28px 20px}
.glance-card .sumlist{margin-top:8px}
.glance-card dd{min-width:0;overflow-wrap:anywhere}
.glance-card dd small{display:block;font-weight:450;font-size:14px;color:var(--muted)}
.glance-card .mini{margin-top:10px;padding-top:12px;border-top:1px solid var(--line)}
.caution-list{display:grid;gap:9px;margin-top:18px;max-width:640px}
.bars{display:grid;gap:12px;padding-top:6px}
.bar-note{display:grid;grid-template-columns:22px minmax(0,1fr) auto;align-items:center;gap:12px}
.bar-note>.ico{margin:0}
.answer-card>p:first-child{font-size:18px;line-height:1.8;color:#d3dde9}
.answer-card .mini{margin-top:14px}
.alt-row{margin-top:16px;color:var(--muted);font-size:15px}
.alt-row .chips{margin-top:9px}
.about-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-top:18px}
.about-part h3{display:flex;align-items:center;gap:12px;font-size:19px}
.about-part p{margin-top:13px;color:var(--soft);overflow-wrap:anywhere}
.about-part:nth-child(3){grid-column:1/-1}
.about-part:nth-child(3) p{white-space:pre-line}
.facts small{margin-top:2px;font-size:15px;line-height:1.6;overflow-wrap:anywhere}
.facts p{margin-top:6px;font-size:15px;color:var(--soft)}
.facts code{display:block;margin-top:8px;padding:8px 11px;border:1px solid #2c3d54;border-radius:9px;background:#0a121d;font-size:13px;color:#cfe0f5;overflow-wrap:anywhere}
.facts .wide-fact{grid-column:1/-1;margin:0 -14px 12px;padding:18px 14px;border:1px solid #7d4350;border-radius:14px;background:#2b1a22}
.not-mean{margin-top:4px}
.not-mean summary{display:inline-flex;align-items:center;gap:9px;min-height:44px;color:var(--muted);font-size:15px;font-weight:600}
.not-mean p{margin:0 0 6px}
.note-gap{margin-top:14px}
.section>.acts{margin-top:14px}
.ask-card{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:22px 40px}
.ask-card .lab{margin-bottom:8px;font-size:15px;font-weight:650;color:var(--muted)}
.ask-card code{font-size:17px;color:var(--mint-light);overflow-wrap:anywhere}
.ask-card .acts{margin-top:16px}
.code-list{display:grid;gap:10px}
.code-list code{font-size:15px;color:#cfe0f5}
.code-list a code{text-decoration:underline;text-underline-offset:3px}
.end-acts{margin-top:30px}

.steps-gap{margin:18px 0 22px}
.tab .mini,.tab .mini+.mini{margin-top:14px}
.addr-line{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 12px;margin-top:18px;font-size:15px;color:var(--muted)}
.addr-line code{font-size:16px;color:var(--mint-light);overflow-wrap:anywhere}
.say-list p{margin:0;color:var(--text);font-size:17px}
.glance-gap{margin-top:16px}
.glance.three{grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))}
.card-name{font-size:20px}
.bub .soft{margin-top:5px;color:var(--soft)}
.login-next{margin-top:26px;max-width:644px}
.login-next .lab{font-size:15px;font-weight:650;color:var(--muted)}
.login-next .typed{margin:3px 0 12px;font-size:19px;font-weight:700;color:var(--mint-light);overflow-wrap:anywhere}
.login-next .acts{margin-top:18px}
.first-way h2{font-size:21px}
.summary-layout.even{align-items:start;gap:22px}
.summary-layout.even>*{min-width:0}
.todo code{padding:2px 6px;border-radius:6px;background:#1a2839;font-size:.88em;color:#cfe3ff;overflow-wrap:anywhere}
.codebox+.mini{margin-top:12px}
.scope-head{padding-bottom:18px}
.lines.scope{border-top:1px solid var(--line)}
.card p+p{margin-top:10px}
.short-answer{margin-top:10px;font-size:18px;line-height:1.8;color:#d3dde9}
.fold-table{margin-top:14px;overflow:hidden}
.fold-table>summary{min-height:56px;padding:12px 24px;font-weight:650}
.fold-table .scrollx{border-top:1px solid var(--line)}
.fold-table .table{min-width:820px;font-size:15px}
.say-box{margin:0;padding:18px 20px;border:1px solid #33485f;border-radius:14px;background:#0d1826;font-size:18px;line-height:1.7;font-weight:600;overflow-wrap:anywhere}
.prose h3.sec{font-size:23px;letter-spacing:-.045em}
.prose h4.sub{margin-top:30px;font-size:19px}
.prose a:not(.btn):not(.go){color:var(--mint-light);text-decoration:underline;text-underline-offset:3px}
.prose a:not(.btn):hover{color:var(--mint)}
.prose code{padding:2px 6px;border-radius:6px;background:#1a2839;border:1px solid #2c3d54;font-size:.9em;color:#cfe3ff;overflow-wrap:anywhere}
.prose section{scroll-margin-top:80px}
.prose .scrollx .table{min-width:520px}
.prose .table th,.prose .table td{padding:12px 16px;font-size:15px;line-height:1.6}
.prose ul.dots,.prose ol.nums{overflow-wrap:anywhere}
.prose ol.nums{display:grid;gap:9px;margin:14px 0 0;padding-left:24px;list-style:decimal;font-size:17px;line-height:1.75;color:#d3dde9}
.prose ol.nums li::marker{color:var(--mint);font-weight:700}
.doc-date{margin-top:14px}
.rank-top{align-items:stretch}
.notused h2{font-size:20px;color:var(--amber)}
.three-kinds h2{font-size:21px}
.three-kinds .after-list{margin-top:16px;font-size:15px}
.never-sell{border-style:dashed;border-color:#6e5a3d}
.login-wrap{padding-block:54px 20px}
.soft-lead{margin-top:9px;color:var(--soft)}
.center-acts{justify-content:center;margin-top:16px}
.mint{color:var(--mint-light)}
.amber{color:var(--amber)}
.panel.pad>.facts{margin-block:-14px}
.codebox pre{white-space:pre-wrap;overflow-wrap:anywhere}
.overview+.wrap>.first-way,.overview+.wrap>.rank-top,.overview+.wrap>.three-kinds,.overview+.wrap>.answer-card{margin-top:34px}
.go-grid:has(>:nth-child(4):last-child){grid-template-columns:repeat(auto-fit,minmax(min(440px,100%),1fr))}
.reader-head{padding-top:64px}
.reader-head h2{font-size:27px}
.reader-head+.reader{padding-top:26px}

@media(max-width:980px){.filter-cols{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 28px}.cards{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:820px){.about-grid,.ask-card{grid-template-columns:1fr}.about-part:nth-child(3){grid-column:auto}.bar-note{grid-template-columns:22px minmax(0,1fr)}.bar-note .acts{grid-column:2}}
@media(max-width:720px){.hero-actions{display:flex}.ph .hero-actions .btn{flex:1 1 auto;padding-inline:15px;white-space:nowrap}.say-list .btn{grid-column:2;justify-self:start}.say-list p{align-self:center}.prose .scrollx .table.fold{min-width:0}.prose .table.fold th,.prose .table.fold td{padding:2px 0}.cards,.cards.two{grid-template-columns:1fr}.result-head h2{font-size:22px}.filter-box form{padding:6px 20px 20px}.answer-card>p:first-child{font-size:16px}.glance-card{padding:21px 20px 18px}.none-found{grid-template-columns:1fr}.prose ol.nums{font-size:16px}.reader-head{padding-top:48px}.reader-head h2{font-size:23px}.tool-card .btn,.coll .btn{width:100%}}
@media(max-width:500px){.filter-cols{grid-template-columns:1fr}}
`;
