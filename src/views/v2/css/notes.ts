// 「참고」: 얻는 것과 잃는 것을 나란히 보이는 줄(시안 design/mockup-notes, views/v2/notes.ts). 무료 점검 결과와 조사 리포트가 함께 쓴다
export const CSS_NOTES = String.raw`
.nt-list{overflow:hidden}
.nt + .nt{border-top:1px solid var(--line)}
.nt > summary{min-height:84px;padding:15px 27px;gap:17px;justify-content:flex-start}
.nt[open] > summary{background:#141f31}
.nt-mark{flex:none;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;background:#29273d;border:1px solid #514b70;color:var(--violet);font-size:16px;font-weight:750;line-height:1}
.nt-name{flex:1 1 auto;min-width:0}
.nt-name > span{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px}
.nt-name small{font-size:15px;font-weight:600;color:var(--violet)}
.nt-name b{display:block;margin-top:5px;font-size:19px;font-weight:700;line-height:1.45;color:var(--text)}
.nt-body{padding:5px 27px 27px 78px;background:#141f31}
.nt-body > p{color:var(--soft);overflow-wrap:anywhere}
.nt-body > p strong{display:block;font-size:15px;color:var(--mint-light)}
.nt-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:17px}
.nt-side{border:1px solid var(--line-bright);border-radius:13px;background:#0e1826;padding:15px 18px 17px}
.nt-side h4{display:flex;align-items:center;gap:9px;font-size:16px;letter-spacing:-.03em}
.nt-side h4 i{flex:none;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;font:700 17px/1 var(--numbers)}
.nt-side.gain{border-color:var(--mint-line)}.nt-side.gain h4{color:var(--mint-light)}.nt-side.gain h4 i{background:var(--mint-bg);color:var(--mint)}
.nt-side.lose{border-color:#645038}.nt-side.lose h4{color:var(--amber)}.nt-side.lose h4 i{background:var(--amber-bg);color:var(--amber)}
.nt-side ul{margin-top:9px;display:grid;gap:7px}
.nt-side li{color:var(--soft);line-height:1.6}
.nt-pick{margin-top:17px;border-top:1px solid var(--line)}
.nt-pick > div{display:grid;grid-template-columns:176px minmax(0,1fr);gap:14px;align-items:baseline;padding:12px 0;border-bottom:1px solid var(--line)}
.nt-pick dt{font-weight:700;color:var(--text)}
.nt-pick dd{color:var(--soft)}
.nt-ask > summary{min-height:52px;justify-content:flex-start;gap:9px;color:var(--mint)}
.nt-box{border:1px solid #354c61;border-radius:13px;background:#0c1724;padding:18px 20px}
.nt-box p{font-size:16px;line-height:1.8;color:#d7e4f5}
.nt-box .btn{margin-top:15px;background:#142a30;border-color:#34715f;color:var(--mint-light)}
.nt-foot{margin-top:15px;color:var(--muted);font-size:15px}
.nt-jump{display:inline-flex;align-items:center;gap:6px;min-height:36px;margin-top:3px;font-size:15px;font-weight:650;color:var(--mint)}
.nt-jump .ico{width:15px;height:15px}
@media (max-width:760px){
.nt > summary{padding:15px 17px;gap:13px}
.nt-name b{font-size:18px}
.nt-body{padding:5px 17px 20px}
.nt-two{grid-template-columns:minmax(0,1fr);gap:10px}
.nt-pick > div{grid-template-columns:minmax(0,1fr);gap:1px}
.nt-box{padding:16px 15px}
.nt-box .btn{width:100%}
}
/* 조사 리포트에서는 고칠 것 아래에 작은 제목으로 둔다 */
.nt-block{margin-top:44px}
.nt-block .section-head{margin-bottom:20px}
.nt-block + .recheck{margin-top:44px}
.nt-block h3{font-size:clamp(22px,3.4vw,28px);line-height:1.4;text-wrap:balance}
@media print{
.nt[open] > summary,.nt-body,.nt-side,.nt-box{background:white}
.nt-side,.nt-box{border-color:#b8c4d1}
.nt-mark{background:#eeeaf8;color:#4d3f86;border-color:#b5abd6}
.nt-name small{color:#4d3f86}
.nt-box p{color:var(--text)}
.nt{break-inside:avoid}
.nt-jump{display:none}
}
`;
