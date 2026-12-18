// 새 디자인 페이지에 함께 쓰는 검사: 제목·id·이름표, 남은 한국어, 스크립트, 링크
import { existsSync } from "node:fs";
import { expect } from "vitest";

export const ko = (p: string) => (p.startsWith("/?") || p === "/" ? p.replace("/", "/ko") : `/ko${p}`);
/** 영어 페이지에 있어도 되는 한국어: 언어 바꾸기, 운영자 이름의 한글 표기, 통신판매업 신고 번호 */
export const ALLOWED = /한국어|이진호|충북괴산/g;
export const visible = (h: string) => h.replace(/<(style|script)[\s\S]*?<\/\1>/g, "");

/** 큰 제목은 하나, 같은 id는 없고, 이름표가 가리키는 곳이 있고, 남은 시안 표시가 없다 */
export function checkShape(p: string, h: string) {
  expect(h.match(/<h1[ >]/g)?.length, p).toBe(1);
  const ids = [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  expect(ids.filter((x, i) => ids.indexOf(x) !== i), p).toEqual([]);
  expect(h, p).not.toMatch(/data-go|data-submit|href="#"|\?\?\?|undefined|NaN|\[object|⟦|«|§/);
  for (const m of h.matchAll(/aria-(?:labelledby|describedby|controls)="([^"]+)"/g)) for (const id of m[1]!.split(" ")) expect(ids, `${p} ${id}`).toContain(id);
  for (const m of h.matchAll(/<label[^>]* for="([^"]+)"/g)) expect(ids, `${p} ${m[1]}`).toContain(m[1]);
}

export function checkNoKorean(p: string, h: string) {
  expect(visible(h).replace(ALLOWED, "").match(/.{0,30}[가-힣]+.{0,30}/g), p).toBeNull();
}

/** 바깥 스크립트·끼워 넣은 스크립트가 없고, 검색 엔진용 자료는 읽을 수 있다 */
export function checkScripts(p: string, h: string, file = /src="\/static\/v2\.js/) {
  for (const m of h.matchAll(/<script([^>]*)>/g)) expect(m[1]!.includes('type="application/ld+json"') || file.test(m[1]!), `${p} ${m[1]}`).toBe(true);
  expect(h, p).not.toMatch(/<[a-z][^>]*\son[a-z]+="/);
  expect(h, p).not.toContain("<style");
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) expect(() => JSON.parse(m[1]!), p).not.toThrow();
}

/** 안쪽 링크는 모두 열리고, 페이지 안 이동 자리도 있고, 한국어 페이지는 한국어 페이지로 이어진다. allowEn: 일부러 영어 페이지로 보내는 링크 */
export async function checkLinks(pages: Map<string, string>, fetchApp: (path: string, init?: RequestInit) => Response | Promise<Response>, allowEn: string[] = []) {
  const seen = new Map<string, string>();
  const open = async (path: string) => {
    if (!seen.has(path)) {
      const res = await fetchApp(path, { headers: { cookie: "lang=en" } });
      seen.set(path, res.status === 200 ? await res.text() : `!${res.status}`);
    }
    return seen.get(path)!;
  };
  for (const [p, h] of pages) {
    for (const m of visible(h).matchAll(/(?:href|action)="([^"]+)"/g)) {
      const href = m[1]!.replace(/&amp;/g, "&");
      if (/^(https?:|mailto:|cursor:|vscode:)/.test(href) || href.startsWith("#i-") || href.includes("/static/") || /^\/(favicon|apple-touch-icon|auth\/|go\/|api\/|report$)/.test(href)) continue;
      const [path = "", hash] = href.split("#");
      // public 폴더의 파일은 Cloudflare가 바로 내보내서 앱에는 없다
      if (path.startsWith("/sample/")) { expect(existsSync(`public${path}`), `${p} → ${href}`).toBe(true); continue; }
      const body = path === "" ? h : await open(path);
      // 로그인이 필요한 곳은 다른 곳으로 보낸다
      if (/\/(dashboard|submit|claim)/.test(path)) {
        expect(body, `${p} → ${href}`).not.toMatch(/^!(404|500)/);
        continue;
      }
      expect(body.startsWith("!"), `${p} → ${href} ${body.slice(0, 5)}`).toBe(false);
      if (hash) expect(body, `${p} → ${href}`).toContain(`id="${hash}"`);
      // 언어 바꾸기 링크는 다른 언어로 가는 것이 맞다
      if (h.includes(`href="${m[1]}" data-lang `)) continue;
      if (p.startsWith("/ko") && !/\.(ico|svg|png|json)$/.test(path) && path && !allowEn.includes(path)) expect(path, p).toMatch(/^\/ko/);
    }
  }
}
