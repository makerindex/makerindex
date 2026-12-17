// 새 디자인(12/15 확정) 모양: 글과 기능은 그대로 두고 겉모양만 새 디자인으로 바꾼 페이지들(../layout.ts의 page()가 만드는 것).
// 대상: 모음 하나, 대신 쓸 도구, 도구 관리, 효과, 소유자 확인, 신고, 올리기 초안, 운영자 화면, 표 한 줄, 없는 주소.
// 이름(class)은 예전 모양(../../css.ts)과 같고 값만 다르다. 예전 모양을 완전히 걷어 낼 때까지 둘을 함께 둔다.
export const CSS_SITE = String.raw`
:root{color-scheme:dark;--bg:#0b111c;--panel:#111b29;--panel-deep:#0e1724;--raised:#182537;--line:#2b3a50;--line-bright:#40536d;--text:#f1f5fc;--soft:#c5d1e1;--muted:#a5b6cd;--mint:#56e6c0;--mint-light:#9bf4d9;--mint-bg:#12332f;--mint-line:#286858;--amber:#ffca82;--amber-bg:#35291f;--coral:#ff9ba5;--coral-bg:#3a1f28;--track:#233248;--ink:#06251e;--radius:20px;--box:#111b29;--thead:#16243a;--font:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif;--numbers:Inter,"Segoe UI",Arial,var(--font);--mono:Consolas,"SF Mono",Menlo,monospace}
*{box-sizing:border-box}
html{scroll-padding-top:88px;-webkit-text-size-adjust:100%}
body{margin:0;font-family:var(--font);font-size:16px;line-height:1.65;letter-spacing:-.025em;word-break:keep-all;overflow-wrap:anywhere;background:var(--bg);color:var(--text);font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased}
:lang(en) body,body:lang(en){letter-spacing:-.011em;word-break:normal;overflow-wrap:break-word}
[lang=en]{letter-spacing:-.011em;word-break:normal}
a{color:var(--mint-light);text-underline-offset:3px}a:hover{color:var(--mint)}
button,input,select,textarea,summary{font:inherit;letter-spacing:inherit}
button,summary,label,input[type=checkbox],input[type=radio]{cursor:pointer}
a:focus-visible,button:focus-visible,summary:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:3px solid var(--mint-light);outline-offset:3px;border-radius:8px}
h1,h2,h3{line-height:1.4;font-weight:750;letter-spacing:-.045em;text-wrap:balance}
:lang(en) h1,:lang(en) h2,:lang(en) h3{letter-spacing:-.025em}
p{text-wrap:pretty}
svg{flex-shrink:0}
main summary{list-style:none}main summary::-webkit-details-marker{display:none}main summary:not(.btn)::after{content:"";width:9px;height:9px;margin-left:auto;margin-right:5px;flex:none;border-right:2px solid var(--mint);border-bottom:2px solid var(--mint);transform:rotate(45deg) translate(-2px,-2px)}main details[open]>summary:not(.btn)::after{transform:rotate(225deg) translate(-2px,-2px)}
[hidden]{display:none!important}
code{font-family:var(--mono);font-size:.92em;letter-spacing:0;padding:2px 6px;border-radius:6px;background:#1a2839;border:1px solid #2c3d54;color:#cfe3ff;overflow-wrap:anywhere}
.wrap{width:min(1160px,calc(100% - 96px));margin-inline:auto}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.skip{position:fixed;z-index:100;left:16px;top:-100px;padding:12px 20px;border-radius:8px;color:var(--ink);background:var(--mint)}.skip:focus{top:12px}

/* 머리: 제목과 짧은 소개가 들어가는 넓은 띠 */
.site-head{position:relative;background:radial-gradient(ellipse 420px 350px at calc(50% + 320px) 42%,#16473e45,transparent 96%),radial-gradient(ellipse 400px 300px at 7% 25%,#14332f35,transparent),linear-gradient(180deg,#0d1522,var(--bg) 100%)}
.crumb,.crumb-dash{display:flex;flex-wrap:wrap;align-items:center;gap:0 9px;margin:0 0 8px;font-size:15px;color:var(--muted)}
.crumb a,.crumb-dash a{display:inline-flex;align-items:center;min-height:44px;color:var(--soft);font-weight:600;text-decoration:none}.crumb a:hover,.crumb-dash a:hover{color:var(--mint)}
.coll-head{display:flex;flex-direction:column;gap:12px;padding-block:28px 34px}.coll-head .crumb{margin:0}
.coll-head h1{margin:0;font-size:clamp(29px,2.9vw,38px);font-weight:780}
.coll-head .lead{margin:0;max-width:820px;font-size:18px;line-height:1.75;color:var(--soft)}.coll-head .asof{margin:0;font-size:15px;color:var(--muted)}

/* 주인 화면의 둘째 줄 메뉴: 이름과 로그아웃은 오른쪽 */
.owner-bar .who{margin-left:auto;padding-left:14px;font-size:14px;color:var(--muted);white-space:nowrap}.owner-bar form{display:flex;margin:0;flex:none}.owner-bar .logout{min-height:44px;padding:7px 14px;border:1px solid var(--line-bright);border-radius:10px;background:transparent;color:var(--soft);font-size:14px;font-weight:600;white-space:nowrap}.owner-bar .logout:hover{border-color:#7a96b6;color:var(--text)}.owner-bar .admin-badge{margin-right:6px}

/* 버튼 */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:46px;padding:10px 19px;font-size:15px;font-weight:650;line-height:1.45;border-radius:11px;border:1px solid var(--line-bright);background:var(--raised);color:var(--text);text-decoration:none;transition:background-color .15s,border-color .15s,color .15s}
.btn:hover{background:#23354b;border-color:#63809e;color:var(--text)}
.btn-pink,.btn-navy{background:var(--mint);border-color:var(--mint);color:var(--ink);font-weight:750}.btn-pink:hover,.btn-navy:hover{background:var(--mint-light);border-color:var(--mint-light);color:var(--ink)}
.btn-ghost{background:transparent}
.btn-white{background:#fff;border-color:#fff;color:#142031}.btn-white:hover{background:#dfe7f3;color:#142031}
.btn-warn{background:var(--amber-bg);border-color:#7b6242;color:var(--amber)}.btn-warn:hover{background:#483828;border-color:var(--amber);color:var(--amber)}
.btn-danger{background:var(--coral-bg);border-color:#7d4350;color:var(--coral)}.btn-danger:hover{background:#4d2833;border-color:var(--coral);color:var(--coral)}
.btn.btn-sm{min-height:44px;padding:8px 14px;font-size:14px}
.way+.way .btn-navy,details.way .btn-navy,.pitem .btn-navy,.num-card .btn-navy{background:var(--mint-bg);border-color:#3b8876;color:var(--mint-light)}.way+.way .btn-navy:hover,details.way .btn-navy:hover,.pitem .btn-navy:hover{background:#19453e;border-color:var(--mint)}
button[disabled]{opacity:.55;cursor:not-allowed}
.inline{display:inline;margin:0}

/* 바탕과 카드 */
main{padding-block:34px 78px}
.site-head:has(.coll-head)~main{padding-top:20px}
.stack{display:flex;flex-direction:column;gap:22px}.stack-s{display:flex;flex-direction:column;gap:16px}.stack>.stack-s{padding-top:26px}
.row{display:flex;flex-wrap:wrap;gap:20px;align-items:stretch}
.card,.ans{background:linear-gradient(150deg,#142031,#101a28);border:1px solid var(--line);border-radius:var(--radius);padding:27px 30px;min-width:0}
.card h2,.ans h2{margin:0 0 12px;font-size:22px}.card p{color:var(--soft)}.card>:last-child,.ans>:last-child{margin-bottom:0}
.card-dark,.maker-card{background:linear-gradient(150deg,#132e30,#11232b 72%);border:1px solid #34715f;border-radius:var(--radius);padding:27px 30px;min-width:0}
.card-dark h2,.maker-card h2{margin:0 0 10px;font-size:22px}.card-dark p,.maker-card p{margin:0 0 14px;color:var(--soft)}
.ans{display:flex;flex-direction:column;gap:14px;border-color:#34715f}.ans h2{margin:0}.ans-p{margin:0;font-size:18px;line-height:1.75}
.mut{color:var(--muted)}.card .mut,.ans .mut,.ink2{color:var(--muted)}.small{font-size:15px}.tiny{font-size:14px;line-height:1.6}
.line{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.sec-row{display:flex;flex-wrap:wrap;gap:4px 16px;align-items:baseline;justify-content:space-between;margin-bottom:14px}.sec-row h2{margin:0}
.acts-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.nowrap{white-space:nowrap}
.addr{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.addr code{font-size:15px;padding:10px 14px;border-radius:10px;background:#0a121d;border-color:#32455e}
.codeblock,.codebox,.term{background:#0a121d;border:1px solid #32455e;border-radius:14px;padding:16px 18px;font:14px/1.75 var(--mono);letter-spacing:0;color:#cfe0f5;overflow-x:auto}.codeblock code{all:unset;white-space:pre}.codebox,.term{overflow-wrap:anywhere;word-break:normal}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{display:inline-flex;align-items:center;min-height:44px;padding:8px 17px;border:1px solid var(--line-bright);border-radius:999px;background:#111d2d;color:var(--soft);font-size:15px;font-weight:600;text-decoration:none}.chip:hover{border-color:var(--mint);color:var(--mint-light)}.chip-strong{background:var(--mint-bg);border-color:#3b8876;color:var(--mint-light)}.chip-dashed{border-style:dashed;color:var(--muted)}.chip-dashed:hover{border-color:var(--line-bright);color:var(--muted)}

/* 작은 표시 */
.badge,.tag,.admin-badge{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:7px;border:1px solid var(--line);background:var(--raised);color:var(--soft);font-size:13px;line-height:1.5;font-weight:650}
.badge-ok,.badge-new,.tag-ok,.tag-new{background:var(--mint-bg);border-color:var(--mint-line);color:var(--mint-light)}.badge-ok svg circle{fill:var(--mint)}.badge-ok svg path{stroke:var(--ink)}
.badge-warn,.badge-caution,.tag-edit,.tag.soon{background:var(--amber-bg);border-color:#645038;color:var(--amber)}
.badge-danger,.tag.late{background:var(--coral-bg);border-color:#7d4350;color:var(--coral)}
.admin-badge{background:#2c263a;border-color:#4b4064;color:#d8c7ff}
.st-ok,.okc{color:var(--mint-light);font-weight:650}.st-warn,.st-soon{color:var(--amber);font-weight:650}.st-gray{color:var(--muted);font-weight:650}.bad,.late-t,.card .late-t{color:var(--coral)}
.meta{font-size:14px;color:var(--muted)}.card .meta,.ritem .meta{color:var(--muted)}

/* 도구 줄 */
.rlist{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:14px}
.ritem{display:flex;flex-wrap:wrap;gap:14px 22px;align-items:center;padding:22px 26px;border:1px solid var(--line);border-radius:var(--radius);background:linear-gradient(150deg,#142031,#101a28)}
.ritem .body{flex:999 1 420px;min-width:0;display:flex;flex-direction:column;gap:7px}.ritem p{margin:0;color:var(--soft)}.ritem .name{font-size:20px;font-weight:750;color:var(--text);text-decoration:none}.ritem .name:hover{color:var(--mint)}.ritem .btn{flex:1 1 auto}.ritem-archived{border-style:dashed;background:#0f1825}
.ev{display:flex;flex-wrap:wrap;gap:3px 16px;padding:10px 14px;border:1px solid var(--line);border-radius:11px;background:#0e1927;font-size:14px;color:var(--muted)}.ev b{color:var(--mint)}
.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:12px}.fact{display:flex;flex-direction:column;gap:2px;padding:14px 17px;border:1px solid var(--line);border-radius:14px;background:#0e1927}.fact .n{font:750 28px/1.25 var(--numbers);letter-spacing:-.045em;color:var(--mint)}.fact .l{font-size:14px;line-height:1.5;color:var(--muted)}
.picks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:14px}.pick{display:flex;flex-direction:column;gap:5px;padding:18px 20px;border:1px solid var(--line);border-radius:15px;background:#0f1a28}.pick .lab{color:var(--mint);font-size:14px;font-weight:650}.pick a{font-size:18px;color:var(--text);text-decoration:none}.pick a:hover{color:var(--mint)}
.how-list{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:9px;color:var(--soft)}.how-list strong{color:var(--text)}.how-list li::marker{color:var(--mint)}
.qa{display:flex;flex-direction:column;gap:5px;padding:16px 0;border-top:1px solid var(--line)}.qa:first-of-type{border-top:0;padding-top:0}.qa h3{margin:0;font-size:18px}.qa p{margin:0}
.log{margin:0 0 12px;padding:0;list-style:none;display:grid}.log li{padding:11px 0;border-top:1px solid var(--line)}.log li:first-child{border-top:0;padding-top:0}.log a{text-decoration:none}.log time{display:inline-block;min-width:104px;font-size:14px;color:var(--muted)}
.alt-note,.note,.warn-box,.err,.draft,.infobar{margin:0;padding:15px 18px;border:1px solid var(--line);border-radius:13px;background:#0e1927;color:var(--soft);font-size:15px;line-height:1.65}
.alt-note,.warn-box,.err,.draft{background:var(--amber-bg);border-color:#604a34;color:#f0ddc6}.warn-box strong,.err strong{color:var(--amber)}.err ul{margin:7px 0 0;padding-left:20px}
.note.info{display:flex;gap:12px;align-items:flex-start}.note.info p{margin:0}.note.info svg{margin-top:2px}.note.info svg *{stroke:var(--mint)}

/* 표 */
.tbl-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:14px;background:#0f1a28}
.tbl{width:100%;min-width:560px;border-collapse:collapse;text-align:left;font-size:15px}.tbl,.tbl *{overflow-wrap:normal}
.tbl th,.tbl td{padding:14px 17px;border-top:1px solid var(--line);vertical-align:top;text-align:left}.tbl thead th{border-top:0;padding-block:14px 11px;background:#142133;color:var(--muted);font-size:14px;font-weight:650;white-space:nowrap}
.tbl tbody th{font-weight:650;color:var(--text)}.tbl td{color:var(--soft)}.tbl .eff{min-width:12em}.qtbl th[scope=row]{font-weight:500;overflow-wrap:anywhere}.qtbl .qn{text-align:right;width:20%}
.tbl .inline+.inline{margin-left:4px}

/* 내 도구·효과·소유자 확인 */
.dash h1,.page-h1{margin:0 0 8px;font-size:clamp(27px,2.8vw,36px);font-weight:780}.dash .card h2,.key-box h2{margin:0 0 12px;font-size:22px}
.lead-p{margin:6px 0 0;max-width:760px;font-size:17px;line-height:1.75;color:var(--soft)}.narrow{max-width:900px;margin-inline:auto}
.dash-top,.stats-head{display:flex;flex-wrap:wrap;gap:16px 24px;align-items:flex-end;justify-content:space-between}.dash-top>div{flex:1 1 420px}.dash-top p{margin:0}.stats-head h1{margin:0}
.add-agent{flex:0 1 380px}.add-agent summary{list-style:none;width:100%}.add-agent summary::-webkit-details-marker{display:none}.add-form{display:flex;flex-direction:column;gap:14px;margin-top:12px}.add-form label{display:flex;flex-direction:column;gap:6px;font-size:15px;font-weight:650}
.key-box{display:flex;flex-direction:column;gap:13px}.key-box p{margin:0}
.plist{display:flex;flex-direction:column;gap:13px}.pitem{display:flex;flex-wrap:wrap;gap:14px 20px;align-items:center;padding:19px 21px;border:1px solid var(--line);border-radius:15px;background:#0f1a28}.pitem .body{flex:999 1 420px;min-width:0;display:flex;flex-direction:column;gap:6px}.pitem p{margin:0}.pitem .acts{display:flex;flex-wrap:wrap;gap:8px;flex:1 1 auto;justify-content:flex-end}.pitem .was{color:var(--muted);text-decoration:line-through}.quote{font-size:16px}
.alist{margin:0;padding:0;list-style:none;display:grid}.alist li{display:grid;grid-template-columns:118px minmax(0,1fr);gap:12px;padding:11px 0;border-top:1px solid var(--line)}.alist li:first-child{border-top:0;padding-top:0}
.periods{display:flex;gap:7px;flex-wrap:wrap}.periods a{display:inline-flex;align-items:center;min-height:44px;padding:8px 17px;border:1px solid var(--line-bright);border-radius:999px;background:#111d2d;color:var(--soft);font-size:15px;font-weight:600;text-decoration:none}.periods a:hover{border-color:#7a96b6}.periods a[aria-current]{background:var(--mint-bg);border-color:var(--mint);color:var(--mint-light)}
.nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:14px}.num-card{display:flex;flex-direction:column;gap:5px;padding:21px 23px;border:1px solid var(--line);border-radius:17px;background:linear-gradient(150deg,#142031,#101a28)}.num-card p{margin:0}.num-card h2{margin:0;font-size:16px;font-weight:650;letter-spacing:-.03em;color:var(--soft)}.num-card .big{font:750 38px/1.2 var(--numbers);letter-spacing:-.05em}.num-card .big span{font-size:18px}.num-card.key{background:linear-gradient(150deg,#132e30,#11232b 72%);border-color:#34715f}.num-card.key .big{color:var(--mint)}.num-card .desc{margin-top:6px}.admin-nums .big{font-size:32px}
.chart-head{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:baseline;justify-content:space-between;margin-bottom:16px}.chart-head h2{margin:0!important}.chart-head p{margin:0;font-size:15px;min-height:24px}
.chart{display:grid;grid-template-columns:30px minmax(0,1fr);gap:8px}.chart .y{height:180px;display:flex;flex-direction:column;justify-content:space-between;font-size:13px;color:var(--muted);text-align:right}.chart .bars{height:180px;display:flex;align-items:stretch;gap:2px;border-bottom:1px solid var(--line-bright);background-image:linear-gradient(#22304340 1px,transparent 1px);background-size:100% 45px}.chart .bars>div{flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:flex-end}.chart .bars i{display:block;border-radius:4px 4px 0 0;background:linear-gradient(180deg,#67ebc8,#2fa890)}.chart .bars>div:hover i{background:var(--mint-light)}.chart .x{display:flex;justify-content:space-between;font-size:13px;color:var(--muted)}
.zero-box ul,.cant{margin:0 0 12px;padding-left:20px;display:flex;flex-direction:column;gap:8px;color:var(--soft)}.line .inline-h{margin:0}
.soon-card,.warn-card{border-color:#645038;background:linear-gradient(150deg,#2a231d,#151d29 76%)}.gray-card{border-style:dashed}.ok-card{background:linear-gradient(150deg,#132e30,#11232b 72%);border-color:#34715f}.ok-card h2{color:var(--mint-light)}.ok-card p,.note-card p{margin:0 0 16px}.note-card{background:#0e1927}
.ok-line{margin:0 0 12px;padding:12px 16px;border:1px solid var(--mint-line);border-radius:12px;background:var(--mint-bg);color:var(--mint-light);font-weight:650}
.way{display:flex;flex-direction:column;gap:14px}.way p{margin:0}.way-head{display:flex;gap:13px;align-items:center;flex-wrap:wrap}.way-head h2{margin:0!important}.num{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;border:1px solid var(--mint-line);background:#12302e;color:var(--mint-light);font:700 15px/1 var(--numbers);flex:none}
details.way summary{display:flex;align-items:center;min-height:44px}details.way h3{margin:10px 0 0;font-size:18px}
.claim-intro{display:flex;flex-direction:column;gap:20px}.claim-intro p{margin:0}.claim-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:14px}.claim-cols>div{padding:18px 20px;border:1px solid var(--line);border-radius:15px;background:#0e1927}.claim-cols h2{margin:0 0 6px!important;font-size:18px!important}.claim-cols p{font-size:15px}
.badge-prev{display:flex;flex-wrap:wrap;gap:16px;align-items:center;margin-bottom:16px}.badge-prev .dark{padding:10px;border-radius:11px;background:#060b13;border:1px solid var(--line)}.badge-codes{display:flex;flex-wrap:wrap;gap:16px;margin-bottom:16px}.badge-codes>div{flex:1 1 380px;min-width:0;display:flex;flex-direction:column;gap:10px}

/* 하면 좋은 점 안내(views/guide.ts) */
.card.guide{background:linear-gradient(150deg,#112a2c,#101c29 70%);border-color:var(--mint-line)}div.guide{margin:0 0 20px;padding:18px 20px;border:1px solid var(--mint-line);border-radius:15px;background:#102326}.guide-h{margin:0 0 12px;font-size:18px;color:var(--mint-light)}
.guide-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:16px 26px;margin:0;padding:0;list-style:none}.guide-cols li{position:relative;padding-left:27px}.guide-cols li::before{content:"";position:absolute;left:3px;top:7px;width:7px;height:12px;border:solid var(--mint);border-width:0 2.5px 2.5px 0;transform:rotate(42deg)}.guide-cols.empty li::before{left:1px;top:6px;width:14px;height:14px;border:0;transform:none;background:linear-gradient(var(--amber),var(--amber)) 50%/2.5px 100% no-repeat,linear-gradient(var(--amber),var(--amber)) 50%/100% 2.5px no-repeat}.guide-cols h3{margin:0;font-size:16px}.guide-cols p,.guide .pitem p{margin:3px 0 0;font-size:15px;line-height:1.6;color:var(--soft)}.guide .pitem h3{margin:0;font-size:17px}.guide .acts-row{margin-top:18px}.guide .pitem .btn-navy{background:var(--mint);border-color:var(--mint);color:var(--ink)}

/* 입력 칸 */
.form{display:flex;flex-direction:column;gap:18px}.form .f{display:flex;flex-direction:column;gap:7px;min-width:0}.form .f>label,.report-form legend{font-size:16px;font-weight:700}.hint{font-size:14px;font-weight:450;color:var(--muted);line-height:1.6}
.form input[type=text],.form input[type=url],.form input[type=email],.form textarea,.form select,.add-form input,.badge-codes textarea{width:100%;min-height:50px;padding:11px 15px;border:1px solid var(--line-bright);border-radius:12px;background:#0c1623;color:var(--text);font-size:16px;font-weight:400;letter-spacing:-.02em;caret-color:var(--mint)}
.form textarea,.badge-codes textarea{resize:vertical;line-height:1.6}.badge-codes textarea{font:13px/1.65 var(--mono);letter-spacing:0;color:#cfe0f5}
.form input:focus,.form textarea:focus,.form select:focus{border-color:var(--mint)}.form [aria-invalid=true]{border-color:var(--amber);box-shadow:0 0 0 1px var(--amber)}::placeholder{color:var(--muted);opacity:1}
.form details summary{display:flex;align-items:center;min-height:46px;color:var(--soft);font-weight:650}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:18px 16px}
.check{display:flex;align-items:center;gap:10px;min-height:44px;font-size:15px}.check input,.opt input{width:20px;height:20px;margin:0;accent-color:var(--mint);flex:none}
.report-form fieldset{border:0;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}.report-form legend{margin-bottom:10px;padding:0}
.opt{display:flex;gap:13px;align-items:flex-start;padding:15px 17px;border:1px solid #33455d;border-radius:13px;background:#0d1826}.opt input{margin-top:3px}.opt span{display:flex;flex-direction:column;font-weight:600}.opt small{font-size:14px;font-weight:450;color:var(--muted)}.opt:hover{border-color:#668ca1}.opt:has(input:checked){border-color:#3b8876;background:var(--mint-bg)}
.target{display:flex;gap:4px 10px;align-items:center;flex-wrap:wrap;padding:14px 17px;border:1px solid var(--line);border-radius:13px;background:#0e1927}
.submit-row input{flex:1 1 260px}
.form.search-make{display:flex;flex-flow:row wrap;align-items:center;gap:10px;margin:18px 0}.form.search-make input,.form.search-make select{flex:1 1 200px;width:auto;min-width:0}.form.search-make select{flex:0 1 130px}
.checks{list-style:none;margin:0;padding:0;display:grid}.checks li{display:grid;grid-template-columns:34px minmax(0,1fr);gap:14px;padding:15px 0;border-top:1px solid var(--line)}.checks li:first-child{border-top:0;padding-top:0}.checks li:last-child{padding-bottom:0}.checks b{display:block;font-size:17px}.checks span{font-size:15px;color:var(--muted)}
.ic{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;border:1px solid var(--mint-line);background:var(--mint-bg);color:var(--mint-light);font:700 15px/1 var(--numbers)}.ic.w{background:var(--amber-bg);border-color:#7b6242;color:var(--amber)}.ic.n{background:#1a2738;border-color:var(--line-bright);color:var(--muted)}
.case{padding:17px 20px;border:1px solid #645038;border-radius:14px;background:var(--amber-bg)}.case h3{margin:0 0 5px;font-size:18px;color:var(--amber)}.case p{margin:0 0 14px;color:#f0ddc6}.case>:last-child{margin-bottom:0}

/* 없는 주소 */
.doc{max-width:760px}.doc h1{margin:0 0 10px;font-size:clamp(29px,2.9vw,38px)}.doc p{font-size:17px;color:var(--soft)}

@media(max-width:1120px){.wrap{width:calc(100% - 64px)}}
@media(max-width:820px){.wrap{width:calc(100% - 48px)}}
@media(max-width:720px){.tbl-wrap .tbl{min-width:720px}.tbl-wrap .tbl.rfit{min-width:0}.wrap{width:calc(100% - 40px)}main{padding-block:26px 56px}.coll-head{padding-block:16px 24px}.coll-head .lead,.ans-p,.lead-p,.doc p{font-size:16px}.card,.ans,.card-dark,.maker-card{padding:21px 20px}.card h2,.ans h2,.card-dark h2,.maker-card h2,.dash .card h2{font-size:20px}.ritem{padding:20px}.pitem{padding:17px}.pitem .acts,.pitem .acts .btn{flex:1 1 auto}.num-card .big{font-size:32px}.facts{grid-template-columns:1fr 1fr}.alist li{grid-template-columns:1fr;gap:2px}}
@media(max-width:360px){.wrap{width:calc(100% - 32px)}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
`;
