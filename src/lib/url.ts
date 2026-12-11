// 같은 링크 중복 금지(PLAN.md 9장)를 위해 링크를 한 모양으로 정리한다.
// https://WWW.Example.com/Path/?utm_source=x#top → example.com/Path
const TRACKING_PARAMS = /^(utm_[a-z]+|ref|fbclid|gclid|mc_cid|mc_eid)$/i;
const CASE_INSENSITIVE_PATH_HOSTS = new Set(["github.com", "gitlab.com", "codeberg.org"]);

export function isHttpsUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && u.hostname.includes(".");
  } catch {
    return false;
  }
}

export function normalizeUrl(value: string): string {
  const u = new URL(value.trim());
  let host = u.hostname.toLowerCase().replace(/^www\./, "");
  if (u.port && u.port !== "443" && u.port !== "80") host += `:${u.port}`;

  let path = u.pathname.replace(/\/+$/, "");
  if (CASE_INSENSITIVE_PATH_HOSTS.has(host)) path = path.toLowerCase().replace(/\.git$/, "");

  const params = [...u.searchParams.entries()]
    .filter(([key]) => !TRACKING_PARAMS.test(key))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const query = params.length ? `?${new URLSearchParams(params).toString()}` : "";

  return `${host}${path}${query}`;
}
