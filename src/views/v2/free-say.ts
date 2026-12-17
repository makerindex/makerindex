// 무료 점검 항목 하나하나의 글(페이지 8가지 + 보안 6가지). 화면은 checked.ts가 만든다.
// 제안의 원칙(12/17 득실 조사, 대표 「1단계 배포해 줘」): 없다고 잘못은 아닌 것은 「고칠 것」이 아니라 「참고」(info)로 두고 얻는 것과 잃는 것을 함께 적는다(글은 notes.ts).
// 우리가 못 본 것은 「확인 못 함」으로 둔다. 로그인을 풀거나 봇 차단을 끄라고 하지 않고, 없는 가격이나 후기를 쓰게 하지 않는다.
// 돌려주는 saw·ask에는 남의 사이트에서 온 글(제목, 주소 등)이 섞일 수 있으니 화면에 넣을 때 esc()를 거친다.
import type { CheckFacts, CheckItem, CheckKey, FindCheckResult } from "../../db/find-check";
import type { ScrapeKey } from "../../db/scrape-check";
import type { SecurityFacts, SecurityItem, SecurityKey } from "../../db/security-check";
import type { Lang } from "../../i18n";
import { canonicalKind, isHome, SEARCH_BOTS } from "../../db/find-check";
import type { ItemNote } from "../../lib/report";
import { describe, trainingShut } from "../find-check";
import { guard } from "./guard";
import { pick } from "./layout";
import { type Noted, notes } from "./notes";

/** MakerIndex 등록 여부(listed)는 개수에 넣지 않고 참고로만 보인다 */
export type PageKey = Exclude<CheckKey, "listed">;
export const PAGE_CHECKS = 8, SECURITY_CHECKS = 6;

/** who: 코드를 고치는 AI에게 맡길 일인지, 사람이 설정 화면에서 할 일인지 */
export type FreeFix = { todo: string; why: string; ask: string; who: "ai" | "self" };
/** area scrape: 수집 로봇 5가지(scrape-say.ts). state info: 잘못은 아니지만 알아 둘 것(fix 대신 note). na에 fix가 있으면 사이트 주인이 직접 확인할 일 */
export type FreeItem = { key: PageKey | SecurityKey | ScrapeKey; area: "page" | "security" | "scrape"; state: "ok" | "no" | "na" | "info"; name: string; saw: string; fix?: FreeFix; note?: ItemNote };

/** 먼저 고칠 순서. 아예 열리지 않거나 막힌 것 → 읽기 → 사람을 지키는 설정 → 있으면 좋은 것. 수집 로봇은 따로 보이지만 순서는 함께 둔다 */
const ORDER: FreeItem["key"][] = ["cert", "opens", "robots", "noindex", "text", "https", "meta", "canonical", "hsts", "mail", "jsonld", "csp", "sitemap", "nosniff", "internal", "sourcemap", "paths", "email", "seobots"];
export const byImportance = (xs: FreeItem[]) => [...xs].sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));

/** Bing은 이날 전까지 noarchive를 「AI 답에 쓰지 말라」로 받아들인다(2026-10 Bing 발표). 그 뒤로는 알릴 것이 없다 */
export const BING_NOARCHIVE_UNTIL = Date.UTC(2027, 2, 1);
/** Bing이 새 설정(ai-grounding, 공통 학습 거부 표시)을 따르기 시작하는 날. 새 설정이 하나라도 있는 사이트의 noarchive는 이날부터 보지 않는다 */
export const BING_NEW_FROM = Date.UTC(2027, 1, 1);
/** Bing의 AI 답에서 빼는 설정 가운데 지금 듣고 있는 것. 이 페이지에 ai-grounding을 이미 적었으면 noarchive는 알릴 것이 없다 */
function bingShut(f: CheckFacts["noindex"], now = Date.now()): "noarchive" | "grounding" | null {
  if (f.grounding?.length && now >= BING_NEW_FROM) return "grounding";
  return f.noarchive?.length && f.renewed !== "page" && now < (f.renewed === "site" ? BING_NEW_FROM : BING_NOARCHIVE_UNTIL) ? "noarchive" : null;
}

/** 본 것(db의 상태)을 고객에게 어떻게 알릴지. 30일 보관한 예전 결과도 같은 기준으로 다시 보인다 */
function pageState(i: CheckItem<PageKey>, r: FindCheckResult): FreeItem["state"] {
  if (i.key === "opens" && (i.facts as CheckFacts["opens"]).login) return "na";
  if (i.key === "noindex" && i.state === "ok" && bingShut(i.facts as CheckFacts["noindex"])) return "info";
  if (i.state !== "no") return i.state;
  switch (i.key) {
    case "opens": {
      const { reason } = i.facts as CheckFacts["opens"];
      return reason === "refused" || reason === "challenge" ? "na" : "no";
    }
    case "canonical": {
      const kind = (i.facts as CheckFacts["canonical"]).kind ?? oldKind(i.facts as CheckFacts["canonical"], r);
      return kind === "page" ? "info" : kind === "variant" ? "ok" : "no";
    }
    case "meta": {
      const f = i.facts as CheckFacts["meta"];
      return f.title && f.descLen ? "ok" : "no";
    }
    case "jsonld":
      return (i.facts as CheckFacts["jsonld"]).other ? "ok" : "info";
    case "sitemap":
      return "info";
    default:
      return "no";
  }
}
/** 12/17 전에 저장한 결과에는 대표 주소의 종류가 없어서 여기서 다시 본다 */
function oldKind(f: CheckFacts["canonical"], r: FindCheckResult) {
  try {
    return f.href ? canonicalKind([r.final ?? r.url], f.href) : undefined;
  } catch {
    return undefined;
  }
}

/** 내 AI에게 줄 문장(페이지). 그대로 붙여 넣으면 할 일이 되게 쓴다. home: 첫 화면인가(아니면 일부러 뺀 페이지일 수 있어 먼저 묻게 한다) */
function pageAsk(lang: Lang, i: CheckItem<PageKey>, home: boolean): string {
  const l = pick(lang);
  const askFirst = home ? "" : l("검색에 나와야 하는 페이지인지 나에게 먼저 물어봐 줘. 맞으면 ", "First ask me whether this page should appear in search. If so, ");
  switch (i.key) {
    case "opens": {
      const { reason, status, type } = i.facts as CheckFacts["opens"];
      if (reason === "refused" || reason === "challenge") return l("봇 차단은 끄지 마. 방화벽이나 봇 차단 화면에서 검색 로봇과 AI 로봇이 막혔는지 확인하는 순서를 알려 주고, 막혀 있으면 그 로봇만 통과시켜 줘.", "Don't turn off bot protection. Show me how to check in my firewall or bot settings whether search and AI crawlers are being blocked. If they are, let only those crawlers through.");
      if (reason === "cert") return l("https 인증서 문제를 고쳐서 페이지가 다시 열리게 해 줘.", "Fix the https certificate so this page opens again.");
      if (reason === "network" || reason === "timeout") return l("이 주소가 왜 열리지 않는지 찾아 줘. 도메인 연결과 서버 상태를 먼저 확인해 줘.", "Find out why this address doesn't open. Check the domain settings and the server first.");
      if (reason === "redirect") return l("이 주소를 열면 어디로 넘어가는지 순서대로 확인하고, 이동이 끝없이 반복되거나 https가 아닌 주소로 가는 곳을 고쳐 줘. 로그인이나 접근 제한은 풀지 마.", "Trace where this address redirects, step by step. Fix any endless loop or any step that leads to an address without https. Don't remove any login or access limits.") + guard(lang);
      if (reason === "not_html") return l(`이 주소가 웹페이지가 아니라 ${type ?? "다른 종류"}로 나와. 웹페이지여야 하는 주소면 Content-Type이 text/html로 나가게 고쳐 줘. 파일이나 API 주소면 그대로 두고 알려 줘.`, `This address is sent as ${type ?? "something else"}, not as a web page. If it should be a web page, send it with the Content-Type text/html. If it's a file or an API address, leave it and tell me.`);
      if (status === 404 || status === 410) return l(`이 주소를 열면 페이지가 없다고 나와(${status}). 주소가 바뀌었으면 새 주소로 넘겨 주고, 없앤 페이지면 그대로 두고 알려 줘. 로그인이나 접근 제한은 풀지 마.`, `This address says the page doesn't exist (${status}). If it moved, redirect it to the new address. If I removed it, leave it and tell me. Don't remove any login or access limits.`);
      return l(`이 주소를 열면 오류가 나와${status ? `(${status})` : ""}. 왜 오류가 나는지 찾아서 고쳐 줘. 로그인이나 접근 제한은 풀지 마.`, `This address returns an error${status ? ` (${status})` : ""}. Find the cause and fix it. Don't remove any login or access limits.`);
    }
    case "robots": {
      const bots = ((i.facts as CheckFacts["robots"]).blocked ?? []).join(", ");
      return l(`${askFirst}robots.txt에서 이 로봇들이 이 페이지를 읽을 수 있게 해 줘: ${bots}. 다른 규칙은 그대로 둬.`, `${askFirst}${home ? "Change" : "change"} robots.txt so these crawlers can read this page: ${bots}. Leave the other rules as they are.`) + guard(lang);
    }
    case "noindex": {
      const f = i.facts as CheckFacts["noindex"];
      const tags = (f.found ?? []).join(", ");
      const where = (f.where ?? []).map((w) => (w === "meta" ? l("meta robots 태그", "the meta robots tag") : l("X-Robots-Tag 응답 헤더", "the X-Robots-Tag response header"))).join(l("와 ", " and "));
      // nosnippet은 일부러 넣는 경우가 많다(검색에는 나오되 글은 인용하지 못하게)
      if (!(f.found ?? []).includes("noindex")) return l(`${where}에 ${tags} 설정이 있어. 일부러 넣은 것인지 나에게 먼저 물어봐 줘. 아니면 지워 줘.`, `There's a ${tags} setting in ${where}. First ask me whether it's there on purpose. If not, remove it.`);
      return l(`${askFirst}${where}에 있는 ${tags} 설정을 지워 줘.`, `${askFirst}${home ? "Remove" : "remove"} ${tags} from ${where}.`);
    }
    case "canonical": {
      const href = (i.facts as CheckFacts["canonical"]).href ?? "";
      return l(`canonical 주소가 지금 다른 사이트(${href})로 되어 있어. 일부러 그렇게 한 것인지 나에게 먼저 물어봐 줘. 아니면 이 페이지의 주소로 바꿔 줘.`, `The canonical link points to another site now (${href}). First ask me whether that's on purpose. If not, change it to this page's own address.`);
    }
    case "text":
      return l("첫 화면의 글이 자바스크립트를 실행해야만 보여. 처음부터 HTML에 들어 있게 바꿔 줘. 사람이 보는 글과 같아야 하고, 숨긴 글이나 로봇에게만 보이는 글로 넣지는 마. 화면 모양은 그대로 둬.", "The main text only shows after JavaScript runs. Put it in the HTML from the start. It must be the same text people see, not hidden text or text only crawlers get. Keep the design as it is.");
    case "meta": {
      const f = i.facts as CheckFacts["meta"];
      const asks: string[] = [];
      if (!f.title) asks.push(l("페이지 제목(title)을 넣어 줘.", "Add a page title."));
      if (!f.descLen) asks.push(l("설명(meta description)을 한두 문장으로 써 줘. 무엇을 하는 서비스인지와 누구에게 필요한지 담아 줘.", "Write a meta description of one or two sentences that says what the product does and who it's for."));
      asks.push(l("페이지에 있는 내용으로만 쓰고, 가격은 공개했을 때만 넣어. 없는 내용은 지어내지 마.", "Use only what's on the page, and include the price only if it's public. Don't make anything up."));
      return asks.join(" ");
    }
    // 이 둘은 「참고」라서 고칠 문장을 만들지 않는다(좋은 점과 주의할 점은 본 것에 함께 적음)
    case "jsonld":
    case "sitemap":
      return "";
  }
}

/** 페이지 8가지 */
export function pageItems(lang: Lang, r: FindCheckResult, baseUrl: string): FreeItem[] {
  const l = pick(lang);
  // [이름, 할 일, 왜 중요한가]
  const T: Record<PageKey, [string, string, string]> = {
    opens: [l("페이지가 열리나요?", "Does the page open?"), l("페이지가 열리지 않는 이유를 찾아 고쳐요", "Find out why the page doesn't open and fix it"), l("페이지가 열리지 않으면 방문자도, AI도, 검색 로봇도 읽지 못해요.", "If the page doesn't open, visitors, AI and search engines can't read it.")],
    robots: [l("AI 로봇을 막고 있지 않나요?", "Can AI crawlers get in?"), l("AI 로봇을 막는 설정을 풀어요", "Stop blocking AI crawlers"), l("여기서 막으면 AI가 답을 찾을 때 내 페이지를 열어 보지 못해요.", "If they're blocked here, AI can't open your page when it looks for an answer.")],
    noindex: [l("검색에서 빼는 설정이 없나요?", "Is it allowed to appear in search?"), l("검색에서 빼는 설정을 지워요", "Remove the setting that hides it from search"), l("noindex가 있으면 검색에 나오지 않아요. nosnippet이 있으면 검색과 AI 답에 내용이 인용되지 않아요.", "With noindex, the page stays out of search. With nosnippet, search and AI answers can't quote it.")],
    canonical: [l("대표 주소가 맞나요?", "Is the canonical address right?"), l("대표 주소가 맞는지 확인해요", "Check the canonical address"), l("다른 주소를 가리키면 검색 엔진이 이 페이지 대신 그 주소를 보여 줄 수 있어요.", "If it points somewhere else, search engines may show that address instead of this page.")],
    text: [l("자바스크립트 없이도 글이 보이나요?", "Is the text there without JavaScript?"), l("글이 처음부터 보이게 해요", "Show the text from the start"), l("많은 AI 로봇은 자바스크립트를 실행하지 않아요. 나중에 나타나는 글은 읽지 못해요.", "Many AI crawlers don't run JavaScript, so they miss text that appears later.")],
    meta: [l("제목과 설명이 있나요?", "Does it have a title and description?"), l("제목과 설명을 채워요", "Fill in the title and description"), l("검색 결과와 AI 답에 자주 인용되는 글이에요.", "Search results and AI answers often quote these.")],
    jsonld: [l("서비스 종류를 따로 표시했나요?", "Is the product type machine-readable?"), "", ""],
    sitemap: [l("사이트맵에 들어 있나요?", "Is it in the sitemap?"), "", ""],
  };
  const home = isHome(r.final ?? r.url);
  // 로그인 뒤 화면은 검색 로봇이 못 보는 것이 맞다. 로그인 화면을 대신 점검해서 고칠 것을 만들지 않는다
  const gate = r.items.find((i) => i.key === "opens")?.facts as CheckFacts["opens"] | undefined, gated = !!gate?.login || gate?.status === 401;
  return r.items
    .filter((i): i is CheckItem<PageKey> => i.key !== "listed")
    .map((item) => {
      // 예전 결과의 대표 주소에는 종류가 없어서 채워 넣는다
      const i = item.key === "canonical" && item.state === "no" && !(item.facts as CheckFacts["canonical"]).kind ? { ...item, facts: { ...item.facts, kind: oldKind(item.facts as CheckFacts["canonical"], r) } } : item;
      const [name, todo0, why] = T[i.key];
      if (gated && i.key !== "opens") return { key: i.key, area: "page" as const, state: "na" as const, name, saw: l("로그인해야 볼 수 있는 페이지라서 확인하지 않았어요.", "This page asks for a login, so we didn't check this.") };
      // 일부러 넣었을 수 있는 설정은 지우라고 하지 않고 확인하게 한다
      const todo = i.key === "noindex" && (!home || !((i.facts as CheckFacts["noindex"]).found ?? []).includes("noindex")) ? l("검색에서 빼는 설정이 맞는지 확인해요", "Check the setting that keeps it out of search") : todo0;
      const d = describe(lang, i, baseUrl), state = pageState(i, r);
      const { reason, status } = i.facts as CheckFacts["opens"];
      const turned = i.key === "opens" && (reason === "refused" || reason === "challenge");
      if (state === "info") return { key: i.key, area: "page" as const, state, name, ...pageNote(lang, i, r) };
      const aside = i.key === "robots" ? trainingNote(lang, i.facts as CheckFacts["robots"], r, home) : undefined;
      const base = { key: i.key, area: "page" as const, state, name, saw: d.saw, ...(aside ? { note: aside } : {}) };
      // 봇 차단에 막힌 것은 사이트 주인만 확인할 수 있다. 로그인이 필요한 화면(401)은 고칠 것이 없다
      if (turned && status !== 401)
        return { ...base, fix: { todo: l("검색·AI 로봇이 막혔는지 확인해요", "Check whether crawlers are blocked"), why: l("점검 로봇만 막힌 것일 수도 있어요. 검색·AI 로봇까지 막혔다면 AI가 내 페이지를 읽지 못해요.", "It may be only our checker that was turned away. If search and AI crawlers are blocked too, AI can't read your page."), ask: pageAsk(lang, i, home), who: "self" } };
      if (state !== "no") return base;
      const self = i.key === "opens" && (reason === "cert" || reason === "network");
      return { ...base, fix: { todo, why, ask: pageAsk(lang, i, home), who: self ? "self" : "ai" } };
    });
}

/** AI 학습을 막은 것. 답을 찾는 로봇이 들어오면 점검은 통과라서, 통과한 줄에도 「참고」 글만 붙인다(통과한 수는 그대로) */
function trainingNote(lang: Lang, f: CheckFacts["robots"], r: FindCheckResult, home: boolean): ItemNote | undefined {
  const shut = trainingShut(f), blocked = f.blocked ?? [];
  // 모든 로봇에게 숨긴 안쪽 페이지는 학습을 따로 막은 것이 아니다
  if (!shut.names.length || (!home && blocked.length === SEARCH_BOTS.length)) return undefined;
  const N = notes(lang), robots = `${new URL(r.url).origin}/robots.txt`, open = !blocked.length;
  const { saw, note } = shut.kind === "gemini" ? N.gemini(robots, open) : shut.kind === "signal" ? N.signal(robots, { own: f.claudeOwn, bing: Date.now() >= BING_NEW_FROM }) : N.training(robots, { names: shut.names, all: shut.all, home, open });
  return { ...note, saw };
}

/** 페이지 점검의 참고 다섯 가지 */
function pageNote(lang: Lang, i: CheckItem<PageKey>, r: FindCheckResult): Noted {
  const N = notes(lang), url = r.final ?? r.url;
  if (i.key === "noindex") {
    const f = i.facts as CheckFacts["noindex"];
    return bingShut(f) === "grounding" ? N.grounding(url, f.grounding!) : N.noarchive(url, f.noarchive ?? ["meta"], f.renewed === "site");
  }
  if (i.key === "jsonld") return N.jsonld(url);
  if (i.key === "canonical") return N.canonical(url, (i.facts as CheckFacts["canonical"]).href ?? "");
  const f = i.facts as CheckFacts["sitemap"];
  return N.sitemap(url, f.url ? new URL(f.url).pathname : "/sitemap.xml", f.count);
}

/** 보안 6가지 */
export function securityItems(lang: Lang, r: FindCheckResult): FreeItem[] {
  const ko = lang === "ko";
  const l = pick(lang);
  const host = new URL(r.url).hostname;
  const NAME: Record<SecurityKey, string> = {
    https: l("암호화된 주소로 넘어가나요?", "Does it switch to the encrypted address?"),
    cert: l("인증서가 유효한가요?", "Is the certificate valid?"),
    hsts: l("‘항상 https’ 설정이 켜져 있나요?", "Is “always use https” on?"),
    csp: l("허락하지 않은 스크립트를 막나요?", "Are unapproved scripts blocked?"),
    nosniff: l("종류를 속인 파일을 브라우저가 막나요?", "Are disguised file types blocked?"),
    mail: l("메일 사칭을 막아 뒀나요?", "Is email spoofing blocked?"),
  };
  const say = (i: SecurityItem): { saw: string; fix?: FreeFix; note?: ItemNote } => {
    const skip = i.facts as { platform?: boolean; notOpened?: boolean };
    if (skip.platform) return { saw: l("다른 회사가 운영하는 곳이라 확인하지 않았어요.", "This site is run by another company, so we didn't check.") };
    if (skip.notOpened) return { saw: l("페이지를 보지 못해서 확인하지 못했어요.", "We couldn't see the page, so we couldn't check this.") };
    switch (i.key) {
      case "https": {
        const f = i.facts as SecurityFacts["https"];
        if (i.state === "ok") return { saw: f.closed ? l("http로는 열리지 않고 https로만 열려요.", "It doesn't answer over http, only over https.") : l("http로 열어도 https로 넘어갔어요.", "The http address redirected us to https.") };
        if (i.state === "na")
          return {
            saw: f.own
              ? l("MakerIndex가 자기 주소를 점검할 때는 http로 열어 볼 수 없어요.", "MakerIndex can't open its own address over http from here.")
              : f.timeout
                ? l("http로 열어 봤지만 제때 답이 없었어요.", "We tried the http address, but it didn't answer in time.")
                : l(`http로 열었더니 오류(${f.status})가 나와서 판단하지 못했어요.`, `The http address returned an error (${f.status}), so we can't tell.`),
          };
        return {
          saw: l("http로 열었더니 암호화되지 않은 채로 페이지가 나왔어요.", "The http address showed the page without encryption."),
          fix: {
            todo: l("http로 들어와도 https로 보내요", "Send http visitors to https"),
            why: l("암호화되지 않은 연결에서는 오가는 내용을 중간에서 보거나 바꿀 수 있어요.", "Without encryption, others on the network can read or change what's sent."),
            ask: l(`http://${host} 로 들어온 사람을 https 주소로 자동으로 보내 줘(301 리디렉션). 결제 알림이나 API를 받는 주소가 있으면 거기만 308로 보내 줘. 호스팅 설정에서 켜야 하면 어느 메뉴인지 알려 줘.`, `Redirect everyone who opens http://${host} to the https address (301). For any address that receives payment notices or API calls, use 308 instead. If that's a hosting setting, tell me where to turn it on.`) + guard(lang),
            who: "self",
          },
        };
      }
      case "cert":
        if (i.state === "ok") return { saw: l("유효해요. https로 문제없이 연결됐어요.", "It's valid. We connected over https without a problem.") };
        return {
          saw: l("인증서에 문제가 있어서 https로 연결하지 못했어요.", "We couldn't connect over https because of a certificate problem."),
          fix: {
            todo: l("https 인증서를 고쳐요", "Fix the https certificate"),
            why: l("브라우저가 경고를 띄워서 방문자가 들어오지 못하고, AI 로봇도 페이지를 열지 못해요.", "Browsers show a warning and turn visitors away, and AI crawlers can't open the page either."),
            ask: l(`https://${host} 의 인증서 문제를 찾아 줘. 기간이 지났는지, 도메인 이름이 맞는지 확인하고 새로 발급받는 순서를 알려 줘.`, `Find out what's wrong with the certificate on https://${host}. Check whether it has expired and whether the domain name matches, then tell me how to get a new one.`),
            who: "self",
          },
        };
      case "hsts": {
        const f = i.facts as SecurityFacts["hsts"];
        if (i.state === "ok") {
          if (f.tld) return { saw: l(`.${f.tld} 주소는 브라우저가 처음부터 https로만 열어요.`, `Browsers always open .${f.tld} addresses over https.`) };
          const d = f.days ?? 0;
          const short = d < 180 ? l(" 짧은 편이에요. 문제가 없으면 180일보다 길게 늘려 보세요.", " That's short. If nothing breaks, make it longer than 180 days.") : "";
          return { saw: (d < 1 ? l("이 설정(HSTS)이 켜져 있어요. 기간은 하루가 안 돼요.", "This setting (HSTS) is on, for less than a day.") : l(`이 설정(HSTS)이 켜져 있어요. 기간은 ${d}일이에요.`, `This setting (HSTS) is on, for ${d} ${d === 1 ? "day" : "days"}.`)) + short };
        }
        return {
          saw: f.off ? l("이 설정(HSTS)이 꺼져 있어요(max-age=0).", "This setting (HSTS) is switched off (max-age=0).") : l("이 설정(HSTS)이 없었어요.", "This setting (HSTS) was missing."),
          fix: {
            todo: l("‘항상 https’ 설정을 켜요", "Turn on “always use https”"),
            why: l("브라우저가 다음에도 암호화된 주소로만 접속하게 해 줘요.", "It tells browsers to use only the encrypted address on later visits."),
            ask: l(`${host}의 모든 응답에 Strict-Transport-Security 헤더를 넣어 줘. 먼저 짧은 기간으로 켜고, 문제가 없으면 기간을 늘려 줘. 하위 주소까지 적용하는 것(includeSubDomains)과 브라우저 목록에 등록하는 것(preload)은 나에게 먼저 물어봐 줘.`, `Add a Strict-Transport-Security header to every response from ${host}. Start with a short period, then lengthen it if nothing breaks. Ask me first before covering subdomains (includeSubDomains) or joining the browser list (preload).`) + guard(lang),
            who: "ai",
          },
        };
      }
      case "csp": {
        const f = i.facts as SecurityFacts["csp"];
        const frame = f.framed ? "" : l(" 다른 사이트가 내 페이지를 자기 화면에 끼워 넣는 것은 막지 않았어요.", " Other sites can still embed your page in theirs.");
        if (i.state === "ok") return { saw: l("허락한 스크립트만 실행돼요(CSP).", "Only approved scripts can run (CSP).") + frame };
        // 참고: 쓰는 사이트가 더 적고, 잘못 넣으면 방문 통계나 결제가 멈춘다(12/17 득실 조사 4장)
        return notes(lang).csp(host, f);
      }
      case "nosniff":
        if (i.state === "ok") return { saw: l("막는 설정이 켜져 있어요(nosniff).", "The setting that blocks them is on (nosniff).") };
        return {
          saw: l("막는 설정(nosniff)이 없었어요.", "The setting that blocks them (nosniff) was missing."),
          fix: {
            todo: l("위장한 파일을 막는 설정을 켜요", "Turn on the setting that blocks disguised files"),
            why: l("그림인 척하는 파일을 브라우저가 스크립트로 실행하지 않게 해요.", "It keeps browsers from running a file as a script when it claims to be something else."),
            ask: l(`${host}에서 파일마다 Content-Type이 맞는지 먼저 확인하고 틀린 것을 고쳐 줘. 그다음 모든 응답에 X-Content-Type-Options: nosniff 헤더를 넣어 줘.`, `On ${host}, first check that each file is sent with the right Content-Type and fix any that aren't. Then add an X-Content-Type-Options: nosniff header to every response.`) + guard(lang),
            who: "ai",
          },
        };
      case "mail": {
        const f = i.facts as SecurityFacts["mail"];
        if (i.state === "na") return { saw: f.hosted ? l("호스팅 회사가 준 주소라서 메일 설정을 바꿀 수 없어요.", "This address belongs to your hosting company, so you can't change its email records.") : l("공개된 DNS 기록을 읽지 못했어요.", "We couldn't read the public DNS records.") };
        const d = f.domain ?? host;
        if (i.state === "ok") return { saw: l(`${d}에 두 기록(SPF, DMARC)이 모두 있고, 사칭 메일을 걸러 내게 해 뒀어요.`, `${d} has both records (SPF and DMARC), and fake mail is set to be filtered.`) };
        const spf = f.spf ?? "missing", dmarc = f.dmarc ?? "missing";
        const bothGone = spf === "missing" && dmarc === "missing";
        const spfSaw = {
          ok: l("메일을 보내도 되는 서버를 적은 기록(SPF)은 있어요.", "The record of allowed senders (SPF) is there."),
          missing: l("메일을 보내도 되는 서버를 적은 기록(SPF)이 없었어요.", "The record of allowed senders (SPF) was missing."),
          many: l("메일을 보내도 되는 서버를 적은 기록(SPF)이 2개 이상이라 효력이 없어요.", "There is more than one record of allowed senders (SPF), which makes them invalid."),
          open: l("메일을 보내도 되는 서버를 적은 기록(SPF)이 누구나 보낼 수 있게 열려 있어요.", "The record of allowed senders (SPF) lets anyone send."),
        }[spf];
        const dmarcSaw = {
          ok: l("사칭 메일을 처리하는 기록(DMARC)은 있어요.", "The record for handling fake mail (DMARC) is there."),
          missing: l("사칭 메일을 처리하는 기록(DMARC)이 없었어요.", "The record for handling fake mail (DMARC) was missing."),
          many: l("사칭 메일을 처리하는 기록(DMARC)이 2개 이상이라 효력이 없어요.", "There is more than one record for handling fake mail (DMARC), which makes them invalid."),
          watch: l("사칭 메일을 처리하는 기록(DMARC)은 지켜보기만 하는 상태라서 막지는 않아요(p=none).", "The record for handling fake mail (DMARC) is in monitoring mode, so it doesn't block anything yet (p=none)."),
        }[dmarc];
        const todoNow: string[] = [];
        if (spf !== "ok") todoNow.push("SPF");
        if (dmarc === "missing" || dmarc === "many") todoNow.push("DMARC");
        // 참고: 기록은 다 있고 지켜보기만 하는 상태(p=none)는 메일 회사가 허용하는 정상 상태다
        if (!todoNow.length) return notes(lang).mail(d);
        const records = todoNow.join(ko ? "와 " : " and ");
        const ask = l(
          `${d} 도메인의 ${records} 기록을 올바르게 넣는 방법을 알려 줘. 내가 메일을 보내는 서비스가 무엇인지 먼저 물어봐 줘. 로그인 코드나 영수증처럼 자동으로 나가는 메일도 빠뜨리면 안 돼. 그다음 DNS 관리 화면에 넣을 값을 그대로 적어 줘. ${dmarc === "ok" || dmarc === "watch" ? "" : "DMARC는 지켜보기만 하는 설정(p=none)으로 시작하고, 막는 설정으로 바꾸는 것은 정상 메일이 모두 통과하는지 확인한 뒤에 하게 해 줘. "}이 도메인으로 메일을 보내지 않는다면 바로 모두 막는 값을 알려 줘.`,
          `Show me how to set up the ${records} ${todoNow.length > 1 ? "records" : "record"} for ${d} correctly. First ask me which services send my email, including automatic messages such as login codes and receipts. Then give me the exact values to enter in my DNS settings. ${dmarc === "ok" || dmarc === "watch" ? "" : "Start DMARC with monitoring only (p=none), and have me switch to blocking only after I've checked that all my real mail gets through. "}If I don't send email from this domain, give me values that block everything right away.`,
        );
        return {
          saw: bothGone ? l(`${d}에 메일을 보내도 되는 서버를 적은 기록(SPF)과 사칭 메일을 처리하는 기록(DMARC)이 모두 없었어요.`, `${d} has neither the record of allowed senders (SPF) nor the one for handling fake mail (DMARC).`) : `${spfSaw} ${dmarcSaw}`,
          fix: {
            todo: l("메일 사칭 방지 설정을 넣어요", "Add records that stop email spoofing"),
            why: l("다른 사람이 내 주소를 사칭해 보낸 메일을 메일 서비스가 걸러 낼 수 있어요.", "It lets mail services filter messages that pretend to come from your address."),
            ask,
            who: "self",
          },
        };
      }
    }
  };
  return r.security.map((i) => {
    const d = say(i);
    return { key: i.key, area: "security", state: d.note ? "info" : i.state, name: NAME[i.key], saw: d.saw, ...(i.state === "no" && d.fix ? { fix: d.fix } : {}), ...(d.note ? { note: d.note } : {}) };
  });
}
