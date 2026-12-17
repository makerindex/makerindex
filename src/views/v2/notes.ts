// 「참고」: 잘못은 아니지만 바꾸면 얻는 것과 잃는 것이 함께 있는 점검 결과(시안 design/mockup-notes, 대표 「시안대로 만들어서 배포해 줘」 12/17).
// 한 줄에 짧은 의견, 확인한 것, 얻는 것, 잃는 것, 정하는 기준, 바꾸기로 했을 때만 여는 AI용 문장이 모두 있어야 한다(시험 advice.test.ts).
// 근거는 reports/점검 제안의 득실 조사 2026-12-17.md. 무료 점검과 조사 리포트, 샘플 리포트가 이 글을 함께 쓴다.
// 남의 사이트에서 온 글(주소, 이메일, 파일 이름)이 섞이니 화면에 넣을 때 esc()를 거친다.
import { GEMINI_TOKEN, TRAINING_SIGNAL } from "../../db/find-check";
import type { GatherKind } from "../../db/scrape-check";
import type { ScriptRule } from "../../db/security-check";
import type { Lang } from "../../i18n";
import type { ItemNote, ReportItem } from "../../lib/report";
import { withJosa } from "./ask-parts";
import { guard } from "./guard";
import { esc, ico, type L, pick } from "./layout";

/** saw: 확인한 것(전체 결과 목록에도 보임), note: 나머지 */
export type Noted = { saw: string; note: ItemNote };

/** 영어 목록은 마지막을 and로 잇는다(a, b and c) */
export const andList = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** 점검에서 나올 수 있는 참고의 글. 값은 실제로 본 것만 넣는다 */
export function notes(lang: Lang) {
  const l = pick(lang), care = guard(lang), names = (xs: string[]) => (lang === "ko" ? xs.join(", ") : andList(xs));
  // AI 학습·Gemini·Bing 글이 함께 쓰는 문장
  const futureAi = l("앞으로 나올 AI가 내 서비스를 학습할 수 있어요.", "Future AI models can learn about your product."), geminiApp = l("Gemini 앱이 답할 때 내 글을 참고할 수 있어요.", "The Gemini app can use your pages in its answers.");
  const learned = l("나중에 다시 막아도 이미 학습한 내용은 남을 수 있어요.", "If you block it again later, what was already learned may stay."), copilot = l("Copilot이 이 페이지의 글을 답에 옮겨 쓸 수 있어요.", "Copilot can reuse this page's text in its answers.");
  const sells = l("글이나 그림을 파는 사이트라서 AI 학습에 쓰이면 안 돼요.", "your content is what you sell, such as paid articles or artwork, and you don't want AI trained on it."), knowMe = l("앞으로 나올 AI가 내 서비스를 알면 좋겠어요.", "you want future AI models to know your product.");
  return {
    jsonld: (url: string): Noted => ({
      saw: l("검색 엔진에 서비스 종류를 알려 주는 표시(JSON-LD)를 찾지 못했어요.", "We didn't find the label (JSON-LD) that tells search engines what type of product this is."),
      note: {
        title: l("서비스 종류를 알려 주는 표시가 없어요", "There's no label for the type of product"),
        short: l("없어도 괜찮아요", "Fine without it"),
        how: l("넣으면", "adding it"),
        gain: [l("검색 엔진이 무엇을 하는 서비스인지 바로 알 수 있어요.", "Search engines can tell right away what your product does.")],
        lose: [l("가격이나 이름이 바뀔 때마다 이 표시도 함께 고쳐야 해요.", "You'll have to update it whenever your price or name changes.")],
        keep: l("AI 답에 나오는 것이 목표예요. 그 목표에는 이 표시가 꼭 필요하지 않아요.", "your goal is to show up in AI answers. You don't need this label for that."),
        act: l("넣으세요", "Add it"),
        change: l("검색 결과에 서비스 정보를 정확히 알리고 싶어요.", "you want search results to have the right facts about your product."),
        ask: l(`${url} 에 내 서비스에 맞는 종류의 구조화 데이터(JSON-LD)를 넣어 줘. 소프트웨어가 아니면 소프트웨어라고 적지 마. 페이지에 있는 내용으로만 쓰고, 가격은 공개했을 때만, 후기와 별점은 실제로 있을 때만 넣어 줘.`, `Add structured data (JSON-LD) to ${url} using the type that fits my product. If it isn't software, don't call it software. Use only what's on the page. Include a price only if it's public, and reviews or ratings only if they're real.`),
      },
    }),

    /** path: 열어 본 사이트맵 주소. count가 있으면 사이트맵은 있는데 이 페이지만 없는 것 */
    sitemap: (url: string, path: string, count?: number): Noted => {
      const origin = new URL(url).origin;
      if (count !== undefined)
        return {
          saw: l(`${path}에 적힌 주소 ${count.toLocaleString("en-US")}개 중에 이 페이지가 없어요.`, `${path} lists ${count.toLocaleString("en-US")} ${count === 1 ? "address" : "addresses"}, but not this page.`),
          note: {
            title: l("사이트맵에 이 페이지가 없어요", "This page isn't in your sitemap"),
            short: l("일부러 뺐다면 그대로 두세요", "Leave it if that's on purpose"),
            how: l("넣으면", "adding it"),
            gain: [l("검색 엔진이 이 페이지를 더 쉽게 찾고, 바뀐 것도 더 빨리 알아차려요.", "Search engines find this page, and notice changes to it, more easily.")],
            lose: [l("중복 페이지이거나 검색에서 뺀 페이지라면 검색 엔진에 엇갈린 신호를 줘요.", "If it's a duplicate, or a page you keep out of search, it sends mixed signals.")],
            keep: l("다른 페이지와 내용이 같거나, 검색에 나오지 않아도 돼요.", "it repeats another page, or it doesn't need to be in search."),
            act: l("넣으세요", "Add it"),
            change: l("검색에 따로 나와야 하는 페이지예요.", "this page should be in search on its own."),
            ask: l(`${origin} 의 사이트맵(${path})에 ${url} 을 넣어 줘. 검색에서 뺀 페이지(noindex)이거나 대표 주소가 다른 페이지로 되어 있으면 넣지 말고 나에게 먼저 알려 줘.`, `Add ${url} to the sitemap (${path}) on ${origin}. If the page is kept out of search (noindex) or its canonical address is another page, don't add it. Tell me first.`),
          },
        };
      return {
        saw: path === "/sitemap.xml" ? l("/sitemap.xml에서 사이트맵을 찾지 못했어요.", "We didn't find a sitemap at /sitemap.xml.") : l(`robots.txt에 적힌 ${path}에서 사이트맵을 찾지 못했어요.`, `robots.txt points to a sitemap at ${path}, but we didn't find one there.`),
        note: {
          title: l("사이트맵이 없어요", "There's no sitemap"),
          short: l("페이지가 적으면 없어도 괜찮아요", "Fine without one on a smaller site"),
          how: l("만들면", "adding one"),
          gain: [l("검색 엔진이 새 페이지와 링크가 적은 페이지를 더 쉽게 찾아요.", "Search engines find new pages, and pages with few links, more easily.")],
          lose: [l("페이지가 바뀔 때마다 함께 갱신해야 해요.", "It has to be updated whenever your pages change."), l("일부러 뺀 페이지까지 넣으면 검색 엔진에 엇갈린 신호를 줘요.", "Listing pages you keep out of search sends mixed signals.")],
          keep: l("페이지가 500개를 넘지 않고, 서로 링크로 이어져 있어요.", "you have fewer than about 500 pages, and they link to each other."),
          act: l("만드세요", "Add one"),
          change: l("페이지가 많거나, 새 사이트라서 링크해 준 곳이 거의 없어요.", "you have a lot of pages, or your site is new and few others link to it."),
          ask: l(`${origin} 의 사이트맵을 만들어 줘. 검색에 나와야 하는 페이지만 대표 주소로 넣고, 중복 주소, 로그인 뒤 화면, noindex로 뺀 페이지는 넣지 마. 페이지가 바뀌면 자동으로 갱신되게 하고, robots.txt에 사이트맵 주소를 적어 줘.`, `Create a sitemap for ${origin}. Include only pages that should be in search, using their canonical addresses. Leave out duplicates, pages behind a login and noindex pages. Have it update itself when pages change, and add its address to robots.txt.`),
        },
      };
    },

    canonical: (url: string, href: string): Noted => ({
      saw: l(`대표 주소(canonical)가 ${href} 로 적혀 있어요.`, `The canonical address is set to ${href}.`),
      note: {
        title: l("대표 주소가 같은 사이트의 다른 페이지예요", "The canonical address is another page on your site"),
        short: l("내용이 같으면 그대로 두세요", "Leave it if the pages match"),
        how: l("바꾸면", "changing it"),
        gain: [l("이 페이지가 검색에 따로 나올 수 있어요.", "This page can show up in search on its own.")],
        lose: [l("두 페이지의 내용이 같으면 검색 엔진이 어느 페이지를 보여 줄지 헷갈려요.", "If both pages say the same thing, search engines have to guess which one to show.")],
        keep: l("두 페이지의 내용이 같아요.", "the two pages have the same content."),
        act: l("바꾸세요", "Change it"),
        change: l("내용이 다르고, 따로 검색에 나와야 해요.", "the content is different, and this page should be in search too."),
        ask: l(`${url} 의 대표 주소(canonical)가 ${href} 로 되어 있어. 두 페이지의 내용이 같은지 비교해서 나에게 먼저 알려 줘. 같으면 그대로 두고, 따로 검색에 나와야 하는 페이지면 이 페이지의 주소로 바꿔 줘.`, `The canonical address of ${url} is ${href}. Compare the two pages and tell me first whether they say the same thing. If they do, leave it. If this page should be in search on its own, change the canonical to this page's address.`),
      },
    }),

    /** AI 학습을 막음(시안 design/mockup-notes/gaps.mjs). robots: robots.txt 주소, names: 막힌 이름, all: ChatGPT와 Claude를 모두, home: 첫 화면인가, open: 답을 찾는 로봇과 검색 로봇은 모두 들어오나 */
    training: (robots: string, f: { names: string[]; all: boolean; home: boolean; open: boolean }): Noted => {
      const n = f.names.length, one = n === 1, signal = f.names.includes(TRAINING_SIGNAL), bots = f.names.filter((x) => x !== TRAINING_SIGNAL).join(", ");
      const AI: Record<string, string> = { GPTBot: "ChatGPT", ClaudeBot: "Claude", [GEMINI_TOKEN]: "Gemini" }, ais = f.names.flatMap((x) => AI[x] ?? []);
      const saw = [
        l(`robots.txt에서 AI 학습을 ${f.all ? "" : "일부 "}막고 있어요(${bots}).`, `robots.txt blocks ${f.all ? "" : "some "}AI training (${bots}).`),
        signal ? l(`여러 AI 회사가 함께 쓰는 학습 거부 표시(${TRAINING_SIGNAL})도 있어요.`, `It also has the “no AI training” signal several AI companies share (${TRAINING_SIGNAL}).`) : "",
        f.open ? l("웹을 검색해서 하는 AI 답, Google 검색, AI 개요에는 그대로 나올 수 있어요.", "You can still appear in AI answers that search the web, in Google Search and in AI Overviews.") : "",
      ].filter(Boolean).join(" ");
      return {
        saw,
        note: {
          title: f.home
            ? l(`AI 학습이 ${f.all ? "" : "일부 "}막혀 있어요`, `${f.all ? "AI training" : "Some AI training"} is blocked on your site`)
            : l(`이 페이지는 AI 학습이 ${f.all ? "" : "일부 "}막혀 있어요`, `${f.all ? "AI training" : "Some AI training"} is blocked on this page`),
          short: l("AI에 알려지려면 여는 편이 좋아요", "Worth allowing if you want AI to know you"),
          how: l("열면", "allowing it"),
          gain: [
            signal ? futureAi : l(`앞으로 나올 ${ais.join(ais.length === 2 ? "와 " : ", ")}가 내 서비스를 학습할 수 있어요.`, `Future versions of ${andList(ais)} can learn about your product.`),
            ...(f.names.includes(GEMINI_TOKEN) ? [geminiApp] : []),
          ],
          lose: [l("내 글이 AI 학습에 쓰일 수 있어요.", "Your content may be used to train AI."), learned],
          keep: sells,
          act: l("여세요", "Allow it"),
          change: knowMe,
          ask: l(
            `${robots} 에서 AI 학습을 막는 규칙(${f.names.join(", ")})을 찾아 줘. 내가 쓴 것인지, Cloudflare 같은 서비스가 넣은 것인지 먼저 알려 줘. 내가 확인하면 ${["", "이것만", "이 두 개만", "이 세 개만", "이 네 개만"][n]} 열어 줘. 다른 규칙은 그대로 두고, 지금 숨겨 둔 주소는 이 로봇${one ? "" : "들"}에게도 계속 막아 줘. 서비스가 넣은 것이면 어느 메뉴에서 바꾸는지 알려 줘.`,
            one
              ? `Find the rule in ${robots} that blocks AI training (${bots}). First tell me whether I wrote it or a service such as Cloudflare added it. Once I confirm, allow only this one. Leave the other rules alone, and keep any paths hidden now hidden from this crawler too. If a service added the rule, tell me which menu to change it in.`
              : `Find the rules in ${robots} that block AI training (${f.names.join(", ")}). First tell me whether I wrote them or a service such as Cloudflare added them. Once I confirm, allow only these ${["", "", "two", "three", "four"][n]}. Leave the other rules alone, and keep any paths hidden now hidden from these crawlers too. If a service added the rules, tell me which menu to change them in.`,
          ),
        },
      };
    },

    /** Google-Extended만 막음 */
    gemini: (robots: string, open: boolean): Noted => ({
      saw: l(`robots.txt에서 Google-Extended를 막고 있어요.${open ? " Google 검색과 AI 개요에는 그대로 나올 수 있어요." : ""}`, `robots.txt blocks Google-Extended.${open ? " You can still appear in Google Search and AI Overviews." : ""}`),
      note: {
        title: l("Gemini가 내 글을 쓰지 못하게 되어 있어요", "Gemini can't use your site"),
        short: l("Gemini 답에 나오려면 여는 편이 좋아요", "Worth allowing if you want to be in Gemini's answers"),
        how: l("열면", "allowing it"),
        gain: [geminiApp, l("앞으로 나올 Gemini가 내 서비스를 학습할 수 있어요.", "Future versions of Gemini can learn about your product.")],
        lose: [l("내 글이 Gemini 학습에도 쓰일 수 있어요. 이 설정으로는 학습만 따로 막을 수 없어요.", "Your content may also be used to train Gemini. This setting can't block training alone."), learned],
        keep: sells,
        act: l("여세요", "Allow it"),
        change: l("Gemini에게 물어보는 사람에게도 내 서비스를 알리고 싶어요.", "you want people who ask Gemini to hear about you too."),
        ask: l(`${robots} 에서 Google-Extended를 막는 규칙을 찾아 줘. 내가 쓴 것인지, Cloudflare 같은 서비스가 넣은 것인지 먼저 알려 줘. 내가 확인하면 이 규칙만 열어 줘. 다른 규칙은 그대로 두고, 지금 숨겨 둔 주소는 계속 막아 줘.`, `Find the rule in ${robots} that blocks Google-Extended. First tell me whether I wrote it or a service such as Cloudflare added it. Once I confirm, allow only this one. Leave the other rules alone, and keep any paths hidden now hidden.`),
      },
    }),

    /** 공통 학습 거부 표시만 있음. own: ClaudeBot은 따로 허용해 둠, bing: Bing이 따르기 시작함(2027-02-01부터). Google이 따르기 시작하면 이 글을 고친다 */
    signal: (robots: string, f: { own?: boolean; bing: boolean }): Noted => {
      const claude = l("Claude는 따로 적어 둔 ClaudeBot 규칙을 따라요.", "Claude follows your separate ClaudeBot rule instead.");
      const who = f.bing
        ? f.own
          ? `${l("Bing이 이 표시를 따르고 있고, Google도 따를 예정이에요.", "Bing follows it, and Google plans to.")} ${claude}`
          : l("Claude와 Bing이 이 표시를 따르고 있고, Google도 따를 예정이에요.", "Claude and Bing follow it, and Google plans to.")
        : f.own
          ? `${l("Bing은 2027년 2월 1일부터, Google은 2027년 초부터 따를 예정이에요.", "Bing will follow it from February 1, 2027, and Google plans to in early 2027.")} ${claude}`
          : l("Claude는 따르기 시작했고, Bing은 2027년 2월 1일부터, Google은 2027년 초부터 따를 예정이에요.", "Claude has started to follow it. Bing will from February 1, 2027, and Google plans to in early 2027.");
      return {
        saw: `${l(`robots.txt에 여러 AI 회사가 함께 쓰는 표시(${TRAINING_SIGNAL})가 있어요.`, `robots.txt has a signal shared by several AI companies (${TRAINING_SIGNAL}).`)} ${who}`,
        note: {
          title: l("AI 학습에 쓰지 말라는 공통 표시가 있어요", "Your site carries the shared “no AI training” signal"),
          short: l("일부러 넣었다면 그대로 두세요", "Leave it if that's on purpose"),
          how: l("지우면", "removing it"),
          gain: [futureAi],
          lose: [l("내 글이 AI 학습에 쓰일 수 있어요.", "Your content may be used to train AI."), learned],
          keep: sells,
          act: l("지우세요", "Remove it"),
          change: knowMe,
          ask: l(`${robots} 에 AI 학습을 막는 표시(${TRAINING_SIGNAL})가 있어. 내가 쓴 것인지, 다른 서비스가 넣은 것인지 먼저 알려 줘. 내가 확인하면 이 표시만 지우고 다른 규칙은 그대로 둬.`, `${robots} has a signal that blocks AI training (${TRAINING_SIGNAL}). First tell me whether I wrote it or another service added it. Once I confirm, remove only this signal and leave the other rules alone.`),
        },
      };
    },

    /** Bing이 2027-03-01 전까지 「AI 답에 쓰지 말라」로 받아들이는 noarchive. 그대로 두면 막은 것이 풀리므로 날짜와 새 설정을 알린다. where: 찾은 곳, early: 사이트에 Bing의 새 설정이 이미 있어서 2027-02-01부터 따르지 않음 */
    noarchive: (url: string, where: ("meta" | "header")[], early = false): Noted => {
      const at = where.map((w) => (w === "meta" ? l("meta robots 태그", "the meta robots tag") : l("X-Robots-Tag 응답 헤더", "the X-Robots-Tag response header"))).join(l("와 ", " and "));
      const ko = early ? "2월" : "3월", en = early ? "February" : "March";
      const ends = early
        ? l(`사이트에 새 AI 설정이 이미 있어서, 2027년 2월 1일부터는 Bing이 noarchive를 따르지 않아요.`, "Your site already has one of the newer AI settings, so from February 1, 2027, Bing will no longer follow noarchive.")
        : l("2027년 3월 1일부터는 Bing이 이 설정을 따르지 않아요.", "From March 1, 2027, Bing will no longer follow it.");
      return {
        saw: l(`${at}에 noarchive가 있어요. 지금은 이 페이지가 Copilot 같은 Bing의 AI 답에 쓰이지 않아요. ${ends}`, `There's a noarchive setting in ${at}. For now, it keeps this page out of Bing's AI answers, such as Copilot. ${ends}`),
        note: {
          title: l("Bing의 AI 답에서 빠지는 설정(noarchive)이 있어요", "A setting keeps this page out of Bing's AI answers (noarchive)"),
          short: l(`2027년 ${ko} 1일 전에 정하세요`, `Decide before ${en} 1, 2027`),
          how: l("지금 빼면", "removing it now"),
          gain: [l(`${ko}까지 기다리지 않아도 Copilot이 답할 때 이 페이지를 쓸 수 있어요.`, `Copilot can use this page in its answers without waiting until ${en}.`)],
          lose: [copilot],
          keep: l(`AI 답에 나와도 괜찮지만 급하지 않아요. ${ko} 1일부터는 그대로 두어도 쓰일 수 있어요.`, `you don't mind being in AI answers but there's no rush. From ${en} 1, the page can be used anyway.`),
          act: l("빼세요", "Remove it"),
          change: l("지금부터 Copilot 답에 나오면 좋겠어요.", "you want this page in Copilot's answers now."),
          more: [l("계속 막으려면", "To keep it out"), l(`유료 글처럼 AI 답에 쓰이면 안 되는 페이지라면, ${ko} 1일 전에 Bing의 새 설정(ai-grounding)으로 바꾸세요.`, `If it's content like paid articles that shouldn't be used in AI answers, switch to Bing's new setting (ai-grounding) before ${en} 1.`)],
          ask: l(`${url} 의 ${at}에 noarchive가 있어. 이 페이지가 Bing의 AI 답에 나와도 되는지 나에게 먼저 물어봐 줘. 나와도 되면 noarchive만 지우고 다른 값은 그대로 둬. 계속 막아야 하면 noarchive는 그대로 두고 Bingbot용 새 설정(ai-grounding:disallow, ai-training:disallow)을 더해 줘. 그리고 2027년 ${ko} 1일 전에 내가 Bing Webmaster Tools에서 할 일을 알려 줘.`, `${url} has noarchive in ${at}. First ask me whether this page may appear in Bing's AI answers. If it may, remove only noarchive and leave the other values as they are. If it must stay out, keep noarchive, add the new settings for Bingbot (ai-grounding:disallow and ai-training:disallow), and tell me what I need to do in Bing Webmaster Tools before ${en} 1, 2027.`),
        },
      };
    },

    /** Bing의 새 설정(2027-02-01부터 따름). where: 찾은 곳 */
    grounding: (url: string, where: ("meta" | "header")[]): Noted => {
      const at = where.map((w) => (w === "meta" ? l("Bingbot용 meta 태그", "the Bingbot meta tag") : l("X-Robots-Tag 응답 헤더", "the X-Robots-Tag response header"))).join(l("와 ", " and "));
      return {
        saw: l(`${at}에 ai-grounding:disallow가 있어요. Bing 검색에는 그대로 나올 수 있지만, Copilot 같은 AI 답에는 이 페이지가 쓰이지 않아요.`, `There's ai-grounding:disallow in ${at}. You can still appear in Bing search, but this page isn't used in AI answers such as Copilot.`),
        note: {
          title: l("Bing의 AI 답에서 빼는 설정(ai-grounding)이 있어요", "A setting keeps this page out of Bing's AI answers (ai-grounding)"),
          short: l("일부러 넣었다면 그대로 두세요", "Leave it if that's on purpose"),
          how: l("빼면", "removing it"),
          gain: [l("Copilot이 답할 때 이 페이지를 쓰고 링크할 수 있어요.", "Copilot can use this page in its answers and link to it.")],
          lose: [copilot],
          keep: l("유료 글처럼 AI 답에 쓰이면 안 되는 페이지예요.", "it's content, like paid articles, that shouldn't be used in AI answers."),
          act: l("빼세요", "Remove it"),
          change: l("Copilot 같은 AI 답에도 이 페이지가 나오면 좋겠어요.", "you want this page to show up in AI answers such as Copilot."),
          ask: l(`${url} 의 ${at}에 ai-grounding:disallow가 있어. 일부러 넣은 것인지 나에게 먼저 물어봐 줘. 아니면 이 설정만 지우고 다른 값은 그대로 둬.`, `${url} has ai-grounding:disallow in ${at}. First ask me whether it's there on purpose. If not, remove only this setting and leave the other values as they are.`),
        },
      };
    },

    /** 없음, 기록만 함, 느슨함(끼워 넣은 스크립트나 모든 사이트를 허락), 스크립트는 제한하지 않음 */
    csp: (host: string, f: { have?: boolean; watching?: boolean; script?: ScriptRule; framed?: boolean }): Noted => {
      const watching = !f.have && !!f.watching, loose = !!f.have && (f.script === "inline" || f.script === "wide");
      const frame = f.framed ? "" : l(" 다른 사이트가 내 페이지를 자기 화면에 끼워 넣는 것은 막지 않았어요.", " Other sites can still embed your page in theirs.");
      const saw = watching
        ? l("스크립트 제한 설정(CSP)이 기록만 하는 상태라서 실제로 막지는 않아요.", "The script limit (CSP) is in report-only mode, so it doesn't block anything yet.")
        : loose
          ? f.script === "inline"
            ? l("스크립트 제한 설정(CSP)은 있지만, 페이지에 끼워 넣은 스크립트도 실행되게 열려 있어요(unsafe-inline).", "The script limit (CSP) is there, but it lets scripts injected into the page run (unsafe-inline).")
            : l("스크립트 제한 설정(CSP)은 있지만, 어느 사이트의 스크립트든 실행되게 열려 있어요.", "The script limit (CSP) is there, but it lets scripts from any site run.")
          : f.have
            ? l("보안 설정(CSP)은 있지만, 스크립트는 제한하지 않아요.", "The security setting (CSP) is there, but it doesn't limit scripts.")
            : l("허락한 스크립트만 실행하게 하는 설정(CSP)이 없었어요.", "The setting that allows only approved scripts (CSP) was missing.");
      const gain = [l("누군가 페이지에 나쁜 스크립트를 끼워 넣어도 실행되지 않게 막을 수 있어요.", "If someone slips a malicious script into your page, the browser can refuse to run it.")];
      const more = l("새 도구를 붙일 때마다 허용 목록에 더해야 해요.", "You'll have to add every new tool to the allowed list.");
      const test = l("막지 않고 기록만 하는 방식(Content-Security-Policy-Report-Only)으로 넣고, 무엇이 걸리는지 일주일 동안 모아서 알려 줘. 실제로 막는 설정으로 바꾸는 것은 그때 나에게 물어봐 줘.", "in record-only mode (Content-Security-Policy-Report-Only) and collect what it would have blocked for a week. Ask me then before you switch to blocking.");
      if (watching)
        return {
          saw: saw + frame,
          note: {
            title: l("스크립트 제한 설정이 기록만 하고 있어요", "Your script limit only records problems"),
            short: l("시험하는 중이면 이대로도 괜찮아요", "Fine while you're testing"),
            how: l("실제로 막으면", "turning on blocking"),
            gain,
            lose: [l("꼭 필요한 스크립트까지 막으면 방문 통계, 채팅 상담, 결제 창이 멈출 수 있어요.", "If it blocks a script you need, analytics, chat or checkout can break."), more],
            keep: l("무엇이 걸리는지 아직 지켜보는 중이에요.", "you're still watching what gets caught."),
            act: l("막으세요", "Turn on blocking"),
            change: l("꼭 필요한 스크립트가 기록에 걸리지 않는 것을 확인했어요.", "you've checked that no script you need gets caught."),
            ask: l(`${host}의 스크립트 제한 설정(CSP)이 기록만 하는 상태야. 지금까지 무엇이 걸렸는지 모아서 보여 줘. 꼭 필요한 스크립트가 걸려 있으면 허용 목록에 먼저 더해 줘. 실제로 막는 설정으로 바꾸는 것은 그다음에 나에게 물어봐 줘.`, `The script limit (CSP) on ${host} is in report-only mode. Show me what it has caught so far. If it caught any script we need, add that to the allowed list first. Then ask me before you switch to blocking.`) + care,
          },
        };
      return {
        saw: saw + frame,
        note: {
          title: loose ? l("스크립트 제한 설정이 느슨해요", "Your script limit is loose") : l("스크립트를 제한하는 설정이 없어요", "Nothing limits which scripts can run"),
          short: loose ? l("로그인이나 결제가 있으면 엄격한 편이 안전해요", "Safer to tighten if people log in or pay") : l("로그인이나 결제가 있으면 넣는 편이 안전해요", "Safer to add if people log in or pay"),
          how: loose ? l("엄격하게 바꾸면", "tightening it") : l("넣으면", "adding it"),
          gain,
          lose: [loose ? l("잘못 바꾸면 방문 통계, 채팅 상담, 결제 창이 멈출 수 있어요.", "Done wrong, it can break analytics, chat or checkout.") : l("잘못 넣으면 방문 통계, 채팅 상담, 결제 창이 멈출 수 있어요.", "Set up wrong, it can break analytics, chat or checkout."), more],
          keep: loose ? l("로그인도 결제도 없는 소개 사이트예요. 엄격하게 막지 않는 사이트가 더 많아요.", "it's a simple site with no login or payments. Most sites don't have a strict limit.") : l("로그인도 결제도 없는 소개 사이트예요. 이 설정이 없는 사이트가 더 많아요.", "it's a simple site with no login or payments. Most sites don't have this setting."),
          act: loose ? l("엄격하게 바꾸세요", "Tighten it") : l("넣으세요", "Add it"),
          change: l("로그인이나 결제가 있어요. 막지 않고 기록만 하는 방식으로 먼저 시험하세요.", "people log in or pay on your site. Test it first in a mode that only records problems."),
          ask: (loose
            ? l(`${host}의 스크립트 제한 설정(CSP)을 더 엄격하게 바꾸려고 해. 지금 설정은 그대로 두고, 지금 쓰는 스크립트와 외부 서비스 목록을 먼저 보여 줘. 그다음 새 설정은 실제로 ${test}`, `I want to tighten the script limit (CSP) on ${host}. Leave the current setting in place. First list the scripts and outside services the site uses. Then add the new setting ${test}`)
            : l(`${host}에 스크립트 제한 설정(CSP)을 넣으려고 해. 지금 쓰는 스크립트와 외부 서비스 목록을 먼저 보여 줘. 그다음 ${test}`, `I want to limit which scripts can run on ${host} (CSP). First list the scripts and outside services the site uses. Then add it ${test}`)) + care,
        },
      };
    },

    mail: (domain: string): Noted => ({
      saw: l(`${domain}에 두 기록(SPF, DMARC)이 모두 있고, 지켜보기만 하는 상태예요(p=none).`, `${domain} has both records (SPF and DMARC), in monitoring mode (p=none).`),
      note: {
        title: l("사칭 메일을 막지 않고 지켜보기만 해요", "Fake mail is monitored, not blocked"),
        short: l("이대로도 괜찮아요", "Fine as it is"),
        how: l("막으면", "blocking it"),
        gain: [l("내 주소를 사칭한 메일이 스팸함으로 가거나 버려져요.", "Mail that pretends to come from you goes to spam or gets rejected.")],
        lose: [l("빠뜨린 설정이 있으면 진짜 로그인 코드와 영수증 메일도 막힐 수 있어요.", "If you missed a setting, your real login codes and receipts can get blocked too.")],
        keep: l("어떤 서비스가 내 주소로 메일을 보내는지 아직 다 몰라요.", "you're not sure yet which services send mail from your address."),
        act: l("막으세요", "Block it"),
        change: l("로그인 코드와 영수증까지 모두 문제없이 통과하는 것을 확인했어요.", "you've checked that everything gets through, including login codes and receipts."),
        ask: l(`${domain}의 DMARC를 막는 설정으로 바꾸려고 해. 이 주소로 메일을 보내는 서비스를 나에게 모두 물어봐 줘. 로그인 코드나 영수증처럼 자동으로 나가는 메일도 통과하는지 확인하는 방법을 알려 줘. 모두 통과하면 스팸함으로 보내는 값(p=quarantine)부터 적어 줘. 아예 거절하는 값(p=reject)은 그다음에 나에게 물어봐 줘.`, `I want to switch DMARC for ${domain} from monitoring to blocking. Ask me for every service that sends mail from this address. Show me how to check that automatic mail, such as login codes and receipts, gets through. If it all does, give me the value that sends fakes to spam (p=quarantine) first. Ask me before moving on to rejecting them (p=reject).`),
      },
    }),

    /** 보안 연락처 파일: 없음, 기한이 지남, 연락처가 빠짐 */
    contact: (host: string, f: { expired?: string; noContact?: boolean }): Noted => {
      const visible = l("사이트에 문의할 곳이 이미 잘 보여요.", "your site already makes it easy to contact you.");
      if (f.expired)
        return {
          saw: l(`보안 연락처 파일(security.txt)은 있지만, 적어 둔 기한(${f.expired})이 지났어요.`, `The security contact file (security.txt) is there, but it expired on ${f.expired}.`),
          note: {
            title: l("보안 연락처 파일의 기한이 지났어요", "Your security contact file has expired"),
            short: l("계속 쓸 때만 갱신하세요", "Renew it only if you still use it"),
            how: l("갱신하면", "renewing it"),
            gain: [l("보안 문제를 발견한 사람이 지금도 쓰는 연락처라고 믿고 알릴 수 있어요.", "Anyone who finds a security problem can trust that the contact still works.")],
            lose: [l("스팸 신고가 계속 올 수 있어요.", "It can keep bringing spam reports."), l("다음 기한이 지나기 전에 또 갱신해야 해요.", "You have to renew it again before the next expiry date.")],
            keep: l("사이트에 문의할 곳이 이미 잘 보이고, 이 파일로는 연락받지 않아도 돼요.", "your site already makes it easy to contact you, and you don't need reports through this file."),
            act: l("갱신하세요", "Renew it"),
            change: l("이 파일을 보고 보내는 연락을 계속 받고 싶어요.", "you still want people to use this file to reach you."),
            ask: l(`${host}의 보안 연락처 파일(security.txt)에 적힌 기한(Expires)을 1년 안의 날짜로 바꿔 줘. 적힌 연락처를 지금도 쓰는지 나에게 먼저 물어봐 줘.`, `Change the Expires date in the security contact file (security.txt) on ${host} to one within a year. First ask me whether the contact in it is still right.`),
          },
        };
      const lose = [l("스팸 신고가 늘 수 있어요.", "It can bring spam reports."), l("파일에 적은 기한이 지나기 전에 갱신해야 해요.", "You have to update it before the expiry date in the file.")];
      const gain = [l("보안 문제를 발견한 사람이 어디로 알릴지 바로 알 수 있어요.", "Anyone who finds a security problem knows where to report it.")];
      const change = l("고객 자료를 다루거나, 개발자가 쓰는 서비스예요.", "you handle customer data, or developers use your product.");
      if (f.noContact)
        return {
          saw: l("보안 연락처 파일(security.txt)은 있지만, 연락처가 적혀 있지 않아요.", "The security contact file (security.txt) is there, but it has no contact in it."),
          note: {
            title: l("보안 연락처 파일에 연락처가 없어요", "Your security contact file has no contact"),
            short: l("연락받을 생각이 있을 때만 적으세요", "Add one only if you want reports"),
            how: l("적으면", "adding a contact"),
            gain,
            lose,
            keep: visible,
            act: l("적으세요", "Add one"),
            change,
            ask: l(`${host}의 보안 연락처 파일(security.txt)에 연락처(Contact)를 적어 줘. 연락처로 쓸 메일 주소는 나에게 먼저 물어봐 줘. 평소 쓰는 주소 말고 따로 만든 주소를 쓸 거야. 기한(Expires)도 1년 안의 날짜로 적혀 있는지 확인해 줘.`, `Add a Contact line to the security contact file (security.txt) on ${host}. Ask me which email address to use. It will be a separate one, not my everyday address. Also check that the Expires date is within a year.`),
          },
        };
      return {
        saw: l("보안 문제를 어디로 알릴지 적어 두는 파일(security.txt)이 없었어요.", "We didn't find security.txt, the file that says where to report a security problem."),
        note: {
          title: l("보안 연락처 파일이 없어요", "There's no security contact file"),
          short: l("없어도 괜찮아요", "Fine without it"),
          how: l("넣으면", "adding it"),
          gain,
          lose,
          keep: visible,
          act: l("넣으세요", "Add it"),
          change,
          ask: l(`${host}에 보안 연락처 파일(/.well-known/security.txt)을 만들어 줘. 연락처로 쓸 메일 주소는 나에게 먼저 물어봐 줘. 평소 쓰는 주소 말고 따로 만든 주소를 쓸 거야. 기한(Expires)은 1년 안으로 적어 줘.`, `Create a security contact file (/.well-known/security.txt) for ${host}. Ask me which email address to use. It will be a separate one, not my everyday address. Set the Expires date within a year.`),
        },
      };
    },

    /** maps: 받을 수 있던 지도의 주소, inline: 스크립트 안에 통째로 든 지도의 수 */
    sourcemap: (host: string, maps: string[], inline = 0): Noted => {
      const what = [...maps.slice(0, 2), ...(maps.length > 2 ? [l(`그 밖에 ${maps.length - 2}개`, `${maps.length - 2} more`)] : []), ...(inline ? [l(`스크립트 안에 통째로 든 지도 ${inline}개`, `${inline} embedded in ${inline === 1 ? "a script" : "scripts"}`)] : [])];
      const one = maps.length + inline === 1;
      return {
        saw: l(`원본 코드 지도(source map)를 누구나 받을 수 있어요: ${what.join(", ")}`, `Anyone can download your source ${one ? "map" : "maps"}: ${andList(what)}`),
        note: {
          title: l("원본 코드 지도가 공개되어 있어요", "Your source maps are public"),
          short: l("일부러 공개했다면 그대로 두세요", "Leave them if it's on purpose"),
          how: l("내리면", "taking them down"),
          gain: [l("정리되기 전의 원래 코드를 다른 사람이 쉽게 읽지 못해요.", "Other people can't easily read your original code.")],
          lose: [l("오류가 났을 때 코드의 어느 부분이 문제인지 찾기 어려워져요. 오류 추적 서비스에만 따로 올리면 괜찮아요.", "Errors get harder to trace back to your code, unless you upload the maps to your error tracking service.")],
          keep: l("오픈소스이거나, 일부러 공개했어요.", "your code is open source, or you publish the maps on purpose."),
          act: l("내리세요", "Take them down"),
          change: l("원래 코드를 보여 주고 싶지 않아요.", "you don't want people to read your original code."),
          ask: l(`${host}에 공개된 source map(.map 파일)을 내리려고 해. 오류 추적 서비스를 쓰는지 먼저 확인하고, 쓰면 그 서비스에만 올려 줘. 앞으로 배포할 때는 공개 서버에 올라가지 않게 해 줘.${inline ? " 스크립트 안에 통째로 든 지도도 빠지게 해 줘." : ""} 이미 공개된 파일은 목록을 보여 주고 내 확인을 받은 뒤에 내려 줘.`, `I want to take down the public source maps (.map files) on ${host}. First check whether we use an error tracking service. If we do, upload the maps only there. Keep them off the public server in future releases.${inline ? " Leave out maps embedded inside scripts too." : ""} For files that are already public, show me the list and wait for my OK before removing them.`),
        },
      };
    },

    email: (url: string, count: number, first: string): Noted => {
      const it = count > 1 ? "them" : "it";
      return {
        saw: l(`첫 화면에 이메일 주소 ${count}개가 글자로 적혀 있어요(${first}${count > 1 ? " 등" : ""}).`, `The home page shows ${count} email ${count === 1 ? "address" : "addresses"} as plain text (${first}${count > 1 ? " and more" : ""}).`),
        note: {
          title: l("이메일 주소가 글자로 적혀 있어요", count > 1 ? "Your email addresses are in plain text" : "Your email address is in plain text"),
          short: l("그대로 두어도 괜찮아요", "Fine as it is"),
          how: l("가리면", `hiding ${it}`),
          gain: [l("단순한 수집 로봇이 대부분 놓쳐서 스팸이 줄 수 있어요.", `Most simple scrapers miss ${it}, so you may get less spam.`)],
          lose: [l("스크립트로 가리면 AI가 연락처를 읽지 못할 수 있어요.", `If a script hides ${it}, AI may not be able to read ${it}.`)],
          keep: l("고객과 AI가 연락처를 바로 읽는 것이 더 중요해요.", "it matters more that customers and AI can read how to reach you."),
          act: l("가리세요", `Hide ${it}`),
          change: l("스팸이 이미 많이 와요. 사람과 AI는 그대로 읽는 방법으로 가리세요.", "you already get a lot of spam. Use a method that people and AI can still read."),
          ask: l(`${url} 의 이메일 글자를 HTML 문자 코드로 바꿔 줘. 화면에 보이는 모양과 메일 링크는 그대로 둬. 스크립트로 만들거나 문의 양식으로 바꾸지는 마.`, `On ${url}, write the email ${count > 1 ? "addresses" : "address"} in HTML character codes. Keep the way ${count > 1 ? "they look" : "it looks"} and the mail ${count > 1 ? "links" : "link"} the same. Don't build ${it} with a script or replace ${it} with a contact form.`),
        },
      };
    },

    emailHidden: (host: string): Noted => ({
      saw: l("Cloudflare의 이메일 가리기가 켜져 있어요.", "Cloudflare's email hiding is on."),
      note: {
        title: l("이메일 주소를 Cloudflare가 가리고 있어요", "Cloudflare hides your email address"),
        short: l("AI도 읽게 하려면 끄세요", "Turn it off if AI should read it"),
        how: l("끄면", "turning it off"),
        gain: [l("자바스크립트를 실행하지 않는 AI도 연락처를 읽을 수 있어요.", "AI that doesn't run JavaScript can read how to reach you.")],
        lose: [l("수집 로봇도 주소를 읽어서 스팸이 늘 수 있어요.", "Scrapers can read it too, so you may get more spam.")],
        keep: l("스팸이 많이 와서 켜 두었어요.", "you turned it on because of spam."),
        act: l("끄세요", "Turn it off"),
        change: l("AI가 고객에게 연락처를 알려 주면 좋겠어요.", "you want AI to tell customers how to reach you."),
        ask: l(`Cloudflare에서 ${host}의 이메일 가리기(Email Address Obfuscation)를 끄는 순서를 하나씩 알려 줘. 끈 다음에 이메일 주소가 화면에 제대로 보이는지 확인하는 방법도 알려 줘.`, `Walk me through turning off Email Address Obfuscation for ${host} in Cloudflare. Then show me how to check that the address still shows up correctly.`),
      },
    }),

    internal: (url: string, hosts: string[]): Noted => {
      // localhost와 사설 주소는 방문자에게 아예 열리지 않아서, 「시험 서버에 로그인을 거세요」가 맞지 않는다
      const dead = hosts.filter((h) => /^(?:localhost|[\d.]+)$/.test(h)), one = hosts.length === 1, it = one ? "it" : "them";
      const saw = l(`페이지나 스크립트에 개발용 주소가 있어요: ${names(hosts)}`, `The page or its scripts mention ${one ? "a development address" : "development addresses"}: ${names(hosts)}`);
      if (dead.length === hosts.length)
        return {
          saw,
          note: {
            title: l("방문자에게 열리지 않는 개발용 주소가 있어요", one ? "There's a development address visitors can't open" : "There are development addresses visitors can't open"),
            short: l("예시로 적은 것이면 그대로 두세요", one ? "Leave it if it's an example" : "Leave them if they're examples"),
            how: l("바꾸면", `replacing ${it}`),
            gain: [l("눌러도 열리지 않는 링크나 실패하는 요청이 없어져요.", "Links and requests that can't work for visitors go away.")],
            lose: [l("개발자 문서에 예시로 적은 주소라면 설명이 틀려져요.", one ? "If it's an example in your developer docs, the instructions become wrong." : "If they're examples in your developer docs, the instructions become wrong.")],
            keep: l("설명에 예시로 적었거나, 실행되지 않는 코드에 남은 주소예요.", one ? "it's an example in your docs, or left over in code that never runs." : "they're examples in your docs, or left over in code that never runs."),
            act: l("바꾸세요", `Replace ${it}`),
            change: l("실제 링크나 요청에 쓰이는 주소예요.", one ? "it's used in a real link or request." : "they're used in real links or requests."),
            ask: l(`${url} 의 페이지나 스크립트에 이 주소가 보여: ${names(hosts)}. 어디에 쓰이는지 먼저 찾아 줘. 실제 링크나 요청에 쓰이면 서비스 주소로 바꿔 줘. 설명에 예시로 적은 것이거나 실행되지 않는 코드면 그대로 둬.`, `The page or scripts of ${url} mention ${names(hosts)}. First find where ${one ? "it's used. If it's in a real link or request, replace it with the live address. If it's an example in the docs, or in code that never runs, leave it." : "they're used. Replace any in a real link or request with the live address. Leave any that are examples in the docs or in code that never runs."}`) + care,
          },
        };
      return {
        saw,
        note: {
          title: l("개발용 주소가 보여요", one ? "A development address is visible" : "Development addresses are visible"),
          short: l("공개용이면 그대로 두세요", one ? "Leave it if it's meant to be public" : "Leave them if they're meant to be public"),
          how: l("빼면", `removing ${it}`),
          gain: [l("시험 서버의 주소가 드러나지 않아요.", "Your test server's address stays private.")],
          lose: [l("공개 체험 화면이나 개발자 문서의 링크라면 고객이 들어갈 길이 끊겨요.", one ? "If it links to a public demo or developer docs, customers can't get to it from here anymore." : "If they link to a public demo or developer docs, customers can't get to those from here anymore.")],
          keep: l("공개 체험 화면이나 개발자 문서예요.", one ? "it's a public demo or developer docs." : "they lead to a public demo or developer docs."),
          act: l("빼세요", `Remove ${it}`),
          change: l("시험 서버예요. 로그인부터 걸고 나서 주소를 빼세요.", one ? "it's a test server. Put it behind a login first, then remove the address." : "they lead to a test server. Put it behind a login first, then remove the addresses."),
          ask: l(`${url} 의 페이지나 스크립트에 이 주소가 보여: ${names(hosts)}. 누구에게나 열리는지 먼저 확인해 줘. 시험 서버면 로그인을 걸고, 적힌 주소는 실제 서비스 주소로 바꿔 줘. 공개 체험 화면이나 개발자 문서면 그대로 둬.${dead.length ? ` ${dead.join(", ")}처럼 방문자에게 열리지 않는 주소는 실제 링크나 요청에 쓰일 때만 서비스 주소로 바꿔 줘.` : ""}`, `The page or scripts of ${url} mention ${names(hosts)}. First check whether anyone can open ${it}. ${one ? "If it's a test server, put it behind a login and replace the address with the live one. If it's a public demo or developer docs, leave it." : "Put any test server behind a login and replace its address with the live one. Leave public demos and developer docs as they are."}${dead.length ? ` Visitors can't open ${andList(dead)}, so replace ${dead.length === 1 ? "that one" : "those"} only where a real link or request uses ${dead.length === 1 ? "it" : "them"}.` : ""}`) + care,
        },
      };
    },

    /** 막지 않은 경우. open: 들어올 수 있는 로봇, missing: robots.txt가 없음 */
    seobots: (host: string, open: string[], missing = false): Noted => {
      const some = open.slice(0, 3), two = open.slice(0, 2);
      return {
        saw: missing ? l(`robots.txt가 없어서 ${some.join(", ")} 같은 로봇이 모두 들어와요.`, `There's no robots.txt, so crawlers such as ${andList(some)} all get in.`) : l(`robots.txt가 ${some.join(", ")} 같은 로봇을 막지 않아요.`, `robots.txt lets in crawlers such as ${andList(some)}.`),
        note: {
          title: l("경쟁사 분석 도구의 로봇이 들어와요", "Competitor research crawlers get in"),
          short: l("그대로 두어도 괜찮아요", "Fine as it is"),
          how: l("막으면", "blocking them"),
          gain: [l("이 도구들이 내 페이지를 직접 읽지 않아요.", "These tools stop reading your pages directly."), l("로봇 방문이 줄어요.", "You get fewer crawler visits.")],
          // Yep은 AhrefsBot이 모은 글로 답하는 검색이라, AhrefsBot이 아직 들어올 때만 잃을 것이 있다
          lose: [...(open.includes("AhrefsBot") ? [l("AI용 검색 Yep에서 빠질 수 있어요.", "You may drop out of Yep, a search engine used by AI.")] : []), l("이런 도구로 나를 찾는 협력사에게 덜 보여요.", "Partners who use these tools will see less of you.")],
          keep: l("로봇 때문에 사이트가 느려지지 않아요. 막아도 검색 순위와 다른 사이트가 건 링크는 그대로 보여요.", "they don't slow your site down. Blocking them doesn't hide your search rankings or the links other sites give you."),
          act: l("막으세요", "Block them"),
          change: l("로봇이 너무 자주 와서 사이트가 느려져요.", "they visit so often that your site slows down."),
          ask: l(`${host}의 방문 기록에서 ${two.join(", ")} 같은 분석 로봇이 얼마나 자주 오는지 먼저 알려 줘. 사이트가 느려질 만큼 많으면 ${missing ? "robots.txt를 만들어서" : "robots.txt에서"} 그 로봇만 막아 줘. 검색 로봇과 AI 로봇은 막지 마.`, `Check the visit logs of ${host} and tell me how often research crawlers such as ${andList(two)} come. If it's enough to slow the site down, ${missing ? "create a robots.txt that blocks only those crawlers" : "block only those crawlers in robots.txt"}. Don't block search or AI crawlers.`) + care,
        },
      };
    },

    seobotsBlocked: (host: string, blocked: string[]): Noted => ({
      saw: l(`robots.txt에서 ${blocked.join(", ")}을 막았어요.`, `robots.txt blocks ${andList(blocked)}.`),
      note: {
        title: l("경쟁사 분석 도구의 로봇을 막아 두었어요", "You block competitor research crawlers"),
        short: l("열어 두는 편이 나아요", "Better to let them in"),
        how: l("다시 열면", "letting them in"),
        gain: [...(blocked.includes("AhrefsBot") ? [l("AI용 검색 Yep에 나올 수 있어요.", "You can show up in Yep, a search engine used by AI.")] : []), l("이런 도구로 협력할 곳을 찾는 사람에게 더 잘 보여요.", "People who look for partners with these tools see more of you.")],
        lose: [l("이 도구들이 내 페이지를 직접 읽어요.", "These tools read your pages directly."), l("로봇 방문이 늘어요.", "You get more crawler visits.")],
        keep: l("로봇이 너무 자주 와서 사이트가 느려진 적이 있어요.", "they visited so often that your site slowed down."),
        act: l("다시 여세요", "Let them in"),
        change: l("로봇 때문에 사이트가 느려진 적이 없어요. 막아 두어도 검색 순위와 다른 사이트가 건 링크는 그대로 보여요.", "they've never slowed your site down. Blocking them doesn't hide your search rankings or the links other sites give you."),
        ask: l(`${host}의 robots.txt를 ${blocked.join(", ")}이 들어올 수 있게 고쳐 줘. 다른 로봇의 규칙은 그대로 둬.`, `Change robots.txt for ${host} so that ${andList(blocked)} can get in. Leave the rules for other crawlers as they are.`) + care,
      },
    }),

    copy: (host: string, f: { tried?: number; pages?: number; minutes?: number }): Noted => {
      const min = f.minutes ?? 1;
      return {
        saw: l(`사이트맵의 페이지 ${f.tried}개를 다섯 개씩 가져갔는데 한 번도 늦추지 않았어요. 이 속도면 ${f.pages}페이지를 모두 받는 데 ${min}분쯤 걸려요.`, `We fetched ${f.tried} sitemap pages five at a time and were never slowed down. At that speed, all ${f.pages} pages take about ${min} ${min === 1 ? "minute" : "minutes"}.`),
        note: {
          title: l("한꺼번에 가져가도 늦추지 않아요", "Nothing slows down bulk copying"),
          short: l("부담이 될 때만 늦추세요", "Slow it down only if it's a burden"),
          how: l("늦추면", "slowing it down"),
          gain: [l("한 곳에서 많은 페이지를 빠르게 가져가기 어려워져요.", "It's harder for one visitor to copy lots of pages quickly."), l("사이트의 부담이 줄어요.", "Your site carries less load.")],
          lose: [l("기준이 너무 엄격하면 검색·AI 로봇이나, 회사처럼 인터넷을 함께 쓰는 방문자까지 걸려요.", "If the limit is too strict, it also catches search and AI crawlers, or people who share an office connection.")],
          keep: l("공개한 글이 널리 읽히는 것이 더 중요해요.", "it matters more that your public pages are widely read."),
          act: l("늦추세요", "Slow it down"),
          change: l("로봇 때문에 사이트가 느려지거나, 큰 목록처럼 통째로 가져가면 곤란한 자료가 있어요.", "crawlers slow your site down, or you have something like a large directory you don't want copied whole."),
          ask: l(`${host}에서 한 곳(IP)이 1분에 너무 많은 페이지를 열면 잠깐 늦추는 설정을 넣어 줘. 확인된 검색 로봇과 AI 로봇은 늦추지 말고, 기준은 넉넉하게 잡아 줘. 처음에는 막지 말고 기록만 해서 누가 걸리는지 보여 줘.`, `On ${host}, briefly slow down any single address (IP) that opens too many pages in a minute. Don't slow verified search and AI crawlers, and keep the limit generous. At first, only record who would be caught and show me.`) + care,
        },
      };
    },

    /** kinds: 공개된 페이지 종류, emails: 가져온 페이지에서 찾은 이메일 주소 수 */
    gather: (host: string, kinds: GatherKind[], emails = 0): Noted => {
      const KIND: Record<GatherKind, string> = { pricing: l("요금", "pricing"), customers: l("고객 사례", "customer stories"), team: l("팀·채용 정보", "team or job pages"), docs: l("API 문서", "API docs") };
      const pricing = kinds.includes("pricing"), customers = kinds.includes("customers"), shown = kinds.map((k) => KIND[k]);
      const all = [...shown, ...(emails ? [l("이메일 주소", emails === 1 ? "email address" : "email addresses")] : [])], one = all.length === 1 && (pricing || emails === 1);
      // 요금과 고객 사례가 / 요금이 / 요금, 고객 사례, API 문서가
      const said = withJosa(all.length === 2 ? `${withJosa(all[0]!, "과", "와")} ${all[1]}` : all.join(", "), "이", "가");
      const lose = [
        ...(pricing ? [l("AI가 요금을 몰라서 답에서 빼거나 틀리게 말할 수 있어요.", "AI may leave your price out of its answer or get it wrong."), l("고객이 다른 서비스와 비교하기 어려워요.", "Customers can't compare you with other products as easily.")] : []),
        ...(customers && !pricing ? [l("고객이 믿고 고를 만한 사례를 보지 못해요.", "Customers lose the examples that help them trust you.")] : []),
        ...(kinds.includes("docs") ? [l("개발자와 AI가 사용법을 읽지 못해요.", "Developers and AI can't read how to use it.")] : []),
        ...(kinds.includes("team") && !pricing ? [l("함께 일할 사람이 회사를 알아보기 어려워요.", "People who might join you can't learn about your team as easily.")] : []),
        ...(emails && !pricing ? [l("고객과 AI가 연락처를 찾기 어려워요.", "Customers and AI have a harder time finding how to reach you.")] : []),
      ];
      return {
        saw: l(`경쟁사가 모아 갈 만한 공개 정보예요: ${[...shown, ...(emails ? [`이메일 주소 ${emails}개`] : [])].join(", ")}.`, `Public information a competitor might collect: ${andList([...shown, ...(emails ? [`${emails} email ${emails === 1 ? "address" : "addresses"}`] : [])])}.`),
        note: {
          title: l(`${said} 공개되어 있어요`, `Your ${andList(all)} ${one ? "is" : "are"} public`),
          short: pricing ? l("요금은 보이는 편이 좋아요", "It helps to keep pricing visible") : l("고객에게 필요한 것은 그대로 두세요", "Keep what customers need"),
          how: l("숨기면", one ? "hiding it" : "hiding them"),
          gain: [pricing && customers ? l("경쟁사가 요금과 고객 이름을 모아 가기 어려워져요.", "It's harder for competitors to collect your prices and customer names.") : l("경쟁사가 이 정보를 모아 가기 어려워져요.", "It's harder for competitors to collect this information.")],
          lose,
          keep: pricing ? l("AI와 고객에게 요금을 알리고 싶어요.", "you want AI and customers to know your price.") : l("고객과 AI가 이 정보를 읽는 것이 더 중요해요.", "it matters more that customers and AI can read this."),
          act: l("숨기세요", one ? "Hide it" : "Hide them"),
          change: customers ? l("공개를 허락받지 않은 고객 이름이나 계약 조건이 섞여 있어요. 그 부분만 숨기세요.", "some customer names or contract terms were published without permission. Hide only those.") : l("공개할 생각이 없던 내용이 섞여 있어요. 그 부분만 숨기세요.", "something you never meant to publish is in there. Hide only that part."),
          ask: !shown.length
            ? l(`${host}에 공개된 이메일 주소를 목록으로 보여 줘. 고객이 연락할 주소는 그대로 둬. 나머지 중에서 무엇을 뺄지는 내가 정할게.`, `List the email addresses that are public on ${host}. Leave the ones customers use to reach us. I'll decide which of the others to remove.`)
            : customers
              ? l(`${host}의 ${pricing ? "요금과 고객 사례" : "고객 사례"} 페이지에 적힌 고객 이름과 계약 조건을 목록으로 보여 줘. 무엇을 숨길지는 내가 정할게.${pricing ? " 요금표는 그대로 둬." : ""}`, `List the customer names and contract terms on the ${pricing ? "pricing and customer story" : "customer story"} pages of ${host}. I'll decide what to hide.${pricing ? " Leave the pricing table as it is." : ""}`)
              : l(`${host}의 공개 페이지(${shown.join(", ")})에서 경쟁사에 알리지 않아도 되는 내용을 목록으로 보여 줘. 무엇을 숨길지는 내가 정할게.${pricing ? " 요금표는 그대로 둬." : ""}`, `Go through the public pages on ${host} (${andList(shown)}) and list anything competitors don't need to see. I'll decide what to hide.${pricing ? " Leave the pricing table as it is." : ""}`),
        },
      };
    },
  };
}

type Row = Pick<ReportItem, "key" | "area" | "saw"> & { note?: ItemNote };
type NotedRow = Row & { note: ItemNote };
/** 참고 글이 있는 것만. 12/17 전에 만든 리포트에는 글이 없어서 예전처럼 목록에만 보인다 */
export const withNotes = <T extends Row>(xs: T[]) => xs.filter((i): i is T & { note: ItemNote } => !!i.note);

/** 점검 목록에서 참고 글로 가는 링크. 누르면 그 줄이 펼쳐진다(layout.ts의 V2_JS) */
export const noteJump = (l: L, key: string) => `<a class="nt-jump" href="#note-${esc(key)}">${l("얻는 것과 잃는 것 보기", "See what you gain and lose")}${ico("down")}</a>`;

/** 참고 한 줄. 접힌 채로도 짧은 의견이 보인다 */
function noteRow(l: L, i: NotedRow, open: boolean) {
  const n = i.note, id = esc(i.key);
  const area = { page: l("페이지", "Page"), security: l("보안", "Security"), scrape: l("수집 로봇", "Scrapers") }[i.area];
  const side = (cls: string, sign: string, h: string, xs: string[]) => `<div class="nt-side ${cls}"><h4><i aria-hidden="true">${sign}</i>${h}</h4><ul>${xs.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
  const how = esc(n.how), act = esc(n.act);
  return `<details class="nt" id="note-${id}"${open ? " open" : ""}><summary><span class="nt-mark" aria-hidden="true">i</span><span class="nt-name"><span><span class="tag">${area}</span><small>${esc(n.short)}</small></span><b>${esc(n.title)}</b></span></summary>
<div class="nt-body"><p><strong>${l("확인한 것", "What we saw")}</strong> ${esc(n.saw ?? i.saw)}</p>
<div class="nt-two">${side("gain", "+", l(`${how} 얻는 것`, `What you gain by ${how}`), n.gain)}${side("lose", "−", l(`${how} 잃는 것`, `What you lose by ${how}`), n.lose)}</div>
<dl class="nt-pick"><div><dt>${l("이럴 때는 그대로 두세요", "Leave it as is if")}</dt><dd>${esc(n.keep)}</dd></div><div><dt>${l(`이럴 때는 ${act}`, `${act} if`)}</dt><dd>${esc(n.change)}</dd></div>${n.more ? `<div><dt>${esc(n.more[0])}</dt><dd>${esc(n.more[1])}</dd></div>` : ""}</dl>
<details class="nt-ask"><summary>${ico("chat")}${l("바꾸기로 했다면, 내 AI에게 줄 문장", "Decided to change it? Message for your AI")}</summary><div class="nt-box"><p id="note-ask-${id}">${esc(n.ask)}</p><button class="btn with-js" type="button" data-copy="note-ask-${id}" data-toast="${l("문장을 복사했어요. 내 AI에게 붙여 넣으세요.", "Copied. Paste it to your AI.")}">${ico("copy")}<span>${l("문장 복사", "Copy the message")}</span></button></div></details></div></details>`;
}

/** 첫 줄만 펼쳐 둔다 */
export const noteList = (l: L, xs: NotedRow[]) => `<div class="panel nt-list">${xs.map((i, x) => noteRow(l, i, !x)).join("\n")}</div>`;

/** 조사 리포트(05 고칠 것 아래). fixes: 고칠 것의 수 */
export function reportNotes(l: L, items: Row[], fixes: number): string {
  const xs = withNotes(items);
  if (!xs.length) return "";
  const n = xs.length;
  return `<div class="nt-block" id="notes"><div class="section-head"><h3>${l(`참고 ${n}가지: 바꿀지 말지는 보고 정하세요`, `${n} to note: change it or leave it`)}</h3><p>${
    n === 1
      ? l(`잘못된 것은 아니${fixes ? `라서 고칠 것 ${fixes}건에는 넣지 않았어요` : "에요"}. 바꾸면 얻는 것과 잃는 것을 나란히 적었어요.`, `It isn't a mistake${fixes ? `, so it's not among the ${fixes === 1 ? "things to fix" : `${fixes} fixes`}` : ""}. See what you'd gain and what you'd lose.`)
      : l(`잘못된 것은 아니${fixes ? `라서 고칠 것 ${fixes}건에는 넣지 않았어요` : "에요"}. 바꾸면 얻는 것과 잃는 것을 나란히 적었어요.`, `None of these is a mistake${fixes ? `, so they're not among the ${fixes === 1 ? "things to fix" : `${fixes} fixes`}` : ""}. See what you'd gain and what you'd lose.`)
  }</p></div>
${noteList(l, xs)}</div>
`;
}
