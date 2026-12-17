// 유료 조사를 시작할 때: Google·Bing에 사이트를 등록했는지 고객에게 묻지 않고 사이트에서 확인한다(개편안 할 일 72, 12/17 대표 「자동 확인 만들기」).
// 찾은 것만 「등록함」으로 적고, 못 찾으면 「모름」으로 둔다(「안 함」으로 짐작하지 않는다). Brave는 밖에서 알 방법이 없어 늘 모름.
import type { Get } from "../lib/pay";
import type { Told } from "../lib/report";
import { readHome } from "./find-check";
import { dnsOver } from "./security-check";

const WAIT = 5_000;

/** Bing의 확인 파일(/BingSiteAuth.xml). 넘겨주기는 따라가지 않는다 */
async function bingFile(origin: string, get: Get): Promise<boolean> {
  try {
    const res = await get(`${origin}/BingSiteAuth.xml`, { redirect: "manual", signal: AbortSignal.timeout(WAIT) });
    if (res.status !== 200) return (await res.body?.cancel(), false);
    return /<user>\s*[A-Za-z0-9]{16,}\s*<\/user>/i.test((await res.text()).slice(0, 2000));
  } catch {
    return false;
  }
}

/** 첫 화면의 확인 태그(google-site-verification, msvalidate.01), 도메인의 TXT 기록, Bing 확인 파일을 함께 본다 */
export async function detectTold(site: string, get: Get = (u, i) => fetch(u, i)): Promise<{ google: Told; bing: Told; brave: Told }> {
  const { origin, hostname } = new URL(site), host = hostname.toLowerCase().replace(/^www\./, ""), labels = host.split(".");
  // Google의 도메인 확인은 가장 위 도메인에 넣기도 해서 한 단계 위도 본다(app.example.com → example.com)
  const names = [host, ...(labels.length > 2 ? [labels.slice(1).join(".")] : [])], dns = dnsOver(get);
  const [home, txt, file] = await Promise.all([readHome(`${origin}/`, get, WAIT).catch(() => null), Promise.all(names.map((n) => dns(n, "TXT"))), bingFile(origin, get)]);
  const google = !!home?.google || txt.some((a) => (a ?? []).some((r) => /google-site-verification=/i.test(r.data)));
  return { google: google ? "yes" : "unknown", bing: home?.bing || file ? "yes" : "unknown", brave: "unknown" };
}
