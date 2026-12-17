// 수집 로봇 점검(scrape-check.ts)의 글. 무료 5가지는 free-say.ts와 같은 모양(FreeItem, area "scrape"), 조사에서 더 보는 것은 리포트 칸(ScrapeSaid).
// 고칠 것은 robots.txt의 숨길 주소뿐이다. 나머지 넷은 일부러 공개하는 사이트도 많아서 「참고」로 두고, 얻는 것과 잃는 것을 함께 적는다(글은 notes.ts, 12/17 득실 조사 ①②, 4장).
// 남의 사이트에서 온 글(주소, 이메일)이 섞이니 화면에 넣을 때 esc()를 거친다.
import type { DeepItem } from "../../db/deep-check";
import type { FindCheckResult } from "../../db/find-check";
import { type DeepScrapeItem, type ScrapeFacts, type ScrapeItem, type ScrapeKey, SEO_BOTS } from "../../db/scrape-check";
import type { Lang } from "../../i18n";
import type { ItemNote } from "../../lib/report";
import type { FreeFix, FreeItem } from "./free-say";
import { deepItems } from "./deep-say";
import { pick } from "./layout";
import { andList, notes } from "./notes";

/** 리포트의 수집 로봇 칸 한 줄. info: 문제는 아니지만 알아 둘 것. mirror: 보안 점검에서 본 것을 함께 보임(고칠 일은 보안 쪽에 하나만) */
export type ScrapeSaid = { key: string; area: "scrape"; state: "ok" | "no" | "na" | "info"; name: string; saw: string; fix?: FreeFix; note?: ItemNote; owner?: boolean; mirror?: "files" | "keys" };

export function scrapeName(lang: Lang): Record<ScrapeKey, string> {
  const l = pick(lang);
  return {
    paths: l("robots.txt가 숨길 주소를 알려 주지 않나요?", "Does robots.txt keep hidden addresses to itself?"),
    sourcemap: l("원본 코드 지도(source map)가 공개되어 있지 않나요?", "Are source maps kept private?"),
    email: l("이메일 주소가 수집 로봇에 드러나 있지 않나요?", "Are email addresses kept out of scrapers' reach?"),
    internal: l("개발용·내부 주소가 보이지 않나요?", "Are development and internal addresses hidden?"),
    seobots: l("경쟁사 분석 도구의 로봇이 들어오나요?", "Do competitor research crawlers get in?"),
  };
}

/** 무료 점검 5가지 */
export function scrapeItems(lang: Lang, r: FindCheckResult): FreeItem[] {
  const l = pick(lang), N = notes(lang);
  const NAME = scrapeName(lang);
  const host = new URL(r.url).hostname;
  const say = (i: ScrapeItem): { saw: string; fix?: FreeFix; note?: ItemNote } => {
    const skip = i.facts as { platform?: boolean; notOpened?: boolean; error?: boolean };
    if (skip.platform) return { saw: l("다른 회사가 운영하는 곳이라 확인하지 않았어요.", "This site is run by another company, so we didn't check.") };
    if (skip.notOpened) return { saw: l("페이지를 보지 못해서 확인하지 못했어요.", "We couldn't see the page, so we couldn't check this.") };
    if (skip.error) return { saw: l("robots.txt를 읽지 못해서 확인하지 못했어요.", "We couldn't read robots.txt, so we couldn't check.") };
    switch (i.key) {
      case "paths": {
        const f = i.facts as ScrapeFacts["paths"];
        if (i.state === "ok") return { saw: f.missing ? l("robots.txt가 없어서 알려 주는 주소도 없어요.", "There's no robots.txt, so it gives nothing away.") : l("「들어오지 마세요」 목록에 숨기려는 주소로 보이는 것이 없어요.", "Its “keep out” list has nothing that looks like a hidden address.") };
        const paths = (f.found ?? []).join(", ");
        return {
          saw: l(`「들어오지 마세요」 목록에 다음 주소가 적혀 있어요: ${paths}.`, `Its “keep out” list names ${andList(f.found ?? [])}.`),
          fix: {
            todo: l("robots.txt에서 숨길 주소를 빼요", "Take hidden addresses out of robots.txt"),
            why: l("robots.txt는 누구나 읽을 수 있는 공개 파일이에요. 막으려고 적은 주소가 오히려 「여기에 중요한 것이 있다」는 지도가 돼요. 다만 이 줄부터 지우면 열려 있는 페이지가 검색에 나올 수 있어서 순서가 중요해요.", "Anyone can read robots.txt. Listing an address there to keep it out tells everyone where to look. But if you delete the line first, an open page could show up in search, so the order matters."),
            ask: l(`https://${host}/robots.txt 에 이 주소들이 적혀 있어: ${paths}. 지금 누구에게나 열리는지 먼저 확인해 줘. 숨겨야 하는 화면이면 로그인을 걸고 나서 이 줄을 빼 줘. 공개해도 되지만 검색에는 나오면 안 되면 noindex를 넣고 나서 빼 줘. 그 밖에는 그대로 둬. 지울 것이 있으면 목록만 보여 주고 내 확인을 받아 줘.`, `https://${host}/robots.txt names these addresses: ${andList(f.found ?? [])}. First check whether anyone can open them. If a page should be private, put it behind a login and then take its line out. If it can stay public but shouldn't be in search, add noindex and then take its line out. Otherwise leave it as it is. If anything should be deleted, just show me the list and wait for my OK.`),
            who: "ai",
          },
        };
      }
      case "sourcemap": {
        const f = i.facts as ScrapeFacts["sourcemap"];
        if (i.state === "na") return { saw: l("페이지가 불러오는 스크립트를 열지 못해서 확인하지 못했어요.", "We couldn't open the page's scripts, so we couldn't check.") };
        if (i.state === "ok") return { saw: f.scripts ? l(`이 사이트의 스크립트 ${Math.min(f.scripts, 4)}개를 확인했는데 공개된 원본 코드 지도가 없어요.`, Math.min(f.scripts, 4) === 1 ? "We checked the site's script and found no public source map." : `We checked ${Math.min(f.scripts, 4)} of the site's scripts and found no public source maps.`) : l("페이지가 이 사이트의 스크립트를 불러오지 않아요.", "The page doesn't load any scripts from this site.") };
        return N.sourcemap(host, f.maps ?? [], f.inline);
      }
      case "email": {
        const f = i.facts as ScrapeFacts["email"];
        if (f.hidden && !f.count) return N.emailHidden(host);
        if (i.state === "ok") return { saw: l("첫 화면에 글자로 적힌 이메일 주소가 없어요.", "There's no plain email address on the home page.") };
        return N.email(r.final ?? r.url, f.count ?? 0, f.first ?? "");
      }
      case "internal": {
        const f = i.facts as ScrapeFacts["internal"];
        if (i.state === "ok") return { saw: l("첫 화면과 이 사이트의 스크립트에 localhost, staging, dev 같은 주소가 없어요.", "No localhost, staging or dev addresses in the home page or the site's scripts.") };
        return N.internal(r.final ?? r.url, f.hosts ?? []);
      }
      case "seobots": {
        const f = i.facts as ScrapeFacts["seobots"];
        const blocked = f.blocked ?? [];
        if (blocked.length && i.state === "ok") return N.seobotsBlocked(host, blocked);
        return N.seobots(host, f.open ?? [...SEO_BOTS], f.missing);
      }
    }
  };
  return (r.scrape ?? []).map((i) => {
    const d = say(i);
    return { key: i.key, area: "scrape", state: d.note ? "info" : i.state, name: NAME[i.key], saw: d.saw, ...(i.state === "no" && d.fix ? { fix: d.fix } : {}), ...(d.note ? { note: d.note } : {}) };
  });
}

/** 조사에서 소유자 확인과 동의 뒤에만 본 4가지. files·keys는 보안 점검(deep-check)의 결과를 그대로 보인다 */
export function scrapeDeepItems(lang: Lang, url: string, items: DeepScrapeItem[], deep: DeepItem[]): ScrapeSaid[] {
  const l = pick(lang), N = notes(lang), host = new URL(url).hostname;
  const locked = l("사이트 주인 확인과 점검 동의가 있어야 봐요. 이번에는 보지 않았어요.", "This needs the owner's confirmation and consent, so we didn't check it this time.");
  const noList = l("사이트맵을 찾지 못해서 확인하지 못했어요.", "We couldn't find a sitemap, so we couldn't check.");
  const out: ScrapeSaid[] = [];
  for (const i of items) {
    if (i.key === "copy") {
      const f = i.facts as DeepScrapeItem<"copy">["facts"];
      const name = l("한꺼번에 가져가면 늦추나요?", "Does the site slow down bulk copying?");
      const d = f.locked || f.noList ? { saw: f.locked ? locked : noList }
        : f.slowed ? { saw: l(`사이트맵의 페이지를 다섯 개씩 ${f.tried}개 가져갔더니 사이트가 ${f.slowed}번 늦추거나 막았어요.`, `When we fetched ${f.tried} sitemap pages five at a time, the site slowed or blocked ${f.slowed} of them.`) }
        : N.copy(host, f);
      out.push({ key: "copy", area: "scrape", state: i.state, name, ...d, owner: true });
    } else {
      const f = i.facts as DeepScrapeItem<"gather">["facts"];
      const name = l("경쟁사가 모아 갈 만한 정보가 있나요?", "Is there information competitors would collect?");
      const d = f.locked || f.noList ? { saw: f.locked ? locked : noList }
        : f.kinds?.length || f.emails ? N.gather(host, f.kinds ?? [], f.emails)
        : { saw: l(`가져간 페이지 ${f.pages}개에서 요금, 고객 사례, 팀 페이지나 이메일 주소를 찾지 못했어요.`, `In the ${f.pages} pages we fetched, we found no pricing, customer story or team pages, and no email addresses.`) };
      out.push({ key: "gather", area: "scrape", state: i.state, name, ...d, owner: true });
    }
  }
  // 숨은 파일과 키: 보안 점검과 같은 결과(고칠 일은 보안 쪽에)
  for (const d of deepItems(lang, url, deep).filter((x) => x.key === "files" || x.key === "keys")) {
    out.push({ key: d.key, area: "scrape", state: d.state, name: d.name, saw: d.saw, owner: true, mirror: d.key as "files" | "keys" });
  }
  return out;
}
