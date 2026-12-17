import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { badgeSvg } from "../src/views/badge";
import { BRAND_MARK, CHECK, MONO, REST, TILE, markDark, markFull } from "../src/views/brand";
import { SHEETS } from "../src/views/v2/layout";

const read = (f: string) => readFileSync(f, "utf8");
const shapes = (svg: string) => [...svg.matchAll(/ d=['"]([^'"]+)['"]/g)].map((m) => m[1]);
const fills = (svg: string) => [...svg.matchAll(/ fill=['"]([^'"]+)['"]/g)].map((m) => m[1]);

describe("확정 심볼 E안(12/16 대표 결정)", () => {
  it("코드의 모양과 색이 원본 파일과 똑같다", () => {
    const full = read("design/brand/Squares-Next-E.svg"), head = read("design/brand/Squares-Next-E-header.svg");
    expect([TILE, REST, CHECK]).toEqual(shapes(full));
    expect(fills(markFull)).toEqual(fills(full));
    expect(shapes(markDark)).toEqual(shapes(head));
    expect(fills(markDark)).toEqual(fills(head));
    expect([MONO]).toEqual(shapes(read("design/brand/Squares-Next-E-mono.svg")));
    expect(shapes(BRAND_MARK)).toEqual([TILE, REST, CHECK]);
  });

  it("아이콘 파일이 원본에서 나왔고 예전 MI 아이콘은 남지 않았다", () => {
    expect(read("public/favicon.svg")).toBe(read("design/brand/Squares-Next-E-16.svg"));
    expect(readFileSync("public/icon-512.png").equals(readFileSync("design/brand/Squares-Next-E.png"))).toBe(true);
    const ico = readFileSync("public/favicon.ico");
    expect([0, 1, 2].map((i) => ico[6 + 16 * i])).toEqual([16, 32, 48]);
    expect(existsSync("public/apple-touch-icon.png") && existsSync("public/og.png")).toBe(true);
  });

  it("배지에 새 심볼이 있고 예전 분홍이 없다", () => {
    for (const theme of ["light", "dark"] as const) {
      expect(badgeSvg("verified", "card", theme)).toContain(CHECK);
      expect(badgeSvg("listed", "card", theme)).toContain(MONO);
    }
    for (const style of ["card", "flat"] as const) for (const theme of ["light", "dark"] as const) expect(badgeSvg("verified", style, theme)).not.toContain("#e0115f");
  });
  it("머리글 심볼의 이름이 다른 화면의 모양과 겹치지 않아 어느 페이지에서나 같은 크기다", () => {
    const cls = BRAND_MARK.match(/class="([^"]+)"/)![1]!;
    for (const [name, css] of Object.entries(SHEETS)) {
      const all = css.match(new RegExp(`\\.${cls}(?![\\w-])`, "g")) ?? [];
      const scoped = css.match(new RegExp(`\\.brand \\.${cls}(?![\\w-])`, "g")) ?? [];
      expect(all.length, name).toBe(scoped.length);
      if (name !== "site") expect(scoped.length, name).toBeGreaterThan(0);
    }
  });
});
