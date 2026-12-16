// 확정 심볼 E안 「사선의 반복」(12/16 대표 결정). 모양은 design/brand의 원본과 똑같아야 한다.
// 아이콘 파일(public/favicon.svg·favicon.ico·apple-touch-icon.png·icon-512.png·og.png)은 같은 원본에서 만들었다.

/** 네모 바탕 */
export const TILE =
  "M-0 14 C-0 6.268 6.268 0 14 -0 L50 -0 C57.732 -0 64 6.268 64 14 C64 14 64 14 64 14 L64 50 C64 57.732 57.732 64 50 64 L14 64 C6.268 64 0 57.732 -0 50 Z";
/** 흰 칸 세 개(왼쪽 위를 비스듬히 자름) */
export const REST =
  "M38 18 L44 12 L52 12 C54.2 12 56 13.8 56 16 L56 26 C56 28.2 54.2 30 52 30 L42 30 C39.8 30 38 28.2 38 26 ZM12 44 L18 38 L26 38 C28.2 38 30 39.8 30 42 L30 52 C30 54.2 28.2 56 26 56 L16 56 C13.8 56 12 54.2 12 52 ZM34 42 L42 34 L52 34 C54.2 34 56 35.8 56 38 L56 52 C56 54.2 54.2 56 52 56 L38 56 C35.8 56 34 54.2 34 52 Z";
/** 체크가 파인 민트 칸 */
export const CHECK =
  "M8 14 C8 10.686 10.686 8 14 8 L28 8 C29.7 8 30.9 8.4 32 9.4 L19.2 22.2 L15.3 18.3 C13.1 16.1 9.7 19.5 11.9 21.7 L17.5 27.3 C18.44 28.24 19.96 28.24 20.9 27.3 L34 14.2 L34 28 C34 31.314 31.314 34 28 34 L14 34 C10.686 34 8 31.314 8 28 Z";
/** 단색용: 바탕에서 네 칸을 파낸 한 덩어리 */
export const MONO = TILE + REST + CHECK;

export const NAVY = "#0b111c";
export const WHITE = "#f1f5fc";
export const MINT = "#56e6c0";
/** 흰 바탕의 글자에 쓰는 진한 민트 */
export const MINT_DEEP = "#00755c";

const p = (d: string, fill: string, cls = "") => `<path${cls ? ` class="${cls}"` : ""} fill="${fill}" fill-rule="evenodd" d="${d}"/>`;

/** 어두운 바탕에 놓는 심볼의 속 그림(바탕 없음) */
export const markDark = p(REST, WHITE) + p(CHECK, MINT);
/** 밝은 바탕에 놓는 심볼의 속 그림(남색 바탕이 있는 기본형) */
export const markFull = p(TILE, NAVY) + markDark;

/** 탭 아이콘 주소 뒤의 판 번호: 그림을 바꾸면 올린다(브라우저가 예전 아이콘을 붙잡지 않게) */
const V = "?v=e1";
export const ICON_LINKS = `<link rel="icon" href="/favicon.ico${V}" sizes="32x32">
<link rel="icon" href="/favicon.svg${V}" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png${V}">`;

/** 링크를 공유했을 때 나오는 그림(로고 그림 og.png) */
export function shareImage(baseUrl: string): string {
  return `<meta property="og:image" content="${baseUrl}/og.png${V}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="MakerIndex">
<meta name="twitter:card" content="summary_large_image">`;
}
