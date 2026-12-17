// IndexNow: 새로 공개되거나 바뀐 페이지를 Bing·네이버·Yandex 등에 바로 알린다(research_notes/2026-12-10-ai-search-optimization.md 1단계).
// ChatGPT·Copilot의 웹 검색은 주로 Bing 색인을 쓰므로, 알리지 않으면 새 페이지가 몇 주 늦게 잡힌다.
// 키는 비밀이 아니다: 규칙상 우리 사이트의 /<키>.txt에 그대로 공개해 「이 사이트 주인이 보낸 알림」임을 증명한다.

export const INDEXNOW_KEY = "fe6468c2cabf447840eb746bcb533b3b";
const ENDPOINT = "https://api.indexnow.org/indexnow";
const MAX_URLS = 10_000;

type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

/** 시험·내 PC 주소로는 보내지 않는다 */
export function canSubmit(base: string): boolean {
  try {
    const host = new URL(base).hostname;
    return !(host === "localhost" || host.endsWith(".localhost") || host.endsWith(".test") || /^[\d.]+$/.test(host) || host === "[::1]");
  } catch {
    return false;
  }
}

/** since 뒤에 공개·갱신된 도구 페이지와 모음 페이지(영어·한국어 둘 다) */
/** keep: 검색 엔진에 내놓는 도구(없으면 모두). 12/12부터 사실이 충분한 카드만 알린다 */
export async function changedUrls(db: D1Database, base: string, since: string, keep?: Set<string>): Promise<string[]> {
  const root = base.replace(/\/$/, "");
  const [tools, colls] = await db.batch([
    db.prepare("SELECT slug FROM tools WHERE status = 'published' AND (updated_at >= ?1 OR published_at >= ?1) LIMIT 4000").bind(since),
    db.prepare("SELECT tag FROM collections WHERE updated_at >= ? LIMIT 500").bind(since),
  ]);
  const paths = [
    ...((tools?.results ?? []) as { slug: string }[]).filter((r) => !keep || keep.has(r.slug)).map((r) => `/tools/${encodeURIComponent(r.slug)}`),
    ...((colls?.results ?? []) as { tag: string }[]).map((r) => `/collections/${encodeURIComponent(r.tag)}`),
  ];
  if (paths.length) paths.push("/", "/tools", "/collections");
  return paths.flatMap((p) => [`${root}${p}`, `${root}/ko${p === "/" ? "" : p}`]);
}

/** IndexNow에 한 번에 보낸다. 200·202면 받아들여진 것 */
export async function submitIndexNow(base: string, urls: string[], fetcher: Fetcher = fetch): Promise<{ sent: number; status?: number }> {
  if (!urls.length || !canSubmit(base)) return { sent: 0 };
  const root = base.replace(/\/$/, "");
  const list = [...new Set(urls)].slice(0, MAX_URLS);
  const res = await fetcher(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(root).hostname, key: INDEXNOW_KEY, keyLocation: `${root}/${INDEXNOW_KEY}.txt`, urlList: list }),
  });
  return { sent: list.length, status: res.status };
}
