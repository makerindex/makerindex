// 새 디자인(12/15 확정) 모양: 아직 예전 모양인 페이지에 얹는 새 상단·하단. 바탕은 design/mockup-v1/New*.html 과 design/mockup-v2/kit.css
export const CSS_CHROME = String.raw`
.v2c{color: var(--text); color-scheme: dark; --bg: #0b111c; --panel: #111b29; --panel-deep: #0e1724; --raised: #182537; --line: #2b3a50; --line-bright: #40536d; --text: #f1f5fc; --soft: #c5d1e1; --muted: #a5b6cd; --mint: #56e6c0; --mint-light: #9bf4d9; --mint-bg: #12332f; --mint-line: #286858; --amber: #ffca82; --amber-bg: #35291f; --coral: #ff9ba5; --violet: #b7acff; --blue: #8ba9de; --other: #8096b7; --track: #233248; --ink: #06251e; --radius: 20px; --small-radius: 12px; --font: "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif; --numbers: Inter, "Segoe UI", Arial, var(--font);}
.v2c,.v2c *{box-sizing: border-box;}
.v2c a{color: inherit; text-decoration: none;}
.v2c a{-webkit-tap-highlight-color: transparent;}
.v2c a{touch-action: manipulation;}
.v2c .wrap{width: min(1160px, calc(100% - 96px)); margin-inline: auto;}
.v2c .ico{width: 19px; height: 19px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round;}
.v2c .btn{display: inline-flex; justify-content: center; align-items: center; gap: 9px; min-height: 46px; padding: 10px 19px; font-size: 15px; font-weight: 650; line-height: 1.45; border-radius: 11px; border: 1px solid var(--line-bright); background: var(--raised); color: var(--text); transition: background-color .15s, border-color .15s, color .15s;}
.v2c .btn:hover{background: #23354b; border-color: #63809e;}
.v2c .btn.primary{background: var(--mint); border-color: var(--mint); color: var(--ink); font-weight: 750;}
.v2c .btn.primary:hover{background: var(--mint-light); border-color: var(--mint-light);}
.v2c .btn.pill{border-radius: 40px; padding-inline: 22px;}
.v2c .btn.small{min-height: 44px; padding: 9px 15px; font-size: 14px;}
.v2c details > summary:not(.menu-trigger)::after{content: ""; flex: 0 0 8px; width: 8px; height: 8px; border-right: 1.8px solid currentColor; border-bottom: 1.8px solid currentColor; transform: rotate(45deg); margin: 0 4px 4px 0;}
.v2c details[open] > summary:not(.menu-trigger)::after{transform: rotate(225deg); margin-top: 8px;}
.v2c .top{position: sticky; top: 0; z-index: 30; background: rgba(11,17,28,.97); border-bottom: 1px solid #233044; -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);}
.v2c .top-inner{display: flex; align-items: center; gap: 26px; min-height: 68px;}
.v2c .brand-area{display: flex; align-items: center; gap: 13px; flex-shrink: 0;}
.v2c .brand{display: inline-flex; align-items: center; min-height: 44px; font-family: Inter, "Segoe UI", Arial, sans-serif; font-size: 23px; font-weight: 800; letter-spacing: -1.15px; line-height: 1; white-space: nowrap;}
.v2c .brand span{color: var(--mint);}
.v2c .main-menu{display: flex; align-items: center; gap: 27px; margin-left: 14px;}
.v2c .main-menu a,.v2c .top-login{display: inline-flex; align-items: center; min-height: 44px; font-size: 15px; font-weight: 550; color: var(--soft); white-space: nowrap;}
.v2c .main-menu a:hover,.v2c .top-login:hover{color: var(--mint);}
.v2c .top-end{display: flex; align-items: center; gap: 20px; margin-left: auto;}
.v2c .top-end .btn{min-height: 44px;}
.v2c .phone-menu{display: none; margin-left: auto;}
.v2c details > summary{list-style: none; display: flex; align-items: center; color: var(--soft); cursor: pointer;}
.v2c details > summary::-webkit-details-marker{display: none;}
.v2c a:focus-visible,.v2c summary:focus-visible{outline: 3px solid var(--mint-light); outline-offset: 5px; border-radius: 6px;}
.v2c .menu-trigger{width: 46px; height: 46px; justify-content: center; border: 1px solid var(--line); background: var(--panel); border-radius: 11px;}
.v2c .menu-trigger .ico{width: 23px; height: 23px;}
.v2c .phone-links{position: absolute; top: 100%; right: 0; left: 0; padding: 12px 22px 22px; background: var(--panel); border-bottom: 1px solid var(--line); box-shadow: 0 22px 40px #0006; max-height: calc(100dvh - 64px); overflow: auto;}
.v2c .phone-links a:not(.btn){display: flex; align-items: center; min-height: 50px; font-weight: 600; border-bottom: 1px solid var(--line);}
.v2c .phone-links .btn{margin-top: 17px; width: 100%;}
.v2c .footer{margin-top: 83px; background: #090f19; border-top: 1px solid var(--line);}
.v2c .footer-grid{display: grid; grid-template-columns: 1.45fr repeat(4,1fr); gap: 30px; padding: 46px 0 35px;}
.v2c .footer h3{font-size: 15px; margin-bottom: 12px; color: var(--text);}
.v2c .footer a:not(.brand){display: flex; align-items: center; min-height: 44px; font-size: 14px; color: var(--muted);}
.v2c .footer a:hover{color: var(--mint);}
.v2c .footer-brand p{margin-top: 12px; color: var(--muted); font-size: 14px;}
.v2c .footer-bottom{display: flex; align-items: center; justify-content: space-between; gap: 15px; flex-wrap: wrap; padding: 22px 0 30px; border-top: 1px solid var(--line); color: var(--muted); font-size: 14px;}
@media (max-width: 1120px){
.v2c .wrap{width: calc(100% - 64px);}
.v2c .top-inner{gap: 17px;}
.v2c .main-menu{gap: 19px; margin-left: 4px;}
.v2c .main-menu a,.v2c .top-login{font-size: 14px;}
.v2c .top-end{gap: 14px;}
}
@media (max-width: 980px){
.v2c .main-menu,.v2c .top-end{display: none;}
.v2c .phone-menu{display: block;}
.v2c .top-inner{min-height: 62px;}
.v2c .footer-grid{grid-template-columns: repeat(4,1fr);}
.v2c .footer-brand{grid-column: 1/-1;}
}
@media (max-width: 820px){
.v2c .wrap{width: calc(100% - 48px);}
}
@media (max-width: 720px){
.v2c .wrap{width: calc(100% - 40px);}
.v2c .footer{margin-top: 60px;}
.v2c .footer-grid{grid-template-columns: repeat(2,1fr); gap: 26px 24px; padding-top: 30px;}
}
@media (max-width: 500px){
.v2c .top-inner{min-height: 62px;}
.v2c .brand{font-size: 22px;}
.v2c .brand-area{gap: 10px;}
.v2c .footer-grid{gap: 22px 16px;}
}
@media (max-width: 360px){
.v2c .wrap{width: calc(100% - 32px);}
}
@media (prefers-reduced-motion: reduce){
.v2c,.v2c *{animation: none !important; transition: none !important; scroll-behavior: auto !important;}
}
.v2c .main-menu a[aria-current],.v2c .top-login[aria-current]{color: var(--mint-light); font-weight: 700; position: relative;}
.v2c .main-menu a[aria-current]::after{content: ""; position: absolute; left: 0; right: 0; bottom: 3px; height: 2px; border-radius: 2px; background: var(--mint);}
.v2c .phone-check{display: none;}
.v2c .subnav{background: #0d1522; border-bottom: 1px solid #1e2a3c;}
.v2c .subnav .wrap{display: flex; align-items: center; gap: 6px; padding-block: 8px; overflow-x: auto; scrollbar-width: none;}
.v2c .subnav .wrap::-webkit-scrollbar{display: none;}
.v2c .subnav a{display: inline-flex; align-items: center; min-height: 44px; padding: 7px 15px; border: 1px solid transparent; border-radius: 10px; color: var(--soft); font-size: 15px; font-weight: 600; white-space: nowrap; flex: none;}
.v2c .subnav a:hover{border-color: var(--line-bright); color: var(--text);}
.v2c .subnav a[aria-current]{background: var(--mint-bg); border-color: var(--mint-line); color: var(--mint-light);}
.v2c .subnav .out{margin-left: auto; color: var(--muted);}
.v2c .phone-links .two-links{display: grid; grid-template-columns: 1fr 1fr; gap: 0 18px; margin-top: 12px;}
.v2c .phone-links .two-links a{font-size: 15px; font-weight: 500; color: var(--soft);}
.v2c .footer-grid.wide{grid-template-columns: 1.3fr repeat(5, 1fr);}
.v2c .footer-brand p + p{margin-top: 4px;}
@media (max-width: 980px){
.v2c .phone-check{display: inline-flex; margin-left: auto;}
.v2c .phone-menu{margin-left: 0;}
.v2c .top-inner{gap: 12px;}
.v2c .footer-grid.wide{grid-template-columns: repeat(5, 1fr);}
}
@media (max-width: 720px){
.v2c .footer-grid.wide{grid-template-columns: repeat(2, 1fr);}
.v2c .subnav .wrap{width: 100%; padding-inline: 20px; -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 44px), #0003); mask-image: linear-gradient(90deg, #000 calc(100% - 44px), #0003);}
.v2c .subnav a{padding-inline: 12px; font-size: 14px;}
.v2c .subnav .out{margin-left: 0; margin-right: 30px;}
}
`;
