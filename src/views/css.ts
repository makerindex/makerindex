// 화면 모양 하나(확정 시안 design/mockup-v1의 색·간격을 옮김). /static/site.css로 내보낸다.
// 글꼴: Red Hat Display·Text(OFL, 영문 글자만)는 public/fonts에 직접 둔다(남의 글꼴 서버로 방문자 정보를 보내지 않음). 한글은 시스템 글꼴.
export const SITE_CSS = `
@font-face{font-family:"Red Hat Display";font-style:normal;font-weight:400 800;font-display:swap;src:url(/fonts/red-hat-display-latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:"Red Hat Text";font-style:normal;font-weight:400 700;font-display:swap;src:url(/fonts/red-hat-text-latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
:root{--navy:#0b1f4b;--navy2:#1c3266;--navy3:#13285a;--pink:#e0115f;--ink:#0f172a;--ink2:#334155;--mut:#475569;--line:#dbe1ee;--line2:#eef1f7;--line3:#c3ccdf;--bg:#f4f6fb;--soft:#dbe3f5;--soft2:#b9c4e0;
--head:'Red Hat Display','Noto Sans KR',system-ui,-apple-system,'Segoe UI',sans-serif;--body:'Red Hat Text','Noto Sans KR',system-ui,-apple-system,'Segoe UI',sans-serif;--mono:'JetBrains Mono',ui-monospace,Consolas,monospace}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--body);font-size:16px;line-height:1.55}
a{color:var(--navy)}a:hover{color:var(--pink)}
h1,h2,h3{font-family:var(--head)}
code{font-family:var(--mono);font-size:.875em}
.wrap{max-width:1180px;margin:0 auto}
.pad{padding-left:max(5vw,16px);padding-right:max(5vw,16px)}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.skip{position:absolute;left:-999px;top:8px;background:#fff;color:var(--navy);padding:8px 12px;border-radius:6px;z-index:9}.skip:focus{left:8px}

.site-head{background:var(--navy);color:#fff}
.bar{display:flex;flex-wrap:wrap;align-items:center;gap:16px 28px;padding:18px 0}
.logo{display:flex;align-items:center;gap:10px;color:#fff;text-decoration:none;font-family:var(--head);font-weight:800;font-size:20px}.logo:hover{color:#fff}
.nav{display:flex;flex-wrap:wrap;gap:6px 22px;flex:1 1 auto;font-size:15px}
.nav a{color:#fff;text-decoration:none;padding-bottom:2px;border-bottom:2px solid transparent}.nav a:hover{color:#fff;border-bottom-color:var(--soft2)}
.nav a[aria-current=page]{border-bottom-color:var(--pink)}
.btn-login{color:var(--navy);background:#fff;text-decoration:none;border-radius:8px;padding:10px 16px;font-weight:600;font-size:15px}
.btn.btn-sm{min-height:38px;font-size:14px;padding:6px 14px}
.door-form{display:flex;flex-wrap:wrap;gap:8px}.door-form input{flex:1 1 220px;min-width:0;min-height:48px;padding:0 14px;border:1px solid var(--line);border-radius:10px;font:15px var(--mono);background:#f4f6fb;color:var(--ink)}.door-form .btn{min-height:48px}
.head-acts{display:flex;align-items:center;gap:10px;margin-left:auto}
.btn-publish{color:#fff;background:var(--pink);text-decoration:none;border-radius:8px;padding:10px 16px;font-weight:700;font-size:15px;min-height:44px;display:inline-flex;align-items:center}.btn-publish:hover{color:#fff;filter:brightness(1.08)}

.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;font:inherit;font-size:15px;border-radius:8px;padding:10px 16px;cursor:pointer;text-decoration:none;border:1px solid var(--line3);background:#fff;color:var(--ink)}
.btn-pink{background:var(--pink);border-color:var(--pink);color:#fff;font-weight:600}.btn-pink:hover{color:#fff;background:#c40f53}
.btn-navy{background:var(--navy);border-color:var(--navy);color:#fff;font-weight:600}.btn-navy:hover{color:#fff;background:var(--navy2)}
.btn-ghost{background:transparent;border-color:#6b7fb0;color:#fff}.btn-ghost:hover{color:#fff;border-color:#fff}

.hero{padding:44px 0 52px;display:flex;flex-direction:column;gap:22px}
.hero h1{margin:0;font-weight:800;font-size:clamp(34px,5vw,50px);line-height:1.1;letter-spacing:-.5px}
.hero .lead{margin:14px 0 0;font-size:19px;line-height:1.5;color:#e6ebf7}
.search{display:flex;flex-wrap:wrap;gap:10px;max-width:820px}
.search input{flex:999 1 320px;min-width:0;font:inherit;font-size:18px;padding:12px 18px;border-radius:10px;border:0;color:var(--ink);min-height:52px}
.search button{flex:1 1 auto;min-height:52px;border-radius:10px;font-size:17px;padding:0 24px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip-dark{display:inline-flex;align-items:center;min-height:40px;background:var(--navy2);color:#fff;text-decoration:none;border-radius:999px;padding:8px 16px;font-size:15px}.chip-dark:hover{color:#fff;background:#283f7a}
.counts{margin:0;font-size:15px;color:var(--soft2)}
.hero .eyebrow{margin:0;font-size:15px;font-weight:600;color:var(--soft2)}
.check-form{max-width:900px}.check-form input{font:18px var(--mono);min-height:60px}.check-form>.btn{min-height:60px;font-size:18px;padding:0 30px}
.check-steps{flex:1 1 100%;display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 0;padding:0;list-style:none}.check-steps li{display:inline-flex;align-items:center;gap:6px;background:var(--navy3);color:var(--soft);border-radius:999px;padding:5px 12px;font-size:14px}.check-steps b{display:inline-flex;width:18px;height:18px;border-radius:999px;background:var(--navy2);color:#fff;font-size:11px;align-items:center;justify-content:center}
.hero .after{flex:1 1 100%;margin:0;font-size:15px;color:var(--soft2)}.linkbtn{background:none;border:0;padding:0;font:inherit;color:#fff;text-decoration:underline;cursor:pointer}.linkbtn:hover{color:#fff;text-decoration-thickness:2px}.check-form .linkbtn{flex:none;min-height:0;padding:0;border-radius:0;font-size:15px}
.sec-h2{margin:0;font-size:28px}
.steps{display:flex;flex-wrap:wrap;gap:16px;margin:0;padding:0;list-style:none}.step{flex:1 1 280px;min-width:0;background:#fff;border:1px solid var(--line);border-radius:14px;padding:22px 24px;display:flex;flex-direction:column;gap:8px}.step .n{display:inline-flex;width:32px;height:32px;border-radius:999px;background:var(--navy);color:#fff;align-items:center;justify-content:center;font-weight:800}.step.hot{border:2px solid var(--pink)}.step.hot .n{background:var(--pink)}.step h3{margin:0;font-size:20px}.step p{margin:0;color:var(--ink2);font-size:15px}.step p.t{font-size:14px;color:var(--mut)}.step .mini{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:4px;font-size:14px}.step .mini .r{display:flex;justify-content:space-between;gap:10px}.step .mini b{font-size:16px}.ex,.fc-ex{display:inline-block;background:#fff4d6;color:#7a5200;border-radius:4px;padding:0 8px;font-size:12px;font-weight:700;align-self:center}
.find-form{display:flex;flex-wrap:wrap;gap:10px}.find-form input{flex:999 1 260px;min-width:0;min-height:50px;border:1px solid var(--line3);border-radius:10px;padding:0 16px;font:inherit;font-size:16px;color:var(--ink)}.find-form .btn{flex:1 1 auto;min-height:50px}

main{padding-top:36px;padding-bottom:56px}
.stack{display:flex;flex-direction:column;gap:32px}
.row{display:flex;flex-wrap:wrap;gap:20px;align-items:stretch}
.card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:24px 26px}
.card h2{margin:0 0 10px;font-size:22px}
.card-dark{background:var(--navy);color:#fff;border-radius:12px;padding:24px 26px}
.card-dark h2{margin:0 0 8px;font-size:22px}
.card-dark p{color:var(--soft)}.card-dark a{color:#fff}.card-dark a.btn{color:var(--navy)}.card-dark a.btn-pink,.card-dark a.btn-navy{color:#fff}
.mut{color:var(--mut)}.small{font-size:14px}.tiny{font-size:13px}
.conn-way{background:rgba(255,255,255,.08);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px}
.conn-head{margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:8px;color:#fff!important}
.listed{display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:1px 10px;font-size:14px}
.addr{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.addr code{font-size:15px;background:#fff;color:var(--navy);border-radius:6px;padding:9px 14px;overflow-wrap:anywhere}
.sec-head{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:baseline;justify-content:space-between}
.sec-head h2{margin:0;font-size:28px}

.grid-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px;margin:0;padding:0;list-style:none}
.tcard{background:#fff;border:1px solid var(--line);border-radius:12px;padding:18px 20px;display:flex;flex-direction:column;gap:8px}
.tcard .name{font-weight:700;font-size:18px;text-decoration:none;font-family:var(--head)}
.tcard p{margin:0}
.line{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.badge{display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:600}
.badge-ok{background:#fdeaf1;color:#9b0c43}.badge-warn{background:#fff4e5;color:#8a3b00}
.meta{font-size:13px;color:var(--mut)}
.rules{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px}
.rules div{display:flex;flex-direction:column;gap:4px}.rules span{font-size:15px;color:var(--ink2)}

.results-layout{display:flex;flex-wrap:wrap;gap:28px;align-items:flex-start}
.filters{flex:1 1 240px;min-width:0;display:flex;flex-direction:column;gap:18px;padding:20px 22px}
.filters h2{margin:0;font-size:19px}
.filters fieldset{margin:0;padding:0;border:0;display:flex;flex-direction:column;gap:6px}
.filters legend,.filters .lbl{padding:0;margin-bottom:6px;font-weight:600;font-size:15px}
.check{display:flex;align-items:center;gap:8px;font-size:15px;min-height:30px}
.check input{width:18px;height:18px;margin:0;accent-color:var(--navy)}
.filters select{font:inherit;font-size:15px;padding:8px 10px;border:1px solid var(--line3);border-radius:8px;background:#fff;min-height:40px;width:100%}
.split{border-top:1px solid var(--line2);padding-top:14px}
.results{flex:999 1 560px;min-width:0;display:flex;flex-direction:column;gap:14px}
.results h1{margin:0;font-size:26px;font-weight:800}
.fchip{display:inline-flex;align-items:center;gap:6px;background:#e8f0ff;color:#0a2b6e;border-radius:999px;padding:4px 12px;font-size:14px;text-decoration:none}.fchip:hover{color:#0a2b6e;background:#d6e4ff}
.rlist{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:12px}
.ritem{background:#fff;border:1px solid var(--line);border-radius:12px;padding:18px 20px;display:flex;flex-wrap:wrap;gap:10px 20px;align-items:center}
.ritem .body{flex:999 1 420px;min-width:0;display:flex;flex-direction:column;gap:6px}
.ritem .name{font-weight:700;font-size:19px;text-decoration:none;font-family:var(--head)}
.ritem p{margin:0}
.ritem .btn{flex:1 1 auto}
.band{display:flex;flex-wrap:wrap;gap:10px 20px;align-items:center;padding:20px 24px}
.band p{margin:0;flex:999 1 420px}

.tool-head{padding:28px 0 44px}
.crumb{font-size:14px;color:var(--soft2);margin-bottom:14px}.crumb a{color:var(--soft2)}
.tool-head h1{margin:0;font-weight:800;font-size:clamp(34px,5vw,48px);line-height:1.05;letter-spacing:-.5px}
.tool-head .tagline{margin:12px 0 18px;font-size:20px;line-height:1.4;color:#e6ebf7;max-width:720px}
.pill-dark{background:var(--navy2);color:#fff;border-radius:999px;padding:5px 12px;font-size:14px}
.pill-ok{display:inline-flex;align-items:center;gap:6px;background:#fff;color:var(--navy);border-radius:999px;padding:5px 12px;font-size:14px;font-weight:600}
.pill-warn{display:inline-flex;align-items:center;gap:6px;background:#fff4e5;color:#8a3b00;border-radius:999px;padding:5px 12px;font-size:14px;font-weight:600}
.head-cols{display:flex;flex-wrap:wrap;gap:28px;align-items:flex-end}
.head-cols>div:first-child{flex:999 1 520px;min-width:0}
.head-cols>div:last-child{display:flex;flex-wrap:wrap;gap:10px;flex:1 1 260px;justify-content:flex-end}
.infobar{background:#eef2fb;border-bottom:1px solid #d9e1f2;padding-top:12px;padding-bottom:12px}
.infobar .wrap{display:flex;flex-wrap:wrap;gap:4px 24px;align-items:center;justify-content:space-between}
.infobar p{margin:0;color:#1e2a4a;font-size:15px;flex:1 1 280px}.infobar .links{display:flex;flex-wrap:wrap;gap:0 20px}.infobar .links a{display:inline-flex;align-items:center;min-height:44px;font-size:15px;color:#0b1f4b}.infobar .links a.strong{font-weight:700}
/* 옥석 가리기(PLAN.md 21·22장): 보관 띠·살아 있음 신호·새 도구 */
.badge-caution{background:#fff4d6;color:#5c4000;border:1px solid #e8c25a}.badge-danger{background:#c62828;color:#fff}
.pill-caution,.pill-danger{display:inline-flex;align-items:center;border-radius:999px;padding:5px 12px;font-size:14px;font-weight:700}.pill-caution{background:#fff4d6;color:#5c4000}.pill-danger{background:#c62828;color:#fff}
.cautions{display:flex;flex-direction:column;gap:8px;max-width:720px;margin:16px 0 0}
.caution-note{background:#fff4d6;color:#3d2b00;border-radius:10px;padding:10px 14px;font-size:15px;margin:0}
.bi .bi-sub{margin:-4px 0 12px}.bi-list{list-style:none;margin:0 0 14px;padding:0;display:flex;flex-direction:column;gap:12px;font-size:15px}
.bi-list li+li{border-top:1px solid #e8ecf5;padding-top:12px}.bi-list p{margin:0}.bi-meta{font-size:13px;color:var(--mut);overflow-wrap:anywhere}.bi-meta code{font-size:12px}
.bi-not{font-size:13px;color:#3b4660}.bi-not summary{cursor:pointer;padding:6px 0;text-decoration:underline}.bi-not p{padding:0 0 4px}
.bi-list li.bi-alert{background:#fdecec;border:1px solid #e3a3a3;border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:4px;font-size:14px;color:#3b1010;overflow-wrap:anywhere}
.bi-list li.bi-alert strong{font-size:15px;color:#7a1414}.bi-list li.bi-alert a{font-weight:700}.bi-list li.bi-alert+li{border-top:0}.bi-alert-note{font-size:13px}
.bi-nc{background:#f4f6fb;border-radius:10px;padding:12px 14px;font-size:14px}.bi-nc p{margin:0}.bi-nc p+p{color:#3b4660;margin-top:4px}.bi-links{margin:12px 0 0}.bi-links a{display:inline-block;padding:6px 0}
.danger-note{background:#fff;color:#5c1010;border:3px solid #c62828;border-radius:12px;padding:14px 16px;display:flex;gap:12px;font-size:15px}
.danger-note strong{color:#8a1414;display:block;font-size:17px}.danger-note svg{flex:none;margin-top:2px}
.caution-by{font-size:13px;color:#c5cee3;margin:0}
.btn-white{background:#fff;border-color:#fff;color:var(--navy);font-weight:600}.btn-white:hover{color:var(--navy);background:#e6ebf7}
.badge-gray{background:#e2e8f0;color:#334155}.badge-new{background:#e6f6ee;color:#0b5e33}
.ritem-archived{background:#f8fafc;border-style:dashed;border-color:#cbd5e1}.ritem-archived .name{color:#475569}
.pill-gray{display:inline-flex;align-items:center;gap:6px;background:#e2e8f0;color:#334155;border-radius:999px;padding:5px 12px;font-size:14px;font-weight:600}
.soon-card{background:#fff7ed;border-color:#f3c99a}.gray-card{background:#eef2f7;border-color:#cbd5e1}.soon-card h2,.gray-card h2{margin-top:0}
.st-soon{color:#b45309;font-weight:600}.st-gray{color:#334155;font-weight:600}
.graybar{background:#eef2f7;border-bottom:1px solid #cbd5e1;padding-top:16px;padding-bottom:16px}
.graybar .wrap{display:flex;flex-wrap:wrap;gap:10px 24px;align-items:center;justify-content:space-between}
.graybar .txt{flex:999 1 520px;min-width:0;display:flex;flex-direction:column;gap:4px}.graybar p{margin:0;color:#334155;font-size:15px}.graybar .why{font-weight:700;color:#1e293b;font-size:16px}
.sig{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}
.sig li{display:grid;grid-template-columns:20px minmax(0,1fr);gap:2px 8px;font-size:15px}.sig .lab{grid-column:2;color:var(--mut);font-size:13px}
.sig .dot{width:12px;height:12px;border-radius:999px;margin-top:6px}.dot-ok{background:#0f8a4b}.dot-bad{background:#c2410c}.dot-mid{background:#94a3b8}
.cols{display:flex;flex-wrap:wrap;gap:28px;align-items:flex-start}
.cols>.main{flex:999 1 560px;min-width:0;display:flex;flex-direction:column;gap:20px}
.cols>aside{flex:1 1 300px;min-width:0;display:flex;flex-direction:column;gap:20px}
.prose p{margin:0 0 10px}.prose p:last-child{margin:0}
.dl{margin:0;display:grid;grid-template-columns:92px minmax(0,1fr);gap:9px 12px;font-size:15px}
.dl dt{color:var(--mut)}.dl dd{margin:0;overflow-wrap:anywhere}
.ask{background:var(--navy3);border-radius:10px;padding:14px 16px}
aside .card{padding:20px 22px}aside .card h2{font-size:18px}

.doc{max-width:760px}
.doc h1{font-size:36px;margin:0 0 8px}
.doc h2{font-size:22px;margin:28px 0 8px}
.doc p,.doc li{color:var(--ink2)}
.codeblock{background:var(--navy);color:#fff;border-radius:10px;padding:14px 16px;overflow-x:auto;font-size:14px;line-height:1.5}.codeblock code{font-size:inherit;color:inherit;white-space:pre}
.doc ul{padding-left:22px}
.doc-table{overflow-x:auto}.doc table{border-collapse:collapse;width:100%;min-width:520px;font-size:15px;background:#fff}.doc th,.doc td{border:1px solid var(--navy);padding:8px 10px;text-align:left;vertical-align:top}
.site-foot .biz{flex:0 0 100%;font-size:13px;line-height:1.7}
.connect-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:20px;align-items:start}
.connect-card{display:flex;flex-direction:column;gap:12px}.connect-card h2{font-size:24px;margin:0}.connect-card p{margin:0}
.connect-card ol{margin:0;padding-left:22px;display:flex;flex-direction:column;gap:8px;color:var(--ink2)}
.connect-card .codeblock{margin:0;font-size:13px}.connect-card .codeblock code{white-space:pre-wrap;overflow-wrap:anywhere}
@media (max-width:420px){.connect-grid{grid-template-columns:1fr}}
.who{font-size:14px;color:#dbe3f5}.inline{display:inline;margin:0}.btn-sm{min-height:36px;padding:6px 12px;font-size:14px;flex:0 0 auto}
.dash h1{font-weight:800;font-size:clamp(28px,4vw,36px);line-height:1.15;margin:0 0 6px}.dash .card h2,.key-box h2{font-size:22px;margin:0 0 12px}
.dash-top{display:flex;flex-wrap:wrap;gap:16px 24px;align-items:flex-start;justify-content:space-between}.dash-top>div{flex:1 1 420px}.dash-top p{margin:0}
.add-agent{flex:0 1 380px}.add-agent summary{list-style:none;font-weight:600;width:100%}.add-agent summary::-webkit-details-marker{display:none}
.add-form{display:flex;flex-direction:column;gap:12px;margin-top:10px}.add-form label{display:flex;flex-direction:column;gap:4px;font-size:14px;font-weight:600}
.add-form input{font:inherit;font-weight:400;padding:10px 12px;border:1px solid var(--line3);border-radius:8px;min-height:44px;box-sizing:border-box}
.err{background:#fff4e5;color:#8a3b00;border-radius:8px;padding:10px 12px;margin:0;font-size:14px}
.key-box{display:flex;flex-direction:column;gap:12px}.key-box p{margin:0}
.plist{display:flex;flex-direction:column;gap:12px}.pitem{border:1px solid var(--line);border-radius:10px;padding:16px 18px;display:flex;flex-wrap:wrap;gap:12px 20px;align-items:center}
.pitem .body{flex:999 1 420px;min-width:0;display:flex;flex-direction:column;gap:4px}.pitem p{margin:0}.pitem .acts{display:flex;gap:8px;flex:1 1 auto;justify-content:flex-end}
.tag{background:#eef1f7;color:#334155;border-radius:999px;padding:2px 10px;font-size:13px}.tag-new{background:#e8f0ff;color:#0a3d9e}.tag-edit{background:#fff4e5;color:#8a3b00}.pitem .was{color:#64748b;text-decoration:line-through;margin:6px 0 2px}
.st-ok{color:#0f6b3a;font-weight:600}.st-warn{color:#8a3b00;font-weight:600}.nowrap{white-space:nowrap}
.alist{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:12px;font-size:15px}.alist li{display:grid;grid-template-columns:110px minmax(0,1fr);gap:10px}
button[disabled]{opacity:.5;cursor:not-allowed}
/* 한국어는 단어 중간에서 줄을 바꾸지 않는다 */
:lang(ko){word-break:keep-all;overflow-wrap:anywhere}
.draft{background:#fff4e5;color:#5c2a00;border-radius:10px;padding:12px 16px;font-size:15px}

.steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}
.step{display:flex;flex-direction:column;gap:10px}
.step h3{margin:0;font-size:19px;display:flex;align-items:center;gap:10px}
.num{width:32px;height:32px;border-radius:999px;background:var(--navy);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:700;flex:none}
.step-key{border:2px solid var(--pink)}.step-key .num{background:var(--pink)}
.term{background:var(--navy);color:#fff;border-radius:8px;padding:10px 12px;font-family:var(--mono);font-size:13px;overflow-wrap:anywhere}
.note{background:#e8f0ff;border-radius:12px;padding:16px 20px;color:#0a2b6e}
.tbl-wrap{overflow-x:auto}
.tbl.rfit{min-width:0}.tbl.rfit thead th{white-space:normal}@media (max-width:560px){.tbl.rfit td,.tbl.rfit th{padding:10px 8px;font-size:14px}}
.tbl{width:100%;border-collapse:separate;border-spacing:0;border:1px solid var(--line);border-radius:10px;overflow:clip;min-width:560px}
/* 표 안에서는 글자 단위로 쪼개지 않는다(좁은 화면에서 칸이 한 글자 폭으로 줄던 문제). 넘치면 표가 옆으로 밀린다 */
.tbl,.tbl *{overflow-wrap:normal}
.tbl thead th{white-space:nowrap}
.tbl .eff{min-width:12em}
.tbl th{font-weight:600;color:var(--mut);font-size:14px;text-align:left;padding:10px 14px;border-bottom:1px solid var(--line);background:#f8fafd}
.tbl td,.tbl tbody th{padding:14px;border-bottom:1px solid var(--line2);font-size:15px;vertical-align:top;text-align:left;color:var(--ink);background:#fff}
.tbl tbody tr:last-child td,.tbl tbody tr:last-child th{border-bottom:0}

.stats{gap:22px}.crumb-dash{font-size:14px;color:var(--mut);margin:0 0 6px}
.stats-head{display:flex;flex-wrap:wrap;gap:12px 24px;align-items:flex-end;justify-content:space-between}.stats-head h1{margin:0}
.periods{display:flex;gap:6px;flex-wrap:wrap}.periods a{display:inline-flex;align-items:center;min-height:40px;font-size:15px;background:#fff;color:var(--ink);border:1px solid var(--line3);border-radius:999px;padding:8px 16px;text-decoration:none}
.periods a[aria-current]{background:var(--navy);color:#fff;border-color:var(--navy);font-weight:600}
.note.info{display:flex;gap:12px;align-items:flex-start;padding:14px 18px;font-size:15px}.note.info svg{flex:none;margin-top:2px}.note.info p{margin:0}
.zero-box p{color:var(--ink2);margin:0 0 8px}.zero-box ul,.cant{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px;font-size:15px}.zero-box ul{color:var(--ink2)}
.nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}
.num-card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:18px 20px;display:flex;flex-direction:column;gap:4px}.num-card p{margin:0}
.num-card h2{margin:0;font-family:var(--body);font-size:15px;font-weight:600;color:var(--mut)}.num-card.key{border:2px solid var(--navy);padding:17px 19px}.num-card.key h2{color:var(--navy)}
.num-card .big{font-family:var(--head);font-weight:800;font-size:40px;line-height:1.1}.num-card .big span{font-size:18px;font-weight:700}.num-card .desc{margin-top:6px}
.chart-head{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:baseline;justify-content:space-between;margin-bottom:12px}.chart-head h2{margin:0}.chart-head p{margin:0;font-size:15px;color:var(--ink2);min-height:24px}
.chart{display:grid;grid-template-columns:28px minmax(0,1fr);gap:8px}.chart .y{height:180px;display:flex;flex-direction:column;justify-content:space-between;font-size:12px;color:var(--mut);text-align:right}
.chart .bars{height:180px;display:flex;align-items:stretch;gap:2px;border-bottom:1px solid var(--line3);background-image:linear-gradient(var(--line2) 1px,transparent 1px);background-size:100% 90px}
.chart .bars>div{flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:flex-end}.chart .bars i{display:block;background:var(--navy);border-radius:4px 4px 0 0}.chart .bars>div:hover i{background:var(--pink)}
.chart .x{display:flex;justify-content:space-between;font-size:12px;color:var(--mut)}
.line .inline-h{margin:0}.qtbl th[scope=row]{font-weight:400;overflow-wrap:anywhere}.qtbl .qn{text-align:right;width:20%}.ink2{color:var(--ink2);font-size:15px}
.narrow{max-width:900px;margin:0 auto}.lead-p{margin:6px 0 0;color:var(--ink2)}.page-h1{font-weight:800;font-size:clamp(28px,4vw,34px);line-height:1.15;margin:0 0 6px}
.sec-row{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:baseline;justify-content:space-between}.sec-row h2{margin:0}.acts-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.form{display:flex;flex-direction:column;gap:14px}.form .f{display:flex;flex-direction:column;gap:6px;min-width:0}.form .f>label{font-weight:600;font-size:15px}.hint{font-size:13px;font-weight:400;color:var(--mut)}
.form input[type=text],.form input[type=url],.form input[type=email],.form textarea,.form select{font:inherit;font-size:15px;border:1px solid var(--line3);border-radius:8px;padding:10px 12px;background:#fff;color:var(--ink);min-height:44px;width:100%;box-sizing:border-box}
.form textarea{resize:vertical}.form [aria-invalid=true]{border-color:#c2410c;box-shadow:0 0 0 1px #c2410c}.form details summary{cursor:pointer;font-size:15px}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px 16px}.err ul{margin:6px 0 0;padding-left:18px}
.tag-ok{background:#e3f5ea;color:#0f6b3a}.tag.soon{background:#fff4e5;color:#8a3b00;font-weight:600}.tag.late{background:#fde2ea;color:#9f1239;font-weight:600}.late-t{color:#9f1239}
.btn-warn{color:#8a3b00;border-color:#d9a465}.btn-danger{color:#9f1239;border-color:#f3b4c6}.warn-card{border-color:#f0d2a8}.warn-card p{color:var(--ink2)}
.note-card{background:#e8f0ff;border-color:#c9d8f5}.note-card p{color:#0a2b6e;margin:0}.ok-card{background:#e3f5ea;border-color:#b7e0c6}.ok-card h2{color:#0f6b3a}.ok-card p{color:#14532d}
.warn-box{background:#fff4e5;border:1px solid #f0d2a8;border-radius:12px;padding:16px 20px;color:#5c2a00}
.checks{list-style:none;margin:0;padding:0;display:grid}.checks li{display:grid;grid-template-columns:28px minmax(0,1fr);gap:10px;padding:10px 0;border-bottom:1px solid var(--line)}.checks li:last-child{border:0}.checks b{display:block}.checks span{color:var(--mut);font-size:14px}
.ic{width:26px;height:26px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;font-style:normal;color:#fff;background:#0f7a4a}.ic.w{background:#a15c00}.ic.n{background:var(--line)}
.case{border-left:4px solid #a15c00;padding:4px 0 4px 16px}.case.case-x{border-color:var(--pink)}.case h3{margin:0 0 4px;font-size:17px}.case p{margin:0 0 10px;color:var(--ink2)}
.submit-row input{flex:1 1 260px;font-family:var(--mono)}
.way{display:flex;flex-direction:column;gap:12px}.way p{margin:0;color:var(--ink2)}.way-head{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.way-head h2{margin:0!important}
details.way summary{cursor:pointer;min-height:44px;display:flex;align-items:center}details.way h3{margin:8px 0 0;font-size:18px}
.claim-intro{display:flex;flex-direction:column;gap:16px}.claim-intro p{margin:0}.claim-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px}.claim-cols h2{font-size:17px;margin:0 0 4px}.claim-cols p{color:var(--ink2);font-size:15px}
.ok-line{background:#e3f5ea;color:#0f5d39;border-radius:10px;padding:10px 14px;font-weight:600;margin:0 0 10px}
.codebox{font-family:var(--mono);font-size:14px;background:#f1f4fa;border:1px solid var(--line);border-radius:8px;padding:10px 12px;overflow-wrap:anywhere}
.report-form fieldset{border:0;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}.report-form legend{font-weight:600;margin-bottom:6px;padding:0}
.opt{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line);border-radius:10px;padding:12px 14px;cursor:pointer}.opt:has(input:checked){border-color:var(--navy);background:#f6f8fd}
.opt input{margin-top:4px;width:18px;height:18px;flex:none;accent-color:var(--navy)}.opt span{display:flex;flex-direction:column}.opt small{color:var(--mut);font-size:14px}
.target{display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:#f8fafd;border:1px solid var(--line2);border-radius:10px;padding:12px 14px}
.admin-badge{background:var(--pink);border-radius:6px;padding:1px 8px;font-size:13px;font-weight:700;margin-left:4px}.quote{font-size:15px}.admin-nums .big{font-size:32px}
.coll-head{padding:6px 0 34px;display:flex;flex-direction:column;gap:10px}.coll-head .crumb{margin:0}.coll-head h1{margin:0;font-weight:800;font-size:clamp(30px,4vw,42px);line-height:1.15}
.coll-head .lead{margin:0;font-size:18px;color:#dbe3f5;max-width:820px}.coll-head .asof{margin:0;font-size:14px;color:var(--soft2)}
.stack-s{display:flex;flex-direction:column;gap:12px}.picks{display:flex;flex-wrap:wrap;gap:12px}
.pick{border:1px solid var(--line);border-radius:10px;padding:14px 16px;display:flex;flex-direction:column;gap:4px;flex:1 1 240px;min-width:0;background:#fff}.pick .lab{font-size:13px;color:var(--mut);font-weight:600}
.chip{display:inline-flex;align-items:center;min-height:40px;border:1px solid var(--line3);border-radius:999px;padding:6px 14px;font-size:15px;text-decoration:none;background:#fff}.chip-strong{border-color:var(--navy);font-weight:600}
.how-list{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px}
.maker-card{background:var(--navy);color:#fff;border-color:var(--navy)}.maker-card h2{color:#fff}.maker-card p{margin:0;color:#dbe3f5}
.coll-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}
.coll-card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:18px 20px;display:flex;flex-direction:column;gap:6px;text-decoration:none;color:var(--ink)}.coll-card:hover{border-color:var(--navy)}
.coll-card h3{margin:0;font-size:19px;color:var(--navy);font-family:var(--head)}.coll-card p{margin:0}
.site-foot{background:var(--navy);color:var(--soft2);padding-top:22px;padding-bottom:22px;font-size:14px}
.site-foot .wrap{display:flex;flex-wrap:wrap;gap:8px 22px}
.site-foot a{color:#fff}
.ans{background:#fff;border:2px solid var(--navy);border-radius:12px;padding:22px 26px;display:flex;flex-direction:column;gap:12px}.ans h2{margin:0;font-size:22px}.ans-p{margin:0;font-size:17px}
.research{font-size:17px}
.research .dek{font-size:19px;color:var(--ink2)}
.research h3{font-size:18px;margin:20px 0 6px}
.research .ans{margin:22px 0 28px}
.research .ans h2{margin:0 0 6px;font-size:20px}
.rfig{margin:0 0 8px}
.guide .steps{list-style:none;counter-reset:st;padding:0;margin:0 0 14px;display:flex;flex-direction:column;gap:14px}
.guide .steps li{counter-increment:st;position:relative;padding-left:44px;color:var(--ink)}
.guide .steps li::before{content:counter(st);position:absolute;left:0;top:0;width:30px;height:30px;border-radius:999px;background:var(--navy);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:15px}
.guide .steps li.us::before{background:var(--pink)}
.guide .steps li span{color:var(--ink2)}
.guide .card-dark{margin:22px 0}
.guide .card-dark p{color:var(--soft)}
.guide .card-dark a{color:#fff}
.guide .askq{background:var(--navy3);border-radius:10px;padding:14px 16px;font-size:16px;overflow-wrap:anywhere}
.guide .qa{margin:0 0 14px}
.fc .fc-in{margin:22px 0 8px}.fc .fc-in h2{margin:0;font-size:18px}
.fc-form{display:flex;flex-wrap:wrap;gap:10px}.fc-form input{flex:1 1 280px;min-width:0;min-height:48px;padding:0 14px;border:1px solid var(--line3);border-radius:8px;font:15px var(--mono);background:#fff;color:var(--ink)}
.fc .mono{font-family:var(--mono);font-size:14px;overflow-wrap:anywhere}
.fc-res{margin-top:28px}.fc-res h2{margin:4px 0 0;font-size:30px}
.fc-seg{display:flex;gap:4px;margin:10px 0 6px}.fc-seg span{flex:1;height:10px;border-radius:3px;background:var(--line)}.fc-seg span.ok{background:var(--navy)}.fc-seg span.no{background:var(--pink)}
.fc-box{background:#fff;border:1px solid var(--line);border-radius:12px;padding:12px 24px;margin:0 0 18px}
.fc-chk{display:flex;gap:14px;align-items:flex-start;border-top:1px solid var(--line2);padding:14px 0}.fc-chk:first-child{border-top:0}
.fc-body{flex:1;min-width:0}.fc-saw{color:var(--ink2);overflow-wrap:anywhere}
.fc-chip{flex:none;min-width:64px;text-align:center;font-size:13px;font-weight:700;border-radius:999px;padding:3px 10px;margin-top:2px;background:var(--line2);color:var(--mut)}
.fc-chip.ok{background:#e6f4ec;color:#11633a}.fc-chip.no{background:#fde7ef;color:#b00d4b}.fc-chip.na{background:var(--line2);color:var(--ink2);border:1px dashed #94a3b8}.fc-seg span.na{background:#94a3b8}
.fc-plat{background:#fff7e6;border:1px solid #f0c36d;border-radius:10px;padding:12px 16px;margin:12px 0 14px}
.fc-card,.fc-when{background:#fff;border:1px solid var(--line);border-radius:12px;padding:20px 24px;margin:0 0 18px}.fc-when{background:#fffdf5;border-color:#f0c36d}.fc-card h2,.fc-when h2{margin:0 0 6px;font-size:20px}.fc-card>p,.fc-when>p{margin:0 0 6px}
.fc-ref{display:flex;gap:12px;border-top:1px solid var(--line2);padding:12px 0}.fc-ref>div{min-width:0;overflow-wrap:anywhere}.fc-tag{flex:none;font-size:13px;font-weight:700;color:var(--ink2);background:var(--line2);border-radius:4px;padding:2px 8px;height:fit-content;margin-top:2px}.fc-tag-w{min-width:92px;text-align:center}
.fc-fast{margin-top:14px;background:#fff;border:2px solid var(--pink);border-radius:12px;padding:16px 18px}.fc-fast p{margin:8px 0 12px}.fc-fast-h{display:flex;flex-wrap:wrap;align-items:center;gap:10px}.fc-fast-h strong{font-size:20px}.fc-fast-tag{font-size:13px;font-weight:700;color:#fff;background:var(--pink);border-radius:999px;padding:3px 12px}
.fc-eng-h{margin-top:10px}.fc-eng{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 4px}.fc-eng a{display:inline-flex;align-items:center;gap:6px;min-height:44px;box-sizing:border-box;border:1px solid var(--line3);border-radius:8px;padding:8px 14px;background:#fff;text-decoration:none;font-size:15px;font-weight:600;overflow-wrap:anywhere}
.fc-fix{margin-top:6px;font-size:15px;background:var(--bg);border-radius:8px;padding:8px 12px}
.fc-list{background:#fff;border:2px solid var(--pink);border-radius:12px;padding:20px 24px;margin:0 0 18px}.fc-list h2{margin:0 0 8px;font-size:20px}
.fc-own{margin-top:4px;font-size:15px;color:var(--ink2)}.fc-meas-h{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:baseline;justify-content:space-between}.fc-meas h2{margin:0}.fc-nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:10px;margin:12px 0}.fc-nums div{border:1px solid var(--line);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column}.fc-nums strong{font-size:28px;line-height:1.1}.fc-nums span{font-size:14px;color:var(--mut)}.fc-q{border-collapse:collapse;width:100%;max-width:680px;margin:0 0 10px}.fc-q caption{text-align:left;font-weight:700;padding-bottom:4px}.fc-q th,.fc-q td{text-align:left;padding:6px 10px;border-top:1px solid var(--line2);font-size:14px}.fc-q th{color:var(--mut);font-weight:600}.fc-q td:first-child{font-family:var(--mono);overflow-wrap:anywhere}
.fc-go{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin-top:10px}
.fc-ways{display:flex;flex-wrap:wrap;gap:14px}.fc-way{flex:1 1 300px;min-width:0;background:var(--bg);border-radius:12px;padding:18px 20px;display:flex;flex-direction:column;gap:10px}
.fc-way h3{margin:0;font-size:18px;display:flex;align-items:center;gap:8px}.fc-way p{margin:0;font-size:15px;color:var(--ink2)}.fc-way ul{margin:0;padding-left:20px;font-size:15px;display:flex;flex-direction:column;gap:4px}
.fc-way .n{display:inline-flex;width:26px;height:26px;border-radius:999px;background:var(--navy);color:#fff;align-items:center;justify-content:center;font-weight:700;font-size:14px;flex:none}.fc-way .n.p{background:var(--pink)}
.fc-way .q{background:#fff;border:1px solid var(--line);border-radius:8px;padding:10px 12px;font-size:14px;overflow-wrap:anywhere}
@media (max-width:560px){.fc-chk,.fc-ref{flex-direction:column;gap:6px}.fc-card,.fc-when{padding:16px}.fc-res h2{font-size:24px}.fc-box{padding:8px 16px}}
.rchart{display:block}
.rchart .rbar:hover .fill{fill:var(--pink)}
.research td.n{font-variant-numeric:tabular-nums;white-space:nowrap}
.rquote{margin:0 0 10px;background:var(--navy3);color:#fff;border-radius:10px;padding:14px 18px;font-family:"JetBrains Mono",ui-monospace,monospace;font-size:14px;line-height:1.6}
.ans-alts{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:15px}
.chip-dashed{border-style:dashed;color:var(--mut)}
.badge-codes{display:flex;flex-wrap:wrap;gap:16px}
.badge-codes>div{flex:1 1 380px;min-width:0;display:flex;flex-direction:column;gap:8px}
.badge-codes textarea{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:13px;resize:none;width:100%;box-sizing:border-box;border:1px solid var(--line3);border-radius:8px;padding:10px 12px;color:var(--ink);background:#fff}
.badge-prev{display:flex;flex-wrap:wrap;gap:16px;align-items:center}
.badge-prev .dark{background:#111827;border-radius:10px;padding:10px}
.facts{display:flex;flex-wrap:wrap;gap:10px}.fact{border:1px solid var(--line);border-radius:10px;padding:10px 14px;min-width:110px;display:flex;flex-direction:column}
.fact .n{font-family:var(--head);font-weight:800;font-size:26px;line-height:1.1;color:var(--navy)}.fact .l{font-size:13px;color:var(--mut)}
.okc{color:#0f7a43}.bad{color:#b42318}
.ev{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;color:var(--ink2);background:#f8fafd;border-radius:8px;padding:8px 12px}.ev b{color:var(--navy);font-weight:600}
.qa{border-top:1px solid var(--line2);padding-top:12px;display:flex;flex-direction:column;gap:4px}.qa:first-of-type{border-top:0;padding-top:0}.qa h3{margin:0;font-size:17px}.qa p{margin:0}
.log{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px;font-size:15px}.log time{display:inline-block;min-width:84px;color:var(--mut);font-size:14px}
.alt-note{background:#fff8e6;border:1px solid #f1d48a;border-radius:10px;padding:12px 16px;font-size:14px;color:#5b4300;margin:0}
`;

/** 내용이 바뀌면 주소도 바뀌게 하는 짧은 지문(브라우저가 예전 모양을 붙잡고 있지 않도록) */
export function fingerprint(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
