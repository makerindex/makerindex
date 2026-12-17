// 서비스를 연 달을 고르는 칸과 그 결과 그림. AI 학습 시점 확인(/makers/learned)과 무료 점검 결과가 함께 쓴다
export const CSS_LAUNCH = String.raw`
.lform{margin-top:26px;max-width:560px}
.lform fieldset{margin:0;padding:0;border:0;min-width:0}
.lform legend{padding:0;margin-bottom:10px;font-size:16px;font-weight:700;color:var(--text)}
.lfields{display:grid;grid-template-columns:1.15fr 1fr auto;gap:8px;padding:7px;border-radius:17px;border:1px solid #48635f;background:#111f2c;box-shadow:0 0 0 5px #56e6c008,0 14px 38px #0209123d}
.lfields:focus-within{border-color:var(--mint)}
.lfields select{appearance:none;-webkit-appearance:none;min-width:0;width:100%;height:54px;padding:0 38px 0 17px;border:1px solid var(--line);border-radius:11px;background:#182537 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23a5b6cd' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") right 12px center/18px no-repeat;color:var(--text);font:650 17px/1.2 var(--font);letter-spacing:inherit;cursor:pointer;touch-action:manipulation}
.lfields select:hover{border-color:#63809e}
.lfields select:focus-visible{outline:3px solid var(--mint-light);outline-offset:2px}
.lfields option{background:#182537;color:var(--text)}
.lfields .btn{min-height:54px;padding-inline:24px;font-size:16px}
.learned{padding:27px 28px 24px;background:linear-gradient(140deg,#142031,#101a29)}
.learned figcaption{font-size:clamp(23px,2.2vw,29px);line-height:1.38;font-weight:760;letter-spacing:-.045em;text-wrap:balance;outline:none}
.learned.good figcaption{color:var(--mint-light)}
.learned.wait figcaption{color:var(--amber)}
.lchart{--name:84px;position:relative;margin-top:20px}
.lflag-row{position:relative;height:35px;margin-left:var(--name)}
.lflag{position:absolute;bottom:7px;padding:3px 9px;border-radius:7px;background:var(--text);color:#0b111c;font-size:13px;font-weight:700;line-height:1.5;white-space:nowrap;transform:translateX(-50%)}
.lflag.start{transform:none;border-bottom-left-radius:0}
.lflag.end{transform:translateX(-100%);border-bottom-right-radius:0}
.lanes{position:relative;display:grid;gap:19px}
.lchart[data-line] .lanes::before{content:"";position:absolute;z-index:1;top:-8px;bottom:-6px;left:calc(var(--name) + (100% - var(--name)) * var(--x) - 1px);width:2px;background:var(--text)}
.lanes li{display:grid;grid-template-columns:var(--name) minmax(0,1fr)}
.lname{font-size:16px;font-weight:700;line-height:26px}
.lbar{position:relative;display:block;height:26px;border-radius:6px;overflow:hidden;border:1px solid #33465f;background:repeating-linear-gradient(135deg,#101a28 0 6px,#1d2b3f 6px 8px)}
.lbar i{position:absolute;top:0;bottom:0;left:0}
.lbar .knew,.llegend .knew{background:#4a6486}
.lchart[data-line] .lbar .knew,.lchart[data-line] + .llegend .knew{background:#334761}
.lbar .mine,.llegend .mine{background:linear-gradient(90deg,#2fa78f,var(--mint))}
.ltext{position:relative;z-index:2;display:flex;flex-wrap:wrap;align-items:center;gap:5px 10px;width:fit-content;max-width:100%;margin-top:8px;padding-right:8px;background:#121d2d;font-size:14px;line-height:1.55;color:var(--muted)}
.ltext b{font-weight:650;color:var(--soft)}
.ltag{display:inline-flex;align-items:center;gap:5px;font-size:15px;font-weight:700;line-height:1.5;white-space:nowrap}
.ltag .ico{width:17px;height:17px;stroke-width:2.4}
.ltag.yes{color:var(--mint)}.ltag.short{color:var(--amber)}.ltag.no{color:var(--coral)}
.lticks{position:relative;height:24px;margin:13px 0 0 var(--name);font:500 13px/1.4 var(--numbers);color:var(--muted)}
.lticks span{position:absolute;top:4px;white-space:nowrap}
.lticks span::before{content:"";position:absolute;left:0;top:-7px;height:6px;border-left:1px solid #4a5f7b}
.lticks .end{right:0;font-family:var(--font);font-weight:650;color:var(--soft)}
.lticks .end::before{left:auto;right:0}
.llegend{display:flex;flex-wrap:wrap;gap:5px 17px;margin-top:13px;font-size:13px;color:var(--muted)}
.llegend span{display:inline-flex;align-items:center;gap:7px}
.llegend i{width:17px;height:11px;border-radius:3px}
.llegend .gap{border:1px solid #33465f;background:repeating-linear-gradient(135deg,#101a28 0 3px,#2a3c54 3px 5px)}
.learned .test-insight{margin-top:17px}
.learned.wait .test-insight .ico{color:var(--amber)}
@media(max-width:980px){.lform{max-width:none}}
@media(max-width:560px){
.lfields{grid-template-columns:1fr 1fr}
.lfields .btn{grid-column:1/-1;min-height:52px}
.learned{padding:22px 17px 19px}
.lchart{--name:70px}
.lname{font-size:15px}
}
@media(prefers-reduced-motion:no-preference){
.learned[data-fresh] .lbar .mine{animation:lgrow .55s cubic-bezier(.2,.7,.2,1) both;transform-origin:left}
@keyframes lgrow{from{transform:scaleX(0)}}
}
`;

// AI 학습 시점 확인 /makers/learned 에만 쓰는 모양
export const CSS_LEARNED = String.raw`
.ph.split.ltop{align-items:start}
.ltop > div:first-child{padding-top:14px}
.lexamples{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:20px;font-size:14px;color:var(--muted)}
.lexamples > span{margin-right:4px}
.lexamples a[aria-current]{border-color:var(--mint);color:var(--mint-light);background:var(--mint-bg)}
.lsteps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.lstep{display:flex;flex-direction:column;align-items:flex-start;padding:24px 25px 25px;border:1px solid var(--line);border-radius:var(--radius);background:var(--panel)}
.lstep.here{border-color:var(--mint);background:linear-gradient(150deg,#132e30,#11232b 75%)}
.lwhen{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;min-height:29px;font-size:15px;font-weight:700;color:var(--mint)}
.lstep h3{margin-top:9px;font-size:21px}
.lstep h3 + p{margin:9px 0 21px;color:var(--soft)}
.lstep .btn{margin-top:auto}
.trio.plain > div{display:flex;flex-direction:column;align-items:flex-start}
.trio.plain > div + div::before{display:none}
.lreason{margin:9px 0 18px;color:var(--soft)}
.trio.plain .text-link{margin-top:auto}
.ltable{width:100%;border-collapse:collapse;text-align:left}
.ltable th,.ltable td{padding:12px 22px;border-top:1px solid var(--line);vertical-align:top;font-size:16px;font-weight:450}
.ltable thead th{padding-block:17px 14px;border-top:0;font-size:15px;font-weight:650;color:var(--muted);white-space:nowrap}
.ltable tbody th{font-weight:600}
.ltable .inline-link{display:inline-block;padding-block:3px}
.ltable td{color:var(--soft);padding-top:15px}
.ltable td small{display:block;margin-top:1px;font-size:13px;color:var(--muted)}
.lmakers{display:grid;gap:12px}
.lmaker{overflow:hidden}
.lmaker > summary{min-height:74px;padding:13px 24px 13px 22px}
.lmaker > summary b{display:block;font-size:19px;font-weight:750;color:var(--text)}
.lmaker > summary small{display:block;margin-top:1px;font-size:14px;font-weight:500;color:var(--muted)}
.lmaker[open] > summary{border-bottom:1px solid var(--line)}
.lnote{max-width:78ch;margin-top:13px;font-size:14px;line-height:1.7;color:var(--muted)}
@media(max-width:980px){.lsteps{grid-template-columns:1fr}}
@media(max-width:560px){
.lstep{padding:21px 19px}
.lmaker > summary{padding-inline:17px 18px}
.ltable,.ltable tbody{display:block}
.ltable thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.ltable tbody tr{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:1px 12px;padding:13px 17px 14px;border-top:1px solid var(--line)}
.ltable tbody tr:first-child{border-top:0}
.ltable tbody th,.ltable tbody td{display:block;padding:0;border:0;font-size:15px}
.ltable tbody th{font-size:16px}
.ltable tbody tr > :first-child:nth-last-child(3){grid-column:1/-1}
.ltable td:nth-child(4){grid-area:1/2;align-self:center}
.ltable td[data-label]::before{content:attr(data-label);display:block;font-size:13px;color:var(--muted)}
.ltable .ltag{font-size:14px}
}
`;

// 무료 점검 결과의 「AI 학습」 세 줄(learned-part.ts)
export const CSS_LEARNED_CHECK = String.raw`
.trio-cards .wide{grid-column:1/-1}
.lq{margin:0;padding:0;list-style:none}
.lq > li{display:grid;grid-template-columns:34px minmax(0,1fr);gap:0 17px;padding:28px 30px 30px}
.lq > li + li{border-top:1px solid var(--line)}
.lq h3{font-size:21px;line-height:1.55}
.lq .say-p{margin-top:5px;max-width:66ch;color:var(--soft)}
.lq .nt-jump{margin-top:10px}
.lq-wide{grid-column:2}
.lq .lform{margin-top:20px}
.lq .learned{margin-top:24px;max-width:700px}
.lq .text-link{margin-top:16px}
.lq .acts{margin-top:18px}
.lq .acts .text-link{margin-top:0}
.lq .btn[aria-busy]{opacity:.65;cursor:progress}
@media(max-width:700px){
.lq > li{grid-template-columns:30px minmax(0,1fr);gap:0 12px;padding:22px 18px 24px}
.lq > li > .mark{width:30px;height:30px}
.lq h3{font-size:19px}
.lq-wide{grid-column:1/-1}
}
`;
