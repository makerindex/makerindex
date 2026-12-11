// 주인 확인 배지 그림(12/10 대표 확정, 시안 design/mockup-v1/Badge.dc.html)
// 만든 사람이 자기 사이트·README에 붙인다. 매번 지금 상태로 그려서, 주인 확인이 풀리거나 보관되면 체크가 저절로 빠진다.
// 그림에는 도구 이름 같은 남이 쓴 글을 넣지 않는다(고정 글자만).

export type BadgeState = "verified" | "listed" | "none";
export type BadgeStyle = "card" | "flat";
export type BadgeTheme = "light" | "dark";

// 사이트 로고(아이콘 B: 네모 넷, 왼쪽 위만 분홍)와 같은 모양
const MARK = (first: string, rest: string) =>
  `<rect x="12" y="12" width="8.5" height="8.5" rx="1.8" fill="${first}"/><rect x="22.5" y="12" width="8.5" height="8.5" rx="1.8" fill="${rest}"/><rect x="12" y="22.5" width="8.5" height="8.5" rx="1.8" fill="${rest}"/><rect x="22.5" y="22.5" width="8.5" height="8.5" rx="1.8" fill="${rest}"/>`;

const svg = (w: number, h: number, label: string, inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}"><title>${label}</title>${inner}</svg>`;

export function badgeSvg(state: BadgeState, style: BadgeStyle = "card", theme: BadgeTheme = "light"): string {
  if (state === "none") return svg(1, 1, "", "");
  const dark = theme === "dark";
  if (style === "flat") {
    if (state === "verified") {
      return svg(178, 20, "MakerIndex: owner verified",
        `<rect width="78" height="20" rx="3" fill="#0b1f4b"/><rect x="74" width="104" height="20" rx="3" fill="#e0115f"/><rect x="74" width="6" height="20" fill="#e0115f"/>` +
          `<g font-family="Verdana,DejaVu Sans,Arial,sans-serif" font-size="11" fill="#ffffff"><text x="8" y="14" textLength="62" lengthAdjust="spacingAndGlyphs">MakerIndex</text><text x="84" y="14" textLength="86" lengthAdjust="spacingAndGlyphs">owner verified</text></g>`);
    }
    return svg(138, 20, "MakerIndex: listed",
      `<rect width="78" height="20" rx="3" fill="#475569"/><rect x="74" width="64" height="20" rx="3" fill="#94a3b8"/><rect x="74" width="6" height="20" fill="#94a3b8"/>` +
        `<g font-family="Verdana,DejaVu Sans,Arial,sans-serif" font-size="11"><text x="8" y="14" fill="#ffffff" textLength="62" lengthAdjust="spacingAndGlyphs">MakerIndex</text><text x="84" y="14" fill="#0f172a" textLength="36" lengthAdjust="spacingAndGlyphs">listed</text></g>`);
  }
  const font = `font-family="Red Hat Display,Segoe UI,Arial,sans-serif"`;
  if (state === "verified") {
    const [bg, line, ink, sub] = dark ? ["#0b1f4b", "#1c3266", "#ffffff", "#b9c4e0"] : ["#ffffff", "#c3ccdf", "#0b1f4b", "#475569"];
    return svg(212, 44, "Owner verified on MakerIndex",
      `<rect x="0.5" y="0.5" width="211" height="43" rx="8" fill="${bg}" stroke="${line}"/>${MARK("#e0115f", ink)}` +
        `<text x="42" y="19" ${font} font-size="10" fill="${sub}">Owner verified on</text><text x="42" y="33" ${font} font-size="14" font-weight="800" fill="${ink}" textLength="84" lengthAdjust="spacingAndGlyphs">MakerIndex</text>` +
        `<circle cx="190" cy="22" r="9" fill="#e0115f"/><path d="M185.5 22.2l3 3 5.5-5.7" fill="none" stroke="#ffffff" stroke-width="2"/>`);
  }
  const [bg, line, ink] = dark ? ["#1f2937", "#374151", "#9ca3af"] : ["#ffffff", "#dbe1ee", "#475569"];
  const g = dark ? "#6b7280" : "#94a3b8";
  return svg(212, 44, "Listed on MakerIndex",
    `<rect x="0.5" y="0.5" width="211" height="43" rx="8" fill="${bg}" stroke="${line}"/>${MARK(g, g)}` +
      `<text x="42" y="19" ${font} font-size="10" fill="${ink}">Listed on</text><text x="42" y="33" ${font} font-size="14" font-weight="800" fill="${ink}" textLength="84" lengthAdjust="spacingAndGlyphs">MakerIndex</text>`);
}

/** 주인 화면·AI 안내서가 같이 쓰는 붙여 넣을 코드 */
export function badgeCodes(baseUrl: string, slug: string) {
  const s = encodeURIComponent(slug);
  const page = `${baseUrl}/tools/${s}?ref=badge`;
  const img = `${baseUrl}/badge/${s}.svg`;
  return {
    html: `<a href="${page}"><img src="${img}" alt="Owner verified on MakerIndex" width="212" height="44"></a>`,
    htmlDark: `<a href="${page}"><img src="${img}?theme=dark" alt="Owner verified on MakerIndex" width="212" height="44"></a>`,
    markdown: `[![MakerIndex: owner verified](${img}?style=flat)](${page})`,
  };
}
