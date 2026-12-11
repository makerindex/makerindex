// 겉으로 보이는 id: 앞에 종류 표시를 붙인 무작위 문자열 (own_…, agt_…, tool_…)
const ALPHABET = "0123456789abcdefghjkmnpqrstvwxyz"; // 헷갈리는 i·l·o·u를 뺀 32자

export type IdPrefix = "own" | "agt" | "tool" | "ver" | "rep";

export function randomString(length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += ALPHABET[b % 32];
  return out;
}

export function newId(prefix: IdPrefix): string {
  return `${prefix}_${randomString(20)}`;
}
