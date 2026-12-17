// 무료 점검의 시작 화면과 결과 화면에만 쓰는 모양(시안, views/v2/free.ts)
export const CSS_FREE = String.raw`
mark{background:#1c4b41;color:var(--mint-light);padding:1px 4px;border-radius:4px}
.mint-light{color:var(--mint-light)}
/* 통과한 수를 칸으로, 세 AI를 알약으로 */
.unit-row{display:flex;gap:4px}
.unit-row i{display:grid;place-items:center;flex:1 1 0;max-width:34px;height:26px;border-radius:5px;background:linear-gradient(150deg,#6aebc9,#3bc8a7);color:var(--ink);font:750 15px/1 var(--numbers)}
.unit-row i .ico{width:15px;height:15px;stroke-width:3}
.unit-row i.issue{background:#443426;border:1px solid #a47a48;color:var(--amber)}
.who3{display:flex;flex-wrap:wrap;gap:6px}
.say{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:30px;padding:3px 10px;border:1px solid #33465f;border-radius:8px;background:#101a28;color:var(--muted);font-size:14px;font-weight:600;line-height:1.35;white-space:nowrap}
.say .ico{width:14px;height:14px;stroke-width:2.8}
.say.on{border-color:transparent;background:linear-gradient(150deg,#6aebc9,#3bc8a7);color:var(--ink);font-weight:750}
/* 시작 화면 */
.peek{padding:25px 27px 12px;background:linear-gradient(140deg,#152234,#101a29);border-color:#354b60;box-shadow:0 20px 55px #02081030}
.peek figcaption{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px;font-size:21px;font-weight:750;line-height:1.45;letter-spacing:-.045em}
.peek ul{margin-top:9px}
.peek li{display:grid;grid-template-columns:42px minmax(0,1fr);gap:15px;align-items:center;padding:17px 0}
.peek li + li{border-top:1px solid var(--line)}
.peek-ico{display:grid;place-items:center;width:42px;height:42px;border-radius:12px;background:#193435;color:var(--mint)}
.peek-ico .ico{width:23px;height:23px}
.peek li p{display:flex;flex-wrap:wrap;justify-content:space-between;gap:1px 12px;margin-bottom:9px;line-height:1.5}
.peek li p b{font-size:17px;font-weight:700}
.peek li p span{font-size:15px;color:var(--muted)}
.trio h3 + .mini{margin-top:6px;font-size:15px}
.versus .word{font-size:16px;font-weight:650;color:var(--text)}
.versus td:not(.hot) .word{font-weight:550;color:var(--soft)}
.versus .now{font-size:14px;color:var(--muted)}
.versus thead small{white-space:nowrap}
.faq-answer .text-link{margin-top:13px}
/* 결과 화면 맨 위 */
.res-meta{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 16px;padding:20px 0 4px}
.res-meta .crumbs{font-size:15px;color:var(--muted)}
.res-meta .crumbs a{display:inline-flex;align-items:center;min-height:44px;color:var(--soft);font-weight:600}
.res-meta .crumbs > span{display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px 11px;min-width:0}
.res-meta .crumbs b{color:var(--text);font-size:17px;font-weight:700;overflow-wrap:anywhere}
.res-head{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:22px 40px;align-items:end;padding:20px 0 28px}
.res-head h1{font-size:clamp(33px,3.4vw,44px);line-height:1.34;font-weight:780}
.res-head h1 em{color:var(--mint)}
.res-head h1 em.none{color:var(--amber)}
.res-head .lead{margin-top:12px;max-width:640px;font-size:18px;line-height:1.7;color:var(--soft)}
.res-head .hero-actions{margin:0}
.trio-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.trio-cards.four{grid-template-columns:repeat(2,minmax(0,1fr))}
.trio.four{grid-template-columns:repeat(4,minmax(0,1fr))}
.trio.four > div{padding:25px 22px 23px}
.trio-card{display:flex;flex-direction:column;padding:23px 24px 8px;transition:border-color .15s,background-color .15s}
.trio-card:hover{border-color:#5a7a8f;background:#142031}
.tc-top{display:flex;align-items:center;gap:12px;font-size:16px;font-weight:700;color:var(--soft)}
.trio-card strong{margin-top:15px;font-size:20px;font-weight:750;line-height:1.45;letter-spacing:-.04em}
.tc-big{margin:3px 0 15px;font-size:17px;color:var(--soft)}
.tc-big b{font-size:19px;font-weight:750;color:var(--mint)}
.tc-big b.none{color:var(--amber)}
.tc-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:50px;margin-top:auto;padding-top:2px;border-top:1px solid var(--line);font-size:15px;font-weight:650;color:var(--mint)}
.trio-card .unit-row,.trio-card .who3{margin-bottom:19px}
.tc-foot.warm{color:var(--amber)}
.tc-foot .ico{width:17px;height:17px}
/* 먼저 고칠 것 */
.fix-list{overflow:hidden}
.fix + .fix,.fix-list .more{border-top:1px solid var(--line)}
.fix > summary{min-height:84px;padding:15px 27px;gap:17px}
.fix > summary .mark{align-self:center}
.fix-name{flex:1 1 auto;min-width:0}
.fix-name > span{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px}
.fix-name small{color:var(--muted);font-weight:500}
.fix-name b{display:block;margin-top:5px;font-size:19px;font-weight:700;line-height:1.45;color:var(--text)}
.fix[open] > summary{background:#142031}
.fix-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:26px;padding:7px 27px 27px 78px;background:#142031}
.fix-body > div > p + p{margin-top:13px}
.fix-body > div > p strong{display:block;font-size:15px;color:var(--mint-light)}
.fix-body > div > p{color:var(--soft);overflow-wrap:anywhere}
.prompt-box{min-width:0;border:1px solid #354c61;border-radius:13px;background:#0c1724;padding:18px 20px}
.prompt-header{display:flex;gap:9px;align-items:center;font-size:15px;font-weight:650;color:var(--mint-light)}
.fix-body .prompt-box .prompt-header{color:var(--mint-light)}
.prompt-box blockquote{margin-top:10px;font-size:16px;line-height:1.8;color:#d7e4f5}
.prompt-box .btn{margin-top:15px;background:#142a30;border-color:#34715f;color:var(--mint-light)}
.prompt-box .btn:hover{background:#1a4038;border-color:var(--mint)}
.more > summary{min-height:56px;padding:9px 27px}
.more[open] > summary{border-bottom:1px solid var(--line)}
/* AI에게 묻기 */
.ask-form{display:grid;grid-template-columns:minmax(0,.72fr) minmax(0,1.28fr);overflow:hidden}
.af-side{padding:29px 28px;border-right:1px solid var(--line);background:#0f1826}
.af-main{padding:29px 30px 25px}
.ask-form textarea{width:100%;border:1px solid var(--line-bright);border-radius:12px;background:#0c1623;color:var(--text);font:500 16px/1.6 var(--font);letter-spacing:-.02em;padding:11px 15px;resize:none;field-sizing:content;caret-color:var(--mint)}
.ask-form textarea:focus,.ask-form input:focus{border-color:var(--mint)}
.af-main legend{float:left;width:100%}
.af-main legend + small{display:block;clear:both;padding-top:6px}
.af-main ol{display:grid;gap:9px;margin-top:17px}
.af-main li{display:grid;grid-template-columns:34px minmax(0,1fr);gap:13px;align-items:center}
.af-main .fixed p{padding:11px 15px;border:1px dashed #3a4d66;border-radius:12px;color:var(--soft)}
.af-main .fixed small{display:block;margin-top:1px;font-size:14px}
.af-end{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:13px 28px;padding:22px 28px 23px;border-top:1px solid var(--line);background:#132130}
.af-end > div{grid-column:2;grid-row:1/3;text-align:center}
.af-end .cf-turnstile{min-height:65px;margin-bottom:13px}
.af-end .btn{width:100%;min-width:300px;min-height:54px;font-size:17px;padding-inline:30px}
.af-end > div p{margin-top:9px;font-size:14px;color:var(--muted)}
.human{display:flex;align-items:center;gap:9px;align-self:end;font-size:16px;font-weight:600;color:var(--mint-light)}
.human .ico{stroke-width:2.6}
.af-note{align-self:start;max-width:620px;font-size:14px;line-height:1.65;color:var(--muted)}
.af-note a{text-decoration:underline;text-underline-offset:3px;color:var(--soft)}
.asking{padding:15px 30px 24px}
.asking li{display:grid;grid-template-columns:90px minmax(0,1fr) 100px;gap:18px;align-items:center;min-height:62px}
.asking li + li{border-top:1px solid var(--line)}
.asking b{font-size:17px}
.load{height:12px;border-radius:7px;background:var(--track);overflow:hidden}
.load i{display:block;height:100%;border-radius:7px;background:linear-gradient(90deg,#3bc8a7,#6aebc9);transition:width .6s}
.asking .count{text-align:right;font-size:15px;color:var(--muted)}
.asking .ok .count{color:var(--mint)}
.asking > p{display:flex;gap:9px;align-items:flex-start;margin-top:13px;color:var(--soft)}
.asking > p .ico{margin-top:4px;color:var(--mint)}
/* 질문별 AI 답 */
.qlist{overflow:hidden}
.qhead,.qrow > summary{display:grid;grid-template-columns:34px minmax(0,1fr) 312px 14px;align-items:center;gap:16px}
.qhead{padding:13px 27px 12px;font-size:14px;font-weight:650;color:var(--muted);background:#0f1826}
.qhead > span:first-child{grid-column:1/3}
.qlist .who3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.qhead .who3{text-align:center}
.qrow{border-top:1px solid var(--line);scroll-margin-top:84px}
.qrow > summary{min-height:82px;padding:13px 27px}
.qrow > summary::after{margin:0 0 4px}
.qrow[open] > summary::after{margin:6px 0 0}
.qrow[open] > summary{background:#142031}
.qtext small{display:block;font-size:14px;font-weight:650;color:var(--mint)}
:lang(en) .qtext small::first-letter{text-transform:uppercase}
.qtext b{display:block;margin-top:2px;font-size:18px;font-weight:650;line-height:1.5;color:var(--text)}
.qlist .say{min-height:40px;padding:4px 5px}
.ai-name{display:none}
.replies{padding:3px 27px 27px 77px;background:#142031}
.others{font-size:15px;color:var(--muted)}
.others b{font-weight:650;color:var(--soft);white-space:nowrap}
.reply{margin-top:20px}
.others + .reply{margin-top:16px}
.reply h4{display:flex;flex-wrap:wrap;align-items:center;gap:5px 12px;font-weight:400}
.reply .who{font-size:17px;font-weight:700;color:var(--text)}
.reply .who small{font-size:14px;font-weight:500;color:var(--muted)}
.versus td small{display:block;font-size:13px;color:var(--muted)}
.reply .tag .ico{width:14px;height:14px;stroke-width:2.6}
.reply .way{font-size:14px;color:var(--muted)}
.reply blockquote{margin-top:10px;padding:17px 20px;border:1px solid #33465f;border-radius:12px;background:#0c1623;color:#d7e4f5;font-size:16px;line-height:1.8;white-space:pre-wrap;overflow-wrap:anywhere}
.reply .rest > summary{justify-content:flex-start;gap:12px;margin-top:6px;color:var(--mint)}
.reply .rest[open] > summary:not(:focus-visible){position:absolute;width:1px;height:1px;min-height:0;overflow:hidden;clip-path:inset(50%)}
.from{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:11px;font-size:14px;color:var(--muted)}
.from a{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:6px 13px;border:1px solid var(--line-bright);border-radius:999px;color:var(--soft);font-weight:600;overflow-wrap:anywhere}
.from a:hover{border-color:var(--mint);color:var(--mint-light)}
.from .ico{width:14px;height:14px}
.ask-once{display:flex;gap:9px;margin-top:17px;max-width:900px;font-size:15px;line-height:1.7;color:var(--muted)}
.ask-once .ico{flex:none;margin-top:4px;color:var(--amber)}
.why{margin-top:15px}
.three-answers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.three-answers .panel{padding:21px 22px 22px}
.three-answers .reply{margin:0}
.three-answers .reply blockquote{padding:0;border:0;background:none}
/* Google·Bing 연결 */
.link-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}
.link-card{padding:25px 27px 27px}
.link-card header{display:flex;align-items:center;gap:13px;margin-bottom:15px}
.link-card .dim,.dim{font-size:15px;line-height:1.7;color:var(--muted)}
.link-card .top-gap,.link-foot{margin-top:22px}
.link-card .asking{padding:0;border:0;background:none}
.link-card .asking li{grid-template-columns:auto minmax(0,1fr) auto;gap:15px}
.link-card .asking b{white-space:nowrap}
.link-card .qlist{margin-top:13px}
.link-card .qrow .mark .ico{width:15px;height:15px}
.link-card .qrow > summary{grid-template-columns:auto minmax(0,1fr) auto}
.big-count{margin-bottom:9px;font-size:24px;font-weight:700;line-height:1.4;color:var(--text)}
.big-count b{color:var(--mint-light)}
.plain-urls{margin-top:9px;font-size:15px;line-height:1.7;color:var(--soft);overflow-wrap:anywhere}
.link-facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-bottom:16px}
.link-facts .panel{display:flex;gap:15px;padding:21px 22px}
.link-facts h3{font-size:17px}
.link-facts p{margin-top:3px;font-size:15px;line-height:1.65;color:var(--muted)}
/* 전체 점검 결과 */
.all-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}
.all-list > summary{min-height:68px;padding:11px 25px;font-size:18px;color:var(--text)}
.all-list > summary > span{display:flex;flex-wrap:wrap;align-items:center;gap:4px 11px}
.all-list ul{padding:0 25px 11px}
.all-list li{display:grid;grid-template-columns:30px minmax(0,1fr);gap:13px;align-items:start;padding:13px 0;border-top:1px solid var(--line)}
.all-list .mark{width:28px;height:28px;margin-top:1px;font-size:14px}
.all-list .mark .ico{width:14px;height:14px}
.all-list li b,.refs li b{display:block;font-weight:650}
.all-list li small,.refs li small{display:block;margin-top:2px;font-size:15px;line-height:1.6;color:var(--muted);overflow-wrap:anywhere}
.refs{margin-top:16px;padding:22px 25px 20px;background:#0e1724}
.paid-box{padding:22px 25px 20px;background:#0e1724}.paid-box h3{margin:0 0 4px}.paid-box p{margin:0;color:var(--muted)}.paid-box ul{margin:10px 0 0;padding-left:20px}.paid-box li{margin:4px 0}
.refs ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 41px}
.refs h3{font-size:18px}
.refs li{margin-top:13px}
.diff-note{margin-top:16px}
.keep{margin-top:30px}
.keep form{margin:0}
.fine{margin-top:26px;font-size:14px;line-height:1.7;color:var(--muted)}
/* 공개 중인 무료 점검 결과 화면에서 더 쓰는 모양 */
.unit-row i.info-unit{background:#29273d;border:1px solid #514b70;color:var(--violet)}
.unit-row i.skip-unit{background:#1a2738;border:1px solid var(--line-bright);color:var(--muted)}
.peek-say{padding:9px 13px;border:1px solid #354c61;border-radius:10px;background:#0c1724;color:#d7e4f5;font-size:15px;line-height:1.6}
.refs .text-link{margin-top:5px;min-height:40px}
.refs .ref-links{display:flex;flex-wrap:wrap;gap:0 20px}
.engines{margin-top:16px}
@media (max-width:1080px){
.trio.four{grid-template-columns:1fr}
.trio.four > div + div{border-left:0;border-top:1px solid var(--line)}
.trio.four > div + div::before{content:"↓";top:-17px;left:auto;right:24px}
.res-head{grid-template-columns:1fr;align-items:start}
.qhead,.qrow > summary{grid-template-columns:34px minmax(0,1fr) 270px 14px}
.three-answers{grid-template-columns:1fr}
}
@media (max-width:860px){
.trio-cards,.trio-cards.four{grid-template-columns:1fr;gap:12px}
.trio-card{display:grid;grid-template-columns:42px minmax(0,1fr);gap:0 15px;padding:19px 20px 3px}
.trio-card > *{grid-column:2}
.trio-card .tc-top{display:contents}
.trio-card .sym{grid-column:1;grid-row:1/5}
.tc-top > span:last-child{grid-column:2;font-size:15px;line-height:1.4}
.trio-card strong{margin-top:1px}
.trio-card .tc-big{margin-bottom:10px}
.trio-card .unit-row,.trio-card .who3{margin-bottom:14px}
.trio-card .tc-foot{grid-column:1/-1;min-height:48px}
.ask-form,.fix-body,.all-grid,.refs ul,.link-grid,.link-facts{grid-template-columns:minmax(0,1fr)}
.af-side{border-right:0;border-bottom:1px solid var(--line)}
.af-end{grid-template-columns:1fr}
.af-end > div{grid-column:1;grid-row:auto}
.af-note{order:3}
.fix-body{gap:20px;padding-left:27px}
.qhead{display:none}
.qrow:first-of-type{border-top:0}
.qrow > summary{grid-template-columns:34px minmax(0,1fr) 14px;gap:11px 13px;padding-block:17px}
.qrow > summary .who3{grid-column:1/-1;grid-row:2}
.ai-name{display:inline;font-weight:600}
.replies{padding-left:27px}
}
@media (max-width:560px){
.res-meta{padding-top:13px}
.res-head{padding:14px 0 22px}
.res-head h1{font-size:clamp(27px,7.4vw,34px)}
.res-head .lead{font-size:16px}
.res-head .hero-actions,.acts.top-gap .btn{width:100%}
.res-head .hero-actions{display:grid;grid-template-columns:1fr}
.peek{padding:20px 18px 6px}
.peek figcaption{font-size:19px}
.peek li{gap:13px}
.trio-card strong{font-size:19px}
.fix > summary{padding:15px 17px;gap:13px}
.fix-name b{font-size:18px}
.fix-body{padding:5px 17px 20px}
.prompt-box{padding:16px 15px}
.prompt-box .btn,.keep .btn{width:100%}
.more > summary{padding-inline:17px}
.af-side,.af-main{padding:22px 17px}
.af-main li{grid-template-columns:30px minmax(0,1fr);gap:10px}
.af-main .mark{width:30px;height:30px}
.ask-form textarea{padding:10px 13px}
.af-end{padding:19px 17px 21px}
.asking{padding:9px 17px 20px}
.asking li{grid-template-columns:72px minmax(0,1fr) auto;gap:12px}
.asking b{font-size:16px}
.qrow > summary{padding-inline:17px}
.qtext b{font-size:17px}
.qlist .who3{gap:6px}
.qlist .say{font-size:13px;gap:3px;letter-spacing:-.04em}
.qlist .say .ico{width:13px;height:13px}
.replies{padding:3px 13px 18px}
.replies .others,.replies h4{padding-inline:4px}
.reply blockquote{padding:15px}
.three-answers .panel{padding:19px 17px}
.all-list > summary{padding-inline:17px}
.all-list ul{padding-inline:17px}
.refs{padding:19px 17px}
.versus th,.versus td{padding:12px 7px}
.versus td,.versus thead th + th{width:26%}
.versus .hot,.versus thead th.hot{width:32%}
.versus thead small{font-size:13px;letter-spacing:-.04em}
.versus .word{font-size:15px}
.versus .btn{padding-inline:10px;white-space:nowrap}
}
@media (max-width:375px){
.qlist .say{font-size:12.5px;gap:2px;padding-inline:2px;letter-spacing:-.05em}
}
@media (max-width:340px){
.versus th,.versus td{padding-inline:5px}
.versus tbody th,.versus .word,.versus .no{font-size:14px}
.qlist .say{flex-wrap:wrap;min-height:50px}
}
`;
