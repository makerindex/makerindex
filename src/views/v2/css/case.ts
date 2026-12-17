// 실제 조사 사례 시안에만 쓰는 모양(views/v2/case.ts). 칸 모양(.unit-row)은 free에서 빌려 쓴다
export const CSS_CASE = String.raw`
.case-top{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:34px 48px;align-items:end;padding-bottom:30px}
.case-who{padding:21px 23px;background:#101a29d9}
.case-who > b{font-size:20px;letter-spacing:-.03em}
.case-who > p{margin-top:5px;font-size:15px;color:var(--soft)}
.case-ask{display:flex;align-items:center;gap:13px;width:fit-content;max-width:100%;padding:14px 21px;border:1px solid var(--mint-line);border-radius:18px 18px 18px 5px;background:var(--mint-bg);color:var(--mint-light);font-size:18px;line-height:1.5}
.case-ask .ico{width:23px;height:23px}
.case-ask b{font-weight:700}
.says{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-top:16px;padding-bottom:58px}
.say-card{display:flex;flex-direction:column;padding:23px 25px 24px;border-top-width:3px}
.say-card.good{border-top-color:var(--mint)}
.say-card.bad{border-top-color:var(--amber)}
.say-card.none{border-top-color:#8197b6}
.say-card header{display:flex;align-items:center;justify-content:space-between;gap:10px}
.say-card h2{font-size:18px;letter-spacing:-.03em;color:var(--soft)}
.say-card > strong{margin-top:15px;font-size:26px;line-height:1.35;font-weight:780;letter-spacing:-.055em}
.say-card.good > strong{color:var(--mint)}
.say-card.bad > strong{color:var(--amber)}
.say-card .unit-row{margin-top:14px}
.say-card blockquote,.case-gap blockquote{margin-top:18px;padding-left:15px;border-left:3px solid #40536d;font-size:17px;line-height:1.7;color:var(--text)}
.say-card.good blockquote{border-color:var(--mint-line)}
.say-card.bad blockquote{border-color:#86643d}
.say-card blockquote small,.case-gap blockquote small{color:var(--muted)}
.say-card > p{margin-top:auto;padding-top:17px;font-size:15px;color:var(--muted)}
.say-card > p b{color:var(--soft);font-weight:700}
.case-two{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:16px}
.named{display:grid;gap:15px;margin-top:22px}
.named li{display:grid;grid-template-columns:minmax(0,228px) minmax(0,1fr) 30px;gap:16px;align-items:center}
.named b{display:block;font-size:16px;font-weight:650;line-height:1.4}
.named small{display:block;line-height:1.45;color:var(--muted)}
.named .bar,.ba .bar{display:block;height:15px;border-radius:5px;overflow:hidden;background:var(--track)}
.named .bar i,.ba .bar i{display:block;width:calc(var(--n) / var(--all) * 100%);height:100%;border-radius:5px;background:var(--other)}
.named em{text-align:right;font:700 18px/1.3 var(--numbers)}
.named .self{margin-top:3px;padding-top:17px;border-top:1px solid var(--line)}
.named .self b,.named .self em{color:var(--amber)}
.named .self .bar i{background:var(--amber)}
.case-gap{display:flex;flex-direction:column;border-color:#5c4a36;background:linear-gradient(150deg,#1f1c20,#151c28 75%)}
.case-gap h3{margin-top:7px;font-size:22px;line-height:1.5}
.case-gap blockquote{border-color:#86643d}
.case-gap > p:not(.mini){margin:18px 0 22px;color:var(--soft)}
.case-gap .punch{display:grid;gap:15px;margin-top:auto;padding:19px 20px 20px;border:1px solid #604a34;border-radius:14px;background:var(--amber-bg)}
.case-gap .punch b{color:var(--amber);font-size:20px;line-height:1.5;letter-spacing:-.04em}
.path{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:24px}
.path li{position:relative;padding:22px 21px 23px}
.path li + li::before{content:"";position:absolute;right:100%;top:50%;width:25px;border-top:2px dashed #607591}
.path .stop{border-color:#86643d;background:linear-gradient(160deg,#292320,#161d29 70%)}
.path .sym{width:44px;height:44px;margin-bottom:14px;border-radius:13px}
.path h3{font-size:17px;color:var(--soft)}
.path strong{display:block;margin-top:2px;font:750 42px/1.2 var(--numbers);letter-spacing:-.05em}
.path strong small{font-size:21px;font-weight:600;color:var(--muted)}
.path .ok strong{color:var(--mint)}
.path .stop strong{color:var(--amber)}
.path p{margin-top:10px;font-size:15px;color:var(--soft)}
.path .tag{position:absolute;top:22px;right:17px}
.top-note{margin-top:16px}
.already{display:flex;align-items:center;gap:12px;margin-bottom:12px;padding:15px 20px;border:1px solid var(--mint-line);border-radius:14px;background:var(--mint-bg);color:var(--soft)}
.already .ico{width:22px;height:22px;color:var(--mint)}
.already b{margin-right:10px;color:var(--mint-light)}
.todos{display:grid;gap:12px}
.fixit{display:grid;grid-template-columns:44px minmax(0,1fr);gap:20px;padding:25px 29px 26px}
.todo-no{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#193435;color:var(--mint);font-size:20px;font-weight:750}
.fixit h3{margin-top:9px;font-size:21px}
.fixit p{margin-top:6px;color:var(--soft)}
.fixit .todo-how{color:var(--muted)}
.todo-ask{margin-top:15px;border:1px solid #354c61;border-radius:13px;background:#0c1724}
.todo-ask summary{display:flex;align-items:center;justify-content:space-between;min-height:48px;padding:9px 17px;font-size:15px;font-weight:650;color:var(--mint-light);list-style:none}
.todo-ask summary::-webkit-details-marker{display:none}
.todo-ask > div{padding:0 17px 17px}
.todo-ask p{margin:0 0 14px;line-height:1.75;color:#d7e4f5}
.case-label{margin-top:22px}
.case-label b{color:var(--text)}
.ba{overflow:hidden}
.ba-head,.ba li{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr) minmax(0,1fr);gap:30px;padding:19px 30px;align-items:center}
.ba-head{background:#0e1724;font-weight:700}
.ba-head small{display:block;font-weight:500;color:var(--muted)}
.ba li{border-top:1px solid var(--line);padding-block:23px}
.ba li > div:first-child b{display:block;font-size:17px;line-height:1.45}
.ba li > div:first-child small{display:block;margin-top:3px;color:var(--muted)}
.ba-label{display:none}
.ba-val b{display:block;margin-bottom:8px;font:750 27px/1.2 var(--numbers)}
.ba-val b small{font-size:16px;font-weight:600;color:var(--muted)}
.ba-val .bar{height:12px}
.ba-val.up b{color:var(--mint)}
.ba-val.up .bar i{background:var(--mint)}
.ba-wait{display:flex;align-items:center;justify-content:center;gap:8px;min-height:58px;padding:9px 12px;border:1px dashed #4c617d;border-radius:12px;font-size:15px;color:var(--muted)}
.ba-wait .ico{width:18px;height:18px}
.case-info{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:16px}
.case-info dl{padding:9px 28px}
.case-info dl div{display:flex;justify-content:space-between;gap:18px;padding:14px 0}
.case-info dl div + div{border-top:1px solid var(--line)}
.case-info dt{color:var(--muted)}
.case-info dd{text-align:right;font-weight:650}
.case-honest h3{font-size:20px}
.case-honest p{margin-top:11px;color:var(--soft);line-height:1.75}
.case-body .goto{padding-top:58px}
@media (max-width:1000px){
.case-top{grid-template-columns:1fr;align-items:start}
.case-two,.case-info{grid-template-columns:1fr}
.says{grid-template-columns:1fr;gap:12px}
.say-card > p{margin-top:0}
.case-gap .punch{margin-top:0}
.path{grid-template-columns:1fr;gap:26px}
.path li + li::before{right:auto;left:42px;top:-27px;width:0;height:26px;border-top:0;border-left:2px dashed #607591}
.path .sym{position:absolute;top:20px;right:20px;margin:0}
.path .tag{position:static;margin-top:13px}
}
@media (max-width:760px){
.case-top{gap:21px;padding-bottom:21px}
.case-ask{font-size:17px;padding:13px 17px}
.says{padding-bottom:43px}
.say-card{padding:20px 20px 21px}
.say-card > strong{font-size:24px}
.named{gap:17px}
.named li{grid-template-columns:minmax(0,1fr) 34px;gap:8px 12px}
.named li > span:first-child{grid-column:1}
.named em{grid-column:2;grid-row:1;font-size:20px}
.named .bar{grid-column:1/-1;height:11px}
.path li{padding:20px 21px}
.path strong{font-size:37px}
.fixit{grid-template-columns:1fr;gap:13px;padding:20px 20px 21px}
.todo-no{width:38px;height:38px;font-size:17px}
.already b{display:block}
.fixit h3{font-size:20px}
.todo-ask .btn{width:100%}
.ba-head{display:none}
.ba li{grid-template-columns:repeat(2,minmax(0,1fr));gap:15px 18px;padding:20px;align-items:start}
.ba li:first-child{border-top:0}
.ba li > div:first-child{grid-column:1/-1}
.ba-label{display:block;margin-bottom:5px;font-size:14px;font-weight:600;color:var(--muted)}
.ba-val b{font-size:25px}
.ba-wait{padding:8px}
.case-info dl{padding:6px 20px}
}
`;
