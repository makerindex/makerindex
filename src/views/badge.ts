import { MINT, MINT_DEEP, MONO, NAVY, WHITE, markDark, markFull } from "./brand";

// 주인 확인 배지 그림(12/10 대표 확정, 시안 design/mockup-v1/Badge.dc.html. 12/16 심볼 E안과 새 브랜드 색으로 바꿈)
// 만든 사람이 자기 사이트·README에 붙인다. 매번 지금 상태로 그려서, 주인 확인이 풀리거나 보관되면 체크가 저절로 빠진다.
// 그림에는 도구 이름 같은 남이 쓴 글을 넣지 않는다(고정 글자만).

export type BadgeState = "verified" | "listed" | "none";
export type BadgeStyle = "card" | "flat";
export type BadgeTheme = "light" | "dark";
/** 무엇으로 확인했나: 사이트(확인 파일·메타 태그·DNS)면 owner, GitHub 저장소면 repo(저장소만 증명하므로 「Repo verified」) */
export type BadgeBy = "owner" | "repo";
export const badgeByOf = (verifyMethod: string | null | undefined): BadgeBy => (verifyMethod === "github_repo" ? "repo" : "owner");

// 심볼은 확정 E안(brand.ts): 밝은 배지는 남색 바탕이 있는 기본형, 어두운 배지는 바탕 없는 것, 목록에만 있는 상태는 회색 한 색
const mark = (inner: string, at: number, size: number) => `<g transform="translate(${at} ${at}) scale(${size / 64})">${inner}</g>`;
const grayMark = (fill: string) => mark(`<path fill="${fill}" fill-rule="evenodd" d="${MONO}"/>`, 9, 26);

const svg = (w: number, h: number, label: string, inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}"><title>${label}</title>${inner}</svg>`;

/** 둘째 줄의 MakerIndex™. index를 주면 확정 글자처럼 두 색으로 */
const word = (ink: string, index = ink) =>
  `<g font-family="Inter,Segoe UI,Arial,sans-serif"><text x="42" y="33" font-size="14" font-weight="800" fill="${ink}" textLength="84" lengthAdjust="spacingAndGlyphs">Maker<tspan fill="${index}">Index</tspan></text><text x="127.5" y="28.5" font-size="8" font-weight="600" fill="${index}">™</text></g>`;
const small = (text: string, fill: string) => `<text x="42" y="18" font-family="Segoe UI,Arial,sans-serif" font-size="10" fill="${fill}">${text}</text>`;

export function badgeSvg(state: BadgeState, style: BadgeStyle = "card", theme: BadgeTheme = "light", by: BadgeBy = "owner"): string {
  const repo = by === "repo";
  if (state === "none") return svg(1, 1, "", "");
  const dark = theme === "dark";
  if (style === "flat") {
    if (state === "verified") {
      return svg(188, 20, repo ? "MakerIndex: repo verified" : "MakerIndex: owner verified",
        `<rect width="88" height="20" rx="3" fill="${NAVY}"/><rect x="84" width="104" height="20" rx="3" fill="${MINT}"/><rect x="84" width="6" height="20" fill="${MINT}"/>` +
          `<g font-family="Verdana,DejaVu Sans,Arial,sans-serif" font-size="11"><text x="8" y="14" fill="${WHITE}" textLength="62" lengthAdjust="spacingAndGlyphs">Maker<tspan fill="${MINT}">Index</tspan></text><text x="71" y="9" font-size="6.5" font-weight="700" fill="${MINT}">™</text><text x="94" y="14" fill="${NAVY}" textLength="${repo ? 80 : 86}" lengthAdjust="spacingAndGlyphs">${repo ? "repo verified" : "owner verified"}</text></g>`);
    }
    return svg(148, 20, "MakerIndex: listed",
      `<rect width="88" height="20" rx="3" fill="#475569"/><rect x="84" width="64" height="20" rx="3" fill="#94a3b8"/><rect x="84" width="6" height="20" fill="#94a3b8"/>` +
        `<g font-family="Verdana,DejaVu Sans,Arial,sans-serif" font-size="11"><text x="8" y="14" fill="#ffffff" textLength="62" lengthAdjust="spacingAndGlyphs">MakerIndex</text><text x="71" y="9" font-size="6.5" font-weight="700" fill="#ffffff">™</text><text x="94" y="14" fill="#0f172a" textLength="36" lengthAdjust="spacingAndGlyphs">listed</text></g>`);
  }
  const card = (bg: string, line: string) => `<rect x="0.5" y="0.5" width="211" height="43" rx="8" fill="${bg}" stroke="${line}"/>`;
  if (state === "verified") {
    const inner = dark
      ? card(NAVY, "#2b3b52") + mark(markDark, 6, 32) + small(repo ? "Repo verified on" : "Owner verified on", "#aab8cd") + word(WHITE, MINT)
      : card("#ffffff", "#c3ccdf") + mark(markFull, 9, 26) + small(repo ? "Repo verified on" : "Owner verified on", "#475569") + word(NAVY, MINT_DEEP);
    const [dot, tick] = dark ? [MINT, NAVY] : [MINT_DEEP, "#ffffff"];
    return svg(212, 44, repo ? "Repo verified on MakerIndex" : "Owner verified on MakerIndex", `${inner}<circle cx="190" cy="22" r="9" fill="${dot}"/><path d="M185.5 22.2l3 3 5.5-5.7" fill="none" stroke="${tick}" stroke-width="2"/>`);
  }
  const [bg, line, ink, g] = dark ? ["#1f2937", "#374151", "#9ca3af", "#6b7280"] : ["#ffffff", "#dbe1ee", "#475569", "#94a3b8"];
  return svg(212, 44, "Listed on MakerIndex", card(bg, line) + grayMark(g) + small("Listed on", ink) + word(ink));
}

/** 주인 화면·AI 안내서가 같이 쓰는 붙여 넣을 코드 */
export function badgeCodes(baseUrl: string, slug: string, by: BadgeBy = "owner") {
  const s = encodeURIComponent(slug);
  const alt = by === "repo" ? "Repo verified on MakerIndex" : "Owner verified on MakerIndex";
  const flat = by === "repo" ? "MakerIndex: repo verified" : "MakerIndex: owner verified";
  const page = `${baseUrl}/tools/${s}?ref=badge`;
  const img = `${baseUrl}/badge/${s}.svg`;
  return {
    html: `<a href="${page}"><img src="${img}" alt="${alt}" width="212" height="44"></a>`,
    htmlDark: `<a href="${page}"><img src="${img}?theme=dark" alt="${alt}" width="212" height="44"></a>`,
    markdown: `[![${flat}](${img}?style=flat)](${page})`,
  };
}
