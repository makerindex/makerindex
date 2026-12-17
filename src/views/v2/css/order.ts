// 조사 신청과 주문 화면에서만 더 쓰는 모양(views/v2/order.ts). 나머지는 시안에서 옮긴 main 묶음에 있다
export const CSS_ORDER = String.raw`
.wrap > .steps4{margin-bottom:20px}
.order-top .ph{padding-top:24px}
.order-top + .wrap .work{padding-top:6px}
.field .opt{font-weight:500;color:var(--muted)}
.field input[aria-invalid=true],.qline.bad{border-color:var(--amber)}
.field .form-error,.qline .form-error{margin:0;color:var(--amber)}
.form-error.box{margin:0 0 20px;padding:14px 17px;border:1px solid #604a34;border-radius:13px;background:var(--amber-bg);color:#f0ddc6;font-weight:600}
.form-error.box .ico{color:var(--amber)}
.form-error.box.fine-box{border-color:var(--mint-line);background:var(--mint-bg);color:var(--mint-light)}
.form-error.box.fine-box .ico{color:var(--mint)}
.form-error.box[hidden]{display:none}
.order-form .cf-turnstile{margin:22px 0 14px;min-height:65px}
.order-form .btn.full{margin-top:22px}
.order-form .cf-turnstile + .btn.full{margin-top:0}
.order-form .mini{margin-top:13px}
.qlines .qline{grid-template-columns:30px minmax(0,1fr)}
.qlines .qline .form-error{grid-column:2;padding-bottom:9px}
.q-acts{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
.pay-box .agree{margin-top:16px;cursor:pointer}
.pay-box .agree + .agree{margin-top:9px}
.pay-box .agree.light{border-color:transparent;background:none;padding-block:6px;font-size:15px;color:var(--muted)}
.pay-box .btn.full{margin-top:15px}
.pay-box .form-error.box{margin:15px 0 0}
.keep-link{margin-top:22px;padding:22px 25px}
.keep-link h3{font-size:18px}
.keep-link p{margin-top:5px;color:var(--muted);font-size:15px}
.keep-link .url-line{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:14px}
.keep-link code{flex:1 1 260px;min-width:0;padding:12px 15px;border:1px solid var(--line-bright);border-radius:11px;background:#0c1623;font-size:14px;overflow-wrap:anywhere}
.owner-ways{display:grid;gap:12px;margin-top:17px}
.owner-ways details{border:1px solid var(--line);border-radius:13px;background:#0d1826}
.owner-ways summary{min-height:52px;padding:11px 17px;font-size:16px;font-weight:650;color:var(--soft)}
.owner-ways details > div{padding:0 17px 17px}
.owner-ways .codebox{margin-top:8px}
.owner-ways .codebox pre{white-space:pre-wrap;overflow-wrap:anywhere}
.owner-ways .codebox pre code{padding:0;border:0;background:none}
.owner-form .agree{margin-top:15px;cursor:pointer}
.owner-form .btn{margin-top:15px}
.order-facts{padding:9px 26px}
.order-no{font-variant-numeric:tabular-nums;letter-spacing:0}
.now-steps .mark{font:700 15px/1 var(--numbers)}
@media (max-width:720px){
.keep-link{padding:22px 21px}
.keep-link .btn{width:100%}
.q-acts .btn,.owner-form .btn{width:100%}
.order-facts{padding:7px 18px}
}

/* 새 신청 흐름(12/17, 시안 design/mockup-order): 한 줄 배치, 상품 줄, 아래에 붙는 버튼 막대, 아래에서 올라오는 창 */
.one{max-width:640px;margin-inline:auto;display:grid;gap:18px;padding-bottom:8px}
.one > .form-error.box{margin:0}
.order-top .ph,.steps4.s3{max-width:640px;margin-inline:auto}
.steps4.s3{grid-template-columns:repeat(3,minmax(0,1fr))}
.order-form{display:grid;gap:24px}
.order-form .cf-turnstile{margin:0;min-height:65px}
.field small{display:block}
.lab{font-size:17px;font-weight:700}
.planrow{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 16px;border:1px solid var(--line-bright);border-radius:12px;background:#0c1623}
.planrow b{font-size:17px}
.planrow span{display:block;font-size:14px;color:var(--muted);line-height:1.5}
.planrow strong{font:750 20px var(--numbers);white-space:nowrap}
.linkbtn{display:inline-flex;align-items:center;min-height:44px;padding:6px 0;color:var(--mint-light);font-weight:650;font-size:15px;text-decoration:underline;text-underline-offset:3px;justify-self:start}
.pk2{grid-template-columns:minmax(0,1fr)}
.pk label{padding:16px 16px 14px}
.pk-h{display:flex;justify-content:space-between;align-items:center;gap:10px}
.pk .pp{margin-top:0;white-space:nowrap}
.pk .pp s.was{margin-left:6px;font-size:14px;font-weight:500;color:var(--muted)}
.pk-tag{display:block;margin-top:8px;font-size:15.5px;font-weight:650;line-height:1.5}
.pk-li{display:grid;gap:5px;margin-top:8px}
.pk-li > span{display:grid;grid-template-columns:18px minmax(0,1fr);gap:6px;font-size:14.5px;line-height:1.5;color:var(--soft)}
.pk-li .ico{width:16px;height:16px;margin-top:3px;color:var(--mint)}
.pk .pd{margin-top:8px;font-size:13.5px}
.pk-same{margin:12px 0 0}
.agree.slim{margin:0;padding:10px 14px;min-height:46px;align-items:center;font-size:15px}
.agree.bad{border-color:var(--amber)}
.agree a{color:var(--mint-light)}
.agree small{display:block;margin-top:4px;font-size:14px;color:var(--muted);line-height:1.55}
.mini.tight{margin-top:0}
.links{text-align:center}
.pay-by{display:flex;gap:8px;align-items:flex-start}
.pay-by .ico{flex:none;width:16px;height:16px;margin-top:4px}
.actbar{position:sticky;bottom:0;z-index:20;display:grid;gap:10px;margin:4px -14px 0;padding:14px 14px 16px;background:rgba(11,17,28,.97);border-top:1px solid var(--line);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.actbar .mini,.actbar .form-error{margin:0;text-align:center}
.actbar form{margin:0}
.ph-row{display:flex;justify-content:space-between;align-items:center;gap:10px}
.ph-row .btn{flex:none;white-space:nowrap}
.und{margin:10px 0 0}
.und div{display:flex;justify-content:space-between;gap:16px;padding:11px 0;border-top:1px solid var(--line)}
.und dt{color:var(--muted);font-size:15px;flex:none}
.und dd{margin:0;text-align:right;font-weight:650;overflow-wrap:anywhere}
.und dd small{display:block;margin-top:2px;font-weight:400;font-size:13.5px;color:var(--muted)}
.muted{color:var(--muted);font-weight:400}
.ql{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:8px}
.ql li{display:grid;grid-template-columns:24px minmax(0,1fr);gap:8px;padding:12px 14px;border:1px solid #33455d;border-radius:13px;background:#0d1826;line-height:1.55;overflow-wrap:anywhere}
.ql .n{font:700 14px/1.75 var(--numbers);color:var(--mint)}
.tag.nm{font-size:12px;padding:0 7px;margin-left:4px;vertical-align:1px}
.qmore{margin-top:10px}
.qmore > summary{list-style:none;display:inline-flex}
.qmore > summary::-webkit-details-marker{display:none}
.qmore[open] > summary{display:none}
.qmore .ql{margin-top:8px}
.askmore{display:grid;gap:4px;width:100%;margin-top:16px;padding:14px 16px;min-height:44px;border:1px dashed #40536d;border-radius:12px;background:#0c1623;color:inherit;text-decoration:none}
.askmore:hover{border-color:var(--mint)}
.askmore .am-t{font-weight:700}
.askmore .opt{font-weight:500;color:var(--muted)}
.askmore small{font-size:14px;color:var(--muted);line-height:1.55}
.launch{gap:8px}
.launch:hover{border-color:#40536d}
.launch > *{min-width:0}
.launch .pre{display:flex;gap:6px;align-items:center;color:var(--mint);font-size:14px}.launch .pre[hidden]{display:none}
.ym{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;min-width:0}
.ym select{min-height:48px;width:100%;min-width:0;padding:0 12px;border:1px solid var(--line-bright);border-radius:10px;background:#0b111c;color:inherit;font:inherit;font-size:16px}
.ym select:focus-visible{outline:2px solid var(--mint);outline-offset:2px}
.h2s{margin:10px 0 4px;font-size:22px;line-height:1.4}
.h2s .opt{font-size:15px;color:var(--muted);font-weight:500}
.sub{margin:0 0 12px;color:var(--muted);font-size:15px}
.opts{list-style:none;margin:0;padding:0}
.opts > li{display:grid;grid-template-columns:42px minmax(0,1fr);gap:14px;padding:20px;border-top:1px solid var(--line)}
.opts > li:first-child{border-top:0}
.opts h3{margin:0;font-size:18px;line-height:1.45}
.opts p{margin:4px 0 0;color:var(--muted);font-size:15px;line-height:1.6}
.opts form{margin:12px 0 0}
.opts .what-list{margin-top:12px}
.opts .what-list h4{margin:0;font-size:16px}
.sub-h{margin:20px 0 0;font-size:16px}
.more{border:1px dashed #40536d;border-radius:12px;background:#0c1623}
.more > summary{list-style:none;cursor:pointer;padding:14px 16px;min-height:44px;font-weight:700;display:grid;gap:4px}
.more > summary::-webkit-details-marker{display:none}
.more > summary .opt{font-weight:500;color:var(--muted)}
.more > summary small{font-weight:400;font-size:14px;color:var(--muted);line-height:1.55}
.more[open] > summary{border-bottom:1px solid var(--line)}
.up-card .btn{margin-top:14px}
.mk-now{display:flex;align-items:center;gap:12px;margin:0 0 6px;font-weight:650}
.spin{width:22px;height:22px;flex:none;border-radius:50%;border:2.5px solid var(--mint);border-top-color:transparent;animation:spin .8s linear infinite}
.mk{list-style:none;margin:0 0 14px;padding:0}
.mk li{display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--line);color:var(--soft)}
.mk .st{width:10px;height:10px;border-radius:50%;background:#40536d;flex:none;margin:0 9px}
@keyframes spin{to{transform:rotate(1turn)}}
.why{display:grid;grid-template-columns:42px minmax(0,1fr);gap:14px;align-items:start}
.why .panel-title{margin:0;font-size:18px;line-height:1.45}
.why p{margin:6px 0 0;color:var(--muted);font-size:15px;line-height:1.6}
.steps-run{list-style:none;margin:0;padding:0}
.steps-run li{display:grid;grid-template-columns:34px minmax(0,1fr);gap:14px;padding:18px 20px;border-top:1px solid var(--line)}
.steps-run li:first-child{border-top:0}
.steps-run h3{margin:0;font-size:17px;line-height:1.45}
.steps-run p{margin:3px 0 0;color:var(--muted);font-size:15px;line-height:1.6}
.steps-run .mark{font:700 15px/1 var(--numbers)}
.consent-card{border-color:#2f6f5f;background:linear-gradient(180deg,#0f2520 0%,var(--panel) 70%)}
.cc-top{display:flex;gap:10px;align-items:flex-start;margin:0 0 12px}
.cc-top .tag{flex:none}
.cc-top strong{font-size:17px;line-height:1.5}
.consent-card .agree{margin:0;cursor:pointer}
.consent-card form{margin:0}
.consent-card noscript .btn{margin-top:10px}
.cc-ok{display:flex;gap:8px;align-items:flex-start;margin:12px 0 0;color:var(--mint);font-size:15px;line-height:1.55}
.cc-ok .ico{flex:none;width:18px;height:18px;margin-top:3px}
.cc-ok a{color:var(--mint-light)}
.qls{display:grid;gap:8px;margin-top:14px}
.qls .qline{grid-template-columns:24px minmax(0,1fr)}
.qls .qline .form-error{grid-column:2}
dialog.sheet,dialog.modal{padding:0;border:1px solid var(--line-bright);background:var(--panel);color:var(--text);overflow:auto;max-width:100%}
dialog.sheet{width:min(560px,100%);max-height:88vh;margin:auto auto 0;border-bottom:0;border-radius:20px 20px 0 0;padding:10px 20px 24px}
dialog.sheet::before{content:"";display:block;width:44px;height:5px;border-radius:3px;background:#40536d;margin:0 auto 14px}
dialog.modal{width:min(420px,calc(100% - 32px));max-height:90vh;margin:auto;border-radius:18px;padding:24px 22px 20px}
dialog::backdrop{background:rgba(3,7,13,.66)}
dialog.sheet[open]{animation:up .22s ease-out}
dialog.modal[open]{animation:pop .16s ease-out}
@keyframes up{from{transform:translateY(40px);opacity:.4}}
@keyframes pop{from{transform:scale(.96);opacity:.5}}
.sh-x{position:absolute;top:8px;right:8px;width:44px;height:44px;display:grid;place-items:center;background:none;border:0;color:var(--muted);cursor:pointer}
.sh-title{margin:0 40px 6px 0;font-size:21px;line-height:1.42;font-weight:750}
.modal .sh-title{margin-right:0}
.sh-sub{margin:0 0 16px;color:var(--muted);font-size:15px;line-height:1.6}
.sh-sub.strong{color:var(--soft);font-size:16px}
.sh-fields{display:grid;gap:20px}
.sh-acts{display:grid;gap:10px;margin-top:22px}
.sh-acts.stick{position:sticky;bottom:-24px;margin:14px -20px -24px;padding:12px 20px 24px;background:var(--panel);border-top:1px solid var(--line)}
.sh-list{margin:0 0 6px;padding-left:20px;list-style:disc;display:grid;gap:8px;line-height:1.6}
.sh-list li::marker{color:var(--mint)}
.sh-list.doc{gap:12px}
.sh-list.doc b{display:block;color:var(--text)}
.doc-more{margin:14px 0 0}
@media (prefers-reduced-motion:reduce){dialog.sheet[open],dialog.modal[open]{animation:none}.spin{animation:none;border-style:dotted}}

/* 질문을 정하는 방법(할 일 65) */
.qhow{margin:2px 0 18px}
.qhow-h{font-weight:650;margin-bottom:9px}
.qhow-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.qway{border:1px solid var(--line);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:6px}
.qway p{color:var(--muted);font-size:14px;line-height:1.55;flex:1}
.qway .btn{width:100%;margin-top:4px}
@media (max-width:980px){.qhow-grid{grid-template-columns:1fr}}
`;
