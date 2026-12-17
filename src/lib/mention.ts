// 글에 서비스 이름이 나오는지. 띄어쓰기·붙임표·점의 차이는 무시하고, 영어 이름은 다른 낱말의 일부일 때 세지 않는다(한국어 이름 뒤에는 조사가 붙을 수 있다).
// 조사 프로그램(scripts/measure/audit/job.mjs finder)과 같은 규칙이다. 바꿀 때는 함께 바꾼다.
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** 이름과 사이트 주소를 찾는 정규식. 찾을 것이 없으면 아무것도 맞지 않는다 */
export function nameFinder(name: string, host = ""): RegExp {
  const pats = [name, host.replace(/^www\./, "")]
    .map((a) => a.trim())
    .filter(Boolean)
    .map((a) => {
      const body = a.split(/[\s\-_.]+/).filter(Boolean).map(esc).join("[\\s\\-_.]*");
      return body && `(?<![\\p{L}\\p{N}])${body}${/[a-z0-9]$/i.test(a) ? "(?![a-z0-9])" : ""}`;
    })
    .filter(Boolean);
  return new RegExp(pats.join("|") || "(?!)", "giu");
}

export const mentions = (text: string, name: string, host = "") => text.search(nameFinder(name, host)) >= 0;
