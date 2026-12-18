// 시안에서 실제 사이트로 옮기며 더한 모양: 입력 오류, 신청 방법, 점검이 실제로 읽은 것, 영어 글자 간격, 실제 사업자 정보
export const CSS_EXTRA = String.raw`
/* 서비스 이름의 포인트(name-point.ts) */
.sv{color:#8fc7ff;font-weight:700}
h1 .sv,h2 .sv,h3 .sv,h4 .sv{font-weight:inherit}
@media print{.sv{color:#1c5ea8}}
.form-error{display:flex;align-items:flex-start;gap:8px;margin-top:12px;color:var(--coral);font-size:15px;font-weight:650}
.form-error .ico{flex:0 0 auto;margin-top:3px}
/* 휴대폰에서 무엇이 조금 넘쳐도 페이지가 옆으로 밀리지 않게(iPhone Safari는 입력칸 최소 너비가 더 큼) */
body{overflow-x:clip}
.ph > *{min-width:0}
.recheck form{margin:0}
:lang(en) .plan-price small,:lang(en) .future-price small{letter-spacing:0;margin-left:5px}
.footer-bottom.biz{font-size:13px;line-height:1.75}
.footer-bottom.biz a{text-decoration:underline;text-underline-offset:3px}
.footer-grid a{overflow-wrap:anywhere}
.paper h2 a:hover{color:var(--mint-light)}
.inline-link{text-decoration:underline;text-underline-offset:3px;color:var(--mint-light)}
.crumbs a:hover{color:var(--mint-light)}
figcaption.panel-title{font-weight:700}
.cards.one{grid-template-columns:1fr}
.cards.one .person p{max-width:62ch}
.photo.mono{font:750 22px/1 var(--font);color:var(--mint-light);background:linear-gradient(145deg,#1a4740,#142b36);border:1px solid var(--mint-line)}
.apply-steps{margin-top:22px}
.apply-steps .text-link{margin-top:6px}
.lens.read{grid-template-columns:1fr}
.lens.read .browser-body{display:grid;gap:9px}
.lens.read .sheet-block{justify-content:flex-start;align-items:flex-start;min-height:0;padding:11px 14px}
.lens.read .sheet-block p{margin:4px 0 0;font-size:15px;line-height:1.55;color:var(--text);overflow-wrap:anywhere}
.lens.read .sheet-block.blank .block-title{color:var(--amber)}
.lens.read .sheet-block.blank{gap:0}
.lens.read .sample{display:block;margin-top:2px;font-size:14px;color:var(--muted)}
.browser-top .address-text{min-width:0;margin-left:7px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:500 13px/1.4 var(--numbers);color:var(--muted)}
.meta .crumbs strong{overflow-wrap:anywhere}
.pass-list.facts b{display:block;font-weight:650;color:var(--text)}
.pass-list.facts small{display:block;margin-top:2px;font-size:14px;line-height:1.55;color:var(--muted);overflow-wrap:anywhere}
.pass-list .status.na{color:var(--muted);border-color:var(--line-bright);background:var(--raised)}
.rest-stack{display:grid;gap:16px;align-content:start;min-width:0}
.pad-note{padding-top:6px}
.extra-notes{margin-top:16px}
.prompt-box blockquote{overflow-wrap:anywhere}
.reason,.how,.fix-detail{overflow-wrap:anywhere}
:lang(en) body,body:lang(en){letter-spacing:-.011em;word-break:normal;overflow-wrap:break-word}
:lang(en) h1,:lang(en) h2{letter-spacing:-.035em}
:lang(en) h3,:lang(en) h4,:lang(en) figcaption,:lang(en) .panel-title{letter-spacing:-.022em}
`;
