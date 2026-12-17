// 머리글·바닥글의 심볼과 ™. 비율은 확정 조합(design/brand/Squares-Next-E-preview.png)에서 쟀다: 보이는 심볼 = 글자 크기의 0.94배, 글자와의 사이 = 0.41배.
// 그림 둘레에 여백(64칸 중 8칸)이 있어서 왼쪽은 그만큼 당겨 본문 줄에 맞춘다.
// 클래스 이름은 brand-mark: 다른 화면의 둥근 표시(.mark, css/main.ts)와 겹치면 글자 크기 15px이 들어와 심볼이 작아진다(12/16 고침).
export const CSS_BRAND = `
/* 심볼 E안(12/16 확정) */
.brand .brand-mark{width:1.25em;height:1.25em;margin:0 .19em 0 -.156em;position:relative;top:.035em;flex:none;display:block}
.brand .brand-mark-tile{display:none}
/* 워드마크 끝 x 오른쪽 위의 작은 ™ (12/16 브랜드 방향) */
.brand .tm{font-size:.62em;font-weight:600;letter-spacing:0;line-height:1;vertical-align:top;position:relative;top:-.02em;margin-left:.1em}
/* 바닥글 맨 아래: 다른 회사 상표 안내(12/16 대표 확인) */
.footer-bottom .trademark-note{flex-basis:100%}
/* 좁은 폰: 심볼과 글자를 같은 비율로 함께 줄여 「무료 점검」이 두 줄이 되지 않게 */
.top .phone-check{white-space:nowrap}
@media (max-width:379px){
.top .brand{font-size:20px;letter-spacing:-.05em}
.top .top-inner{gap:8px}
.top .phone-check{padding-inline:13px}
}
@media (max-width:339px){
.top .brand{font-size:18px}
.top .phone-check{padding-inline:11px;font-size:14px}
}
`;
