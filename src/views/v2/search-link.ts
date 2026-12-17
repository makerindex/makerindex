// 조사 고객이 Google·Bing 자료를 연결하는 페이지(/audit/connect/<링크>). 주문마다 만든 링크를 아는 사람만 연다.
// 바깥에서 온 글(주소)은 esc()를 거친다.
import type { GoogleRead, BingRead, SearchLink } from "../../db/search-link";
import type { Lang } from "../../i18n";
import { REASONS, type Reason } from "../../lib/search-api";
import { dayText } from "./ask-parts";
import { esc, ico, pick, v2page } from "./layout";
import { note, overview, section, sym } from "./parts";

export const SEARCH_PATH = "/audit/connect";

const WHY: Record<Reason, [string, string, string, string]> = {
  robots: ["robots.txt에서 막았어요", "Blocked by robots.txt", "robots.txt에서 이 주소를 막는 줄을 지우면 돼요.", "Remove the line in robots.txt that blocks it."],
  noindex: ["등록하지 말라는 표시가 있어요", "Marked noindex", "페이지의 noindex 표시를 지우면 돼요.", "Remove the noindex tag or header from the page."],
  missing: ["페이지를 찾을 수 없어요", "Page not found", "없앤 페이지라면 사이트맵에서도 빼 주세요.", "If the page is gone, take it out of the sitemap too."],
  error: ["Google이 열지 못했어요", "Google couldn't open it", "서버 오류나 접근을 막는 설정이 있는지 봐 주세요.", "Look for server errors or settings that block access."],
  redirect: ["다른 주소로 넘어가요", "Redirects elsewhere", "사이트맵에는 마지막에 도착하는 주소를 적어 주세요.", "List the final address in the sitemap instead."],
  canonical: ["다른 주소를 대표로 골랐어요", "Another address was chosen", "같은 내용의 페이지가 여러 개일 때 생겨요. 대표 주소 표시를 확인해 주세요.", "This happens when several pages have the same content. Check the canonical tag."],
  uncrawled: ["아직 읽지 않았어요", "Not read yet", "Google이 주소는 알아도 읽지 않았을 수 있어요. 첫 화면에서 바로 가는 링크를 걸어 주세요.", "Google may know the address but hasn't read it. Link to it from your home page."],
  crawled: ["읽었지만 등록하지 않았어요", "Read but not indexed", "내용이 짧거나 다른 페이지와 비슷하면 생길 수 있어요.", "This can happen when a page is short or similar to another one."],
};

export function searchLinkPage(o: { lang: Lang; baseUrl: string; loggedIn?: boolean; link: SearchLink; path: string }) {
  const { lang, link } = o, l = pick(lang), here = `${lang === "ko" ? "/ko" : ""}${o.path}`;
  const host = esc(new URL(link.site).hostname.replace(/^www\./, ""));
  const day = (iso: string) => dayText(lang, lang === "ko" && iso.length > 10 ? new Date(Date.parse(iso) + 9 * 36e5).toISOString() : iso), num = (n: number) => n.toLocaleString(lang === "ko" ? "ko-KR" : "en-US");
  const start = (p: "google" | "bing", again = false) =>
    `<a class="btn${again ? " quiet" : " primary"}" href="${here}/${p}" rel="nofollow">${again ? l("다시 연결하기", "Connect again") : p === "google" ? l("Google 연결하기", "Connect Google") : l("Bing 연결하기", "Connect Bing")}${ico(again ? "repeat" : "right")}</a>`;

  const trouble = (p: "google" | "bing", state: "nosite" | "denied" | "down") => {
    const where = p === "google" ? "Search Console" : l("Bing 웹마스터 도구", "Bing Webmaster Tools");
    const say = {
      nosite: l(`그 계정의 ${where}에는 ${host}${p === "google" ? "" : " 확인을 마친 기록"}이 없어요. 사이트를 등록한 다른 계정이 있으면 그 계정으로 다시 연결해 주세요.`, `${host} isn't ${p === "google" ? "in" : "verified in"} that account's ${where}. If you registered it with a different account, connect that one instead.`),
      denied: l("보기 권한을 받지 못했어요. 허락 화면에서 보기 권한을 켜고 다시 연결해 주세요.", "We didn't get permission to view the data. Connect again and leave the view permission on."),
      down: l("읽는 도중에 연결이 끊겼어요. 다시 연결해 주세요.", "The connection dropped while we were reading. Please connect again."),
    }[state];
    return `<p class="form-error" role="alert">${ico("alert")}<span>${say}</span></p><div class="acts top-gap">${start(p, true)}</div>`;
  };

  const googleDone = (g: GoogleRead) => {
    const left = g.checked! - g.indexed! - g.failed!;
    const reasons = REASONS.filter((r) => g.reasons?.[r]).map((r) => {
      const [ko, en, koFix, enFix] = WHY[r], list = (g.examples ?? []).filter((x) => x.why === r);
      return `<details class="qrow"><summary><span class="mark off" aria-hidden="true">${ico("search")}</span><span class="qtext"><b>${l(ko, en)}</b><small>${l(`${g.reasons![r]}개`, `${g.reasons![r]} ${g.reasons![r] === 1 ? "page" : "pages"}`)}</small></span></summary><div class="replies"><p>${l(koFix, enFix)}</p><ul class="plain-urls">${list.slice(0, 10).map((x) => `<li>${esc(x.url)}</li>`).join("")}${g.reasons![r]! > Math.min(10, list.length) ? `<li>${l(`그 밖에 ${num(g.reasons![r]! - Math.min(10, list.length))}개`, `and ${num(g.reasons![r]! - Math.min(10, list.length))} more`)}</li>` : ""}</ul></div></details>`;
    });
    const scope = !g.sitemap
      ? l("사이트맵을 찾지 못해서 첫 페이지만 확인했어요.", "We couldn't find a sitemap, so we checked only your home page.")
      : g.total! > g.picked!
        ? l(`사이트맵에 있는 ${num(g.total!)}개 중 ${num(g.picked!)}개를 고르게 뽑아 확인했어요.`, `Your sitemap lists ${num(g.total!)} pages. We checked ${num(g.picked!)} of them, spread evenly.`)
        : l(`사이트맵에 있는 페이지 ${num(g.total!)}개를 모두 확인했어요.`, `We checked all ${num(g.total!)} ${g.total === 1 ? "page" : "pages"} in your sitemap.`);
    return `<p class="big-count">${l(`${num(g.checked! - g.failed!)}개 중 <b>${num(g.indexed!)}개</b>가 등록됐어요`, `<b>${num(g.indexed!)}</b> of ${num(g.checked! - g.failed!)} ${g.checked! - g.failed! === 1 ? "page is" : "pages are"} indexed`)}</p>
<p class="dim">${scope} ${l("사이트맵에 없는 페이지는 세지 않아요.", "Pages missing from the sitemap aren't counted.")}${g.failed ? ` ${l(`${g.failed}개는 확인하지 못했어요.`, `We couldn't check ${g.failed}.`)}` : ""}</p>
${left ? `<h3 class="top-gap">${l(`등록되지 않은 ${num(left)}개의 이유`, `Why ${num(left)} ${left === 1 ? "isn't" : "aren't"}`)}</h3><div class="panel qlist">${reasons.join("")}</div>` : ""}
<p class="dim top-gap">${day(g.at)} · ${g.revoked ? l("다 읽고 Google 연결을 해제했어요.", "We've finished reading and disconnected from Google.") : l("연결은 1시간 안에 저절로 끝나요. Google 계정의 연결된 앱에서 바로 끊을 수도 있어요.", "The connection ends on its own within an hour. You can also remove it under connected apps in your Google account.")}</p>`;
  };

  const googleBody = (g: GoogleRead | null) => {
    if (!g) return `<p>${l("Search Console에 이 사이트를 등록한 Google 계정으로 로그인해 주세요. 사이트맵에 있는 페이지가 등록됐는지 하나씩 확인해요.", "Sign in with the Google account that has this site in Search Console. We check each page in your sitemap, one by one.")}</p><div class="acts top-gap">${start("google")}</div>`;
    if (g.state === "reading")
      return `<div class="asking" data-read-next="${here}/next" data-lost="${l("진행 상황을 불러오지 못했지만 읽기는 계속하고 있어요. 잠시 뒤 새로고침해 주세요.", "We couldn't load the progress, but reading continues. Please refresh in a moment.")}" aria-live="polite"><ul><li><b>${l("확인한 페이지", "Pages checked")}</b><span class="load" aria-hidden="true"><i style="width:${Math.round((g.checked! / g.picked!) * 100)}%"></i></span><span class="count">${g.checked} / ${g.picked}</span></li></ul><p>${ico("clock")}<span>${l("이 페이지를 닫아도 계속 읽어요. 몇 분 뒤 이 링크를 다시 열면 결과가 보여요.", "You can close this page. Reading continues, and the results will be here when you open this link again in a few minutes.")}</span></p></div>`;
    return g.state === "done" ? googleDone(g) : trouble("google", g.state);
  };
  const bingBody = (b: BingRead | null) => {
    if (!b) return `<p>${l("Bing 웹마스터 도구에 이 사이트를 등록한 계정으로 로그인해 주세요. 등록된 페이지 수를 바로 읽어요.", "Sign in with the account that has this site in Bing Webmaster Tools. We read the number of indexed pages right away.")}</p><div class="acts top-gap">${start("bing")}</div>`;
    if (b.state === "nodata") return `<p class="big-count">${l("아직 숫자가 없어요", "No numbers yet")}</p><p class="dim">${l("Bing에 등록한 지 얼마 안 된 사이트는 며칠 뒤에 숫자가 나와요.", "Sites added to Bing recently take a few days to show numbers.")}</p><div class="acts top-gap">${start("bing", true)}</div>`;
    if (b.state !== "done") return trouble("bing", b.state);
    const odd = [b.robots ? l(`robots.txt에서 막힌 요청 ${num(b.robots)}번`, `${num(b.robots)} requests blocked by robots.txt`) : "", b.errors ? l(`페이지를 읽지 못한 오류 ${num(b.errors)}번`, `${num(b.errors)} crawl errors`) : ""].filter(Boolean);
    return `<p class="big-count">${l(`<b>${num(b.inIndex!)}개</b>가 등록됐어요`, `<b>${num(b.inIndex!)}</b> ${b.inIndex === 1 ? "page is" : "pages are"} indexed`)}</p><p class="dim">${l(`Bing이 알려 준 ${day(b.date!)} 숫자예요.`, `Bing's number for ${day(b.date!)}.`)}${odd.length ? ` ${l("그날", "That day:")} ${odd.join(", ")}${l("이 있었어요.", ".")}` : ""}</p>
<p class="dim top-gap">${l("다 읽었고 연결 정보는 저장하지 않았어요. Bing 웹마스터 도구의 설정에서 연결을 지울 수 있어요.", "We've finished reading and kept no connection details. You can remove the connection in Bing Webmaster Tools settings.")}</p>`;
  };

  const both = [link.google, link.bing].filter((x) => x && (x.state === "done" || x.state === "nodata")).length;
  const card = (id: string, name: string, icon: string, body: string) => `<article class="panel link-card" aria-labelledby="${id}"><header>${sym(icon, "small")}<h3 id="${id}">${name}</h3></header>${body}</article>`;
  const facts: [string, string, string][] = [
    ["eye", l("읽는 것", "What we read"), l(`${host}의 페이지가 등록됐는지와 등록되지 않은 이유`, `Whether pages on ${host} are indexed, and why not`)],
    ["lock", l("읽지 않는 것", "What we don't read"), l("메일, 이름, 다른 사이트의 자료", "Your email, your name or data about other sites")],
    ["check", l("바꾸는 것", "What we change"), l("없어요. 보기만 하는 권한이에요.", "Nothing. The permission is view-only.")],
  ];
  const left = `<h1 id="page-title">${both ? l("읽은 결과가<br><em>리포트에 들어가요</em>", "These numbers<br><em>go in your report</em>") : l("내 페이지가 검색에<br><em>몇 개 등록됐나요?</em>", "How many of your pages<br><em>are in search?</em>")}</h1>
<p class="lead">${both === 2 ? l(`조사를 신청한 ${host}의 자료를 다 읽었어요. 이제 이 페이지를 닫아도 돼요.`, `We've read the data for ${host}. You can close this page now.`) : l(`조사를 신청한 ${host}의 자료를 한 번만 읽어요. 하나만 연결해도 되고, 연결하지 않아도 조사는 그대로 해 드려요.`, `We read the data for ${host} once, for the report you ordered. Connect just one if you like. If you'd rather not connect, we'll still do the rest of the report.`)}</p>`;
  const main = `${overview(left)}
<div class="wrap">
${section(
    both === 2 ? { id: "link-title", h: l("두 곳을 모두 읽었어요", "We've read both"), num: "01", kicker: l("읽은 결과", "Results") } : { id: "link-title", h: l("연결할 곳을 골라 주세요", "Choose what to connect"), num: "01", kicker: l("연결하기", "Connect") },
    `<div class="link-grid">${card("g-title", "Google Search Console", "search", googleBody(link.google))}${card("b-title", l("Bing 웹마스터 도구", "Bing Webmaster Tools"), "globe", bingBody(link.bing))}</div>`,
  )}
${section(
    { id: "facts-title", h: l("필요한 것만 읽어요", "We read only what we need"), num: "02", kicker: l("읽는 범위", "What we access") },
    `<div class="link-facts">${facts.map(([i, t, s]) => `<div class="panel">${sym(i, "small cool")}<div><h3>${t}</h3><p>${s}</p></div></div>`).join("")}</div>
${note(l("로그인 정보는 저장하지 않아요. 읽은 숫자와 주소는 이 조사에만 쓰고, 이 페이지에서는 링크를 만든 날부터 30일 뒤에 지워요. 리포트에 넣은 숫자는 리포트와 함께 보관해요.", "We don't store your sign-in details. We use the numbers and addresses only for this report and delete them from this page 30 days after the link was made. Numbers used in the report are kept with the report."))}
<p class="link-foot"><a class="text-link" href="${lang === "ko" ? "/ko" : ""}/privacy">${l("개인정보 처리방침", "Privacy policy")}${ico("right")}</a></p>`,
  )}
</div>`;
  return v2page({ lang, path: o.path, baseUrl: o.baseUrl, sheet: "free", loggedIn: o.loggedIn, noindex: true, title: l("Google·Bing 연결 · MakerIndex", "Connect Google and Bing · MakerIndex"), description: l("조사에 쓸 검색 등록 자료를 연결하는 페이지예요.", "Connect search data for your report."), main });
}

/** 연결에서 돌아왔는데 시작한 브라우저가 아니거나 10분이 지났을 때. again: 이 브라우저에서 다시 열 연결 페이지(알 수 없으면 받은 링크를 다시 열게 한다) */
export function searchExpiredPage(o: { lang: Lang; baseUrl: string; loggedIn?: boolean; again?: string | null; code?: string }) {
  const { lang } = o, l = pick(lang);
  const left = `<h1 id="page-title">${l("연결을<br><em>마치지 못했어요</em>", "We couldn't<br><em>finish connecting</em>")}</h1>
<p class="lead">${l("연결을 시작한 브라우저로 돌아오지 않았거나, 시작한 지 10분이 지났어요.", "You came back in a different browser from the one you started in, or more than 10 minutes passed.")}</p>`;
  const steps = o.again
    ? [
        l("아래 버튼으로 연결 페이지를 이 브라우저에서 다시 열어 주세요.", "Use the button below to open the connection page again in this browser."),
        l("연결하기를 다시 누르고, 로그인과 허락까지 이 브라우저에서 끝내 주세요.", "Tap Connect again, and finish signing in and allowing access in this browser too."),
      ]
    : [
    l("받은 링크를 복사해 Safari나 Chrome 같은 브라우저에 붙여 넣어 열어 주세요. 메일이나 메신저 앱 안에서 링크를 열면 이런 일이 생길 수 있어요.", "Copy the link we sent you and open it in a browser such as Safari or Chrome. This can happen when you open the link inside a mail or chat app."),
    l("그 브라우저에서 연결하기를 다시 눌러 주세요. 로그인과 허락도 같은 브라우저에서 끝내 주세요.", "Tap Connect again in that browser, and finish signing in and allowing access there too."),
  ];
  const main = `${overview(left)}
<div class="wrap">
${section({ id: "again-title", h: l("이렇게 다시 해 주세요", "Try again like this"), num: "01", kicker: l("다시 연결하기", "Connect again") }, `<div class="again-steps">${steps.map((s, i) => `<p><strong>${i + 1}.</strong> ${s}</p>`).join("")}</div>${o.again ? `<div class="acts top-gap"><a class="btn primary" href="${esc(o.again)}" rel="nofollow">${l("연결 페이지 다시 열기", "Open the connection page again")}${ico("right")}</a></div>` : ""}${o.code ? `<p class="small mut top-gap">${l("문의할 때 알려 주실 확인 번호", "Reference for support")}: ${esc(o.code)}</p>` : ""}`)}
</div>`;
  return v2page({ lang, path: "/", baseUrl: o.baseUrl, sheet: "free", loggedIn: o.loggedIn, noindex: true, title: l("연결을 마치지 못했어요 · MakerIndex", "Couldn't finish connecting · MakerIndex"), description: l("Google·Bing 연결을 다시 하는 방법이에요.", "How to connect Google or Bing again."), main });
}
