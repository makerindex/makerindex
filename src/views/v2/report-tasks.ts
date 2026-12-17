// 조사 결과에서 「고칠 것」을 만든다(할 일 59). 결과에 나온 것만 권한다: 근거가 되는 결과가 없으면 그 일은 만들지 않는다.
// - 이미 등록했다고 한 검색 엔진에 또 등록하라고 하지 않는다. 등록했는지 모르면 권하지 않고 리포트에 「판단할 수 없어요」라고만 적는다.
// - Brave도 같다: Claude의 검색에 없고, 고객이 Brave 검색에 아직 주소를 보내지 않았다고 한 때만 보내라고 한다.
// - 「참고」(info)는 고칠 것으로 만들지 않는다. 봇 차단에 막혀 확인하지 못한 페이지(na에 fix가 있는 것)는 사이트 주인이 확인할 일로 넣는다(12/17 득실 조사).
// - 사람이 확인해서 적은 것(틀린 설명, 소개를 부탁할 글)은 조사 프로그램의 notes.json에서 온다.
import type { Lang } from "../../i18n";
import type { ReportData, ReportTask } from "../../lib/report";
import { type FreeItem, byImportance } from "./free-say";
import { withJosa } from "./ask-parts";
import { pick } from "./layout";

type Base = Omit<ReportData, "tasks" | "samples" | "tries">;
/** 소개를 부탁할 글(사람이 고름). url은 sources.top에 있는 것 */
export type Pitch = { url: string; what: string };

export function reportTasks(lang: Lang, d: Base, pitches: Pitch[] = []): ReportTask[] {
  const l = pick(lang), N = d.service.name, host = d.service.host;
  const items = d.site?.items ?? [];
  const fixes = (area: "page" | "security" | "scrape"): ReportTask[] =>
    byImportance(items.filter((i) => i.area === area && i.fix) as FreeItem[]).map((i) => ({
      key: `${area}:${i.key}`, area: area === "page" ? "read" : area, who: i.fix!.who, todo: i.fix!.todo, why: i.fix!.why, ask: i.fix!.ask, from: `${area}-check`,
    }));
  // 공개된 숨은 파일과 코드 속 키는 누가 먼저 가져가기 전에 바로 막아야 해서 맨 앞에 둔다(12/17)
  const urgent = (t: ReportTask) => t.key === "security:files" || t.key === "security:keys";
  const security = fixes("security");

  // 검색 엔진: 고객이 등록하지 않았다고 한 곳만, 연결해서 본 곳은 빠진 페이지가 있을 때만
  const engines: ReportTask[] = [];
  const map = items.find((i) => i.key === "sitemap")?.state === "ok";
  for (const [name, key, place] of [["Google", "google", l("Google Search Console", "Google Search Console")], ["Bing", "bing", l("Bing 웹마스터 도구", "Bing Webmaster Tools")]] as const) {
    const e = d.engines[key];
    if (e && "of" in e && e.of && e.n < e.of)
      engines.push({
        key: `search:${key}`, area: "search", who: "self", from: "search-check",
        todo: l(`${name}에 안 들어간 페이지 ${e.of - e.n}개를 확인해요`, `Check the ${e.of - e.n} ${e.of - e.n === 1 ? "page" : "pages"} missing from ${name}`),
        why: l(`사이트의 ${e.of}페이지 중 ${e.n}페이지만 등록돼 있어요.`, `Only ${e.n} of ${e.of} pages are indexed.`),
        how: l("검색에 꼭 나와야 하는 페이지만 골라 요청하세요. 중복 페이지, 로그인 뒤 화면, 내용이 거의 없는 페이지는 빠져 있는 것이 정상이에요. ", "Request only the pages that really need to be in search. It's normal for duplicates, pages behind a login and nearly empty pages to be left out. ") + (key === "google" ? l(`${place}에서 고른 주소를 하나씩 검사하고 「색인 생성 요청」을 누르세요.`, `In ${place}, inspect each address you picked and choose “Request indexing”.`) : l(`${place}의 「URL 제출」에 고른 주소를 넣으세요.`, `In ${place}, add the addresses you picked under “URL Submission”.`)),
      });
    // 등록했는지 모를 때(12/17부터 사이트의 확인 태그와 DNS로 찾고, 못 찾으면 모름): 확인해 보라고만 한다
    else if (!e && d.told[key] !== "yes")
      engines.push({
        key: `search:${key}`, area: "search", who: "self", from: "search-check",
        todo: d.told[key] === "no" ? l(`${name}에 사이트를 등록해요`, `Register your site with ${name}`) : l(`${name}에 사이트가 등록돼 있는지 확인해요`, `Check that your site is registered with ${name}`),
        why: d.told[key] === "no" ? l("아직 등록하지 않았다고 알려 주셨어요.", "You told us it isn't registered yet.") : l(`사이트에서 ${name} 등록 확인 표시(첫 화면의 확인 태그나 DNS 기록)를 찾지 못했어요. 다른 방법으로 이미 등록했다면 건너뛰어도 돼요.`, `We couldn't find a ${name} verification mark on your site (a tag on the home page or a DNS record). If you registered another way, you can skip this.`),
        how: l(`${place}에서 ${host}의 소유자임을 확인하고${map ? ", 사이트맵 주소를 제출하세요." : " 사이트를 추가하세요."}`, `In ${place}, verify that you own ${host}${map ? ", then submit your sitemap address." : " and add the site."}`),
      });
  }

  // AI의 검색에 없을 때
  const absent = d.searches.filter((s) => s.result === "out"), names = absent.map((s) => s.ai).join(l(", ", " and "));
  const rivals = Math.max(0, ...absent.map((s) => s.rivals.filter((r) => r.pages).length));
  const mention: ReportTask[] = absent.length
    ? [{
        key: "search:absent", area: "mention", who: "time", from: "search-check",
        todo: l("다른 사이트에 내 서비스를 소개하는 글을 늘려요", "Get your product mentioned on more sites"),
        why: l(`${names}의 검색에서 ${withJosa(host, "을", "를")} 따로 찾아도 나오지 않았어요.${rivals ? ` 비교 서비스 ${rivals}곳은 나왔어요.` : ""}`, `${host} didn't show up in ${names}'s search, even when we looked for it.${rivals ? ` ${rivals} of the products you compare with did.` : ""}`),
        how: l("로그인하지 않아도 읽을 수 있는 곳에 소개 글을 올리고, 만든 사람이라고 글 안에 밝히세요. 공식 사이트 주소는 읽는 사람에게 도움이 될 때만 넣으세요. 링크를 사거나 서로 맞바꾸면 검색에서 불이익을 받을 수 있어요. 커뮤니티라면 글쓰기 규칙을 먼저 확인하세요.", "Post where people can read without logging in, and say in the post that you made the product. Link to your official site only where it helps the reader. Buying or trading links can get you penalized in search. In communities, check the posting rules first."),
      }]
    : [];

  // Brave 검색은 Anthropic이 Claude의 웹 검색에 쓴다고 밝힌 곳 중 하나다
  const brave: ReportTask[] = absent.some((s) => s.ai === "Claude") && d.told.brave === "no"
    ? [{
        key: "search:brave", area: "search", who: "self", from: "search-check",
        todo: l("Brave 검색에 사이트 주소를 보내요", "Submit your site to Brave Search"),
        why: l("Claude의 검색에 내 사이트가 나오지 않았고, Brave 검색에는 아직 주소를 보내지 않았다고 알려 주셨어요. Brave 검색은 Anthropic이 Claude의 웹 검색에 쓴다고 밝힌 곳 중 하나예요.", "Your site didn't show up in Claude's search, and you told us you haven't submitted it to Brave Search yet. Brave Search is one of the providers Anthropic lists for Claude's web search."),
        how: l(`search.brave.com/submit-url에 ${host}의 첫 화면 주소를 넣고 「Submit」을 누르세요. 중요한 페이지는 한 번에 하나씩 더 넣을 수 있어요. 반영까지 며칠 걸릴 수 있어요.`, `At search.brave.com/submit-url, enter the home page address of ${host} and press Submit. You can add other key pages one at a time. It can take a few days to show up.`),
      }]
    : [];

  const asks: ReportTask[] = pitches.flatMap((p) => {
    const s = d.sources.top.find((x) => x.url === p.url);
    // 이름이 이미 있거나 열어 보지 못한 글에는 부탁하라고 하지 않는다
    if (!s || s.has !== "no" || s.mine || s.rival) return [];
    return [{
      key: `mention:${s.host}`, area: "mention" as const, who: "time" as const, from: "top-sources",
      todo: l(`자주 인용된 글에 ${withJosa(N, "을", "를")} 알려요: ${p.what}`, `Pitch ${N} to a page AI cites often: ${p.what}`),
      why: l(`AI가 이 글을 답 ${s.answers}개에서 인용했는데, 글에 ${withJosa(N, "이", "가")} 없어요.`, `AI cited this page in ${s.answers} ${s.answers === 1 ? "answer" : "answers"}, and it doesn't mention ${N}.`),
      how: l(`글을 쓴 사람에게 ${withJosa(N, "이", "가")} 무엇을 하는지와 공식 사이트 주소를 알려 주세요. 글에 넣을지는 글쓴이가 정해요.`, `Tell the author what ${N} does and give them your site's address. Whether to add it is up to them.`),
    }];
  });

  // 검색하고도 틀렸으면 페이지 글부터 고친다. 검색 없이 틀린 것은 고쳐도 바로 바뀌지 않아서 뒤에 둔다
  const wrong = d.naming?.fixes ?? [], live = !!d.naming?.by.some((b) => b.mode === "web" && b.wrong);
  const facts: ReportTask[] = wrong.length
    ? [{
        key: "facts:wrong", area: "facts", who: "ai", from: "name-check",
        todo: l("AI가 틀리게 말한 내용을 페이지에 분명히 적어요", "State clearly what AI got wrong"),
        why: l(`이름을 넣어 물은 답 중 ${d.naming!.wrong}개가 틀렸어요.`, `${d.naming!.wrong} of the answers about your product were wrong.`),
        ...(live ? {} : { how: l("모두 검색하지 않고 답할 때 틀렸어요. 페이지를 고쳐도 바로 바뀌지 않을 수 있지만, AI가 사이트를 읽을 때 맞는 내용을 찾을 수 있어요.", "All of them came from answers without search. Fixing the page may not change those soon, but AI will find the right facts when it reads your site.") }),
        ask: l(`${host} 첫 화면의 소개 글에 아래 사실이 글자로 분명히 나오게 고쳐 줘. 이미 있으면 첫 문단으로 올려 줘. 같은 낱말을 반복해서 채우지는 마. 없는 내용은 지어내지 마.\n${wrong.map((w) => `- ${w.fact}`).join("\n")}`, `On the home page of ${host}, make sure these facts are stated clearly in text. If they're already there, move them into the first paragraph. Don't stuff it with repeated keywords, and don't make anything up.\n${wrong.map((w) => `- ${w.fact}`).join("\n")}`),
      }]
    : [];

  return [...security.filter(urgent), ...fixes("page"), ...(live ? facts : []), ...engines, ...brave, ...mention, ...asks, ...(live ? [] : facts), ...security.filter((t) => !urgent(t)), ...fixes("scrape")];
}
