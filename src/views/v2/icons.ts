// 새 디자인에서 쓰는 아이콘(24×24 선 그림). 페이지에 실제로 쓴 것만 골라 넣는다
const ICONS: Record<string, string> = {
  alert: "<circle cx=\"12\" cy=\"12\" r=\"9.5\"/> <path d=\"M12 7v6m0 3v.2\"/>",
  bell: "<path d=\"M5 10a7 7 0 0 1 14 0c0 5 2 6 2 7H3c0-1 2-2 2-7Zm5 10a2.5 2.5 0 0 0 4 0\"/>",
  blank: "<circle cx=\"12\" cy=\"12\" r=\"9.5\"/> <path d=\"M8 12h8\"/>",
  bubble: "<path d=\"M4 17a3 3 0 0 1-1-2V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H9l-5 3zM7 8h10M7 12h6\"/>",
  chart: "<path d=\"M3 3v18h18M7 16v-4m5 4V6m5 10V9\"/>",
  chat: "<path d=\"M6 19H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-8l-5 3z\"/> <path d=\"M7 9h10M7 13h6\"/>",
  check: "<path d=\"m5 12 4.5 4.5L19 7\"/>",
  chevron: "<path d=\"m9 5 7 7-7 7\"/>",
  clock: "<circle cx=\"12\" cy=\"12\" r=\"9.5\"/> <path d=\"M12 6v6l4 2.5\"/>",
  close: "<path d=\"m6 6 12 12M18 6 6 18\"/>",
  code: "<path d=\"m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16\"/>",
  copy: "<rect x=\"8\" y=\"8\" width=\"13\" height=\"13\" rx=\"3\"/> <path d=\"M15 5V4a2 2 0 0 0-2-2H5a3 3 0 0 0-3 3v8a2 2 0 0 0 2 2h1\"/>",
  done: "<circle cx=\"12\" cy=\"12\" r=\"9.5\"/> <path d=\"m7 12 3.5 3.5L17 9\"/>",
  down: "<path d=\"M12 4v16m-6-6 6 6 6-6\"/>",
  download: "<path d=\"M12 3v11m-4-4 4 4 4-4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4\"/>",
  edit: "<path d=\"M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8\"/> <path d=\"m16 4 4 4m-11 7 1-4L18 3a2 2 0 0 1 3 3l-8 8z\"/>",
  external: "<path d=\"M14 4h6v6m0-6-9 9M11 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5\"/>",
  eye: "<path d=\"M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z\"/> <circle cx=\"12\" cy=\"12\" r=\"3\"/>",
  file: "<path d=\"M5 4a2 2 0 0 1 2-2h7l5 5v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM14 2v6h5M8.5 12h7M8.5 16h5\"/>",
  flag: "<path d=\"M5 21V4m0 1c5-5 9 5 15 0v10c-6 5-10-5-15 0\"/>",
  globe: "<circle cx=\"12\" cy=\"12\" r=\"9.5\"/> <ellipse cx=\"12\" cy=\"12\" rx=\"4.2\" ry=\"9.5\"/> <path d=\"M2.5 12h19M4.2 6.6c4.9 1.5 10.7 1.5 15.6 0M4.2 17.4c4.9-1.5 10.7-1.5 15.6 0\"/>",
  info: "<circle cx=\"12\" cy=\"12\" r=\"9.5\"/> <path d=\"M12 11v5m0-9v.2\"/>",
  link: "<path d=\"m10 14 4-4M8 16l-1 1a3.5 3.5 0 0 0 5 5l4-4a3.5 3.5 0 0 0 0-5M16 8l1-1a3.5 3.5 0 0 0-5-5L8 6a3.5 3.5 0 0 0 0 5\" transform=\"rotate(90 12 12)\"/>",
  list: "<path d=\"m3 6 1.5 1.5L7 4M10 6h11M3 12l1.5 1.5L7 10M10 12h11M3 18l1.5 1.5L7 16M10 18h11\"/>",
  lock: "<rect x=\"4.5\" y=\"10\" width=\"15\" height=\"11\" rx=\"2.5\"/> <path d=\"M8 10V7a4 4 0 0 1 8 0v3M12 14v3\"/>",
  mail: "<rect x=\"2\" y=\"4\" width=\"20\" height=\"16\" rx=\"3\"/> <path d=\"m3 6 9 7 9-7\"/>",
  menu: "<path d=\"M4 6h16M4 12h16M4 18h16\"/>",
  page: "<rect x=\"2\" y=\"3\" width=\"20\" height=\"18\" rx=\"3\"/> <path d=\"M2 8h20M6 5.5h.1m3 0h.1M6 12h12M6 16h7\"/>",
  refund: "<path d=\"M4 7h11a6 6 0 1 1 0 12H9M4 7l4-4M4 7l4 4\"/>",
  repeat: "<path d=\"M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5M4 14a8 8 0 0 0 14 4l3-3m0 5v-5h-5\"/>",
  report: "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"3\"/> <path d=\"M7 16v-3M12 16V8M17 16v-6\"/>",
  right: "<path d=\"M4 12h15m-6-6 6 6-6 6\"/>",
  robot: "<rect x=\"4\" y=\"7\" width=\"16\" height=\"13\" rx=\"4\"/> <path d=\"M12 7V3m-2 0h4M2 11v5m20-5v5M8 12v1m8-1v1m-6 4h4\"/>",
  ruler: "<path d=\"m3 15 12-12 6 6-12 12zM12 6l3 3M9 9l2 2M6 12l3 3\"/>",
  search: "<circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/> <path d=\"m15.5 15.5 5 5\"/>",
  shield: "<path d=\"m12 2 8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5z\"/> <path d=\"m8 12 3 3 5-6\"/>",
  site: "<rect x=\"2.5\" y=\"4\" width=\"19\" height=\"16\" rx=\"3\"/> <path d=\"M3 9h18M6 6.5h.1M9 6.5h.1M8 14l2.5 2.5L16 12\"/>",
  table: "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/> <path d=\"M3 10h18M3 15h18M10 10v10\"/>",
  up: "<path d=\"M12 20V4m-6 6 6-6 6 6\"/>",
};

/** 페이지 글을 훑어 쓰인 아이콘만 담는다. 나중에 스크립트가 넣는 것은 data-icons="close info"로 미리 알린다. 없는 이름을 쓰면 시험에서 걸리게 오류를 낸다 */
export function sprite(page: string): string {
  const used = [...new Set([...[...page.matchAll(/href="#i-([a-z]+)"/g)].map((m) => m[1]!), ...[...page.matchAll(/data-icons="([a-z ]+)"/g)].flatMap((m) => m[1]!.split(" "))])].sort();
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">${used
    .map((n) => {
      const d = ICONS[n];
      if (!d) throw new Error(`icon ${n}`);
      return `<symbol id="i-${n}" viewBox="0 0 24 24">${d}</symbol>`;
    })
    .join("")}</svg>`;
}
