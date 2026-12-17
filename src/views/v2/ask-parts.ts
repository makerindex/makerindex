// 무료 점검 결과의 「AI 답」 부분(개편안 5-7 · 할 일 55 ⑤). 질문 확인(ready) → 묻는 중(asking) → 답이 온 뒤(done)로 같은 자리에서 바뀐다. 화면 전체는 checked.ts가 만든다.
// 한 번씩만 물은 답이라 점수, 비율, 순위는 만들지 않는다. 바깥에서 온 글(이름, 질문, AI 답, 출처)은 반드시 esc()를 거친다.
import type { Lang } from "../../i18n";
import { mentions, nameFinder } from "../../lib/mention";
import { FREE_CHECK, MODELS, prices } from "../../lib/plans";
import { CHECK_PATH } from "../find-check";
import { hasBatchim } from "../tool-answer";
import { esc, ico, pick, urlFor } from "./layout";
import { note, section } from "./parts";

/** 무료 점검에서 묻는 모델. 화면의 순서(ChatGPT, Claude, Gemini)이기도 하다 */
export const USED = Object.keys(FREE_CHECK.models).map((id) => MODELS.find((m) => m.id === id)!);
/** 모델 하나에 묻는 질문 수(이름 없이 묻는 질문과 이름을 넣은 질문 1개) */
export const ASKS = FREE_CHECK.questions;

/** text가 없으면 답을 받지 못한 것 */
export type AskedAnswer = { ai: string; searched: boolean; text: string | null; sources: string[] };
/** others는 답에 나온 다른 서비스 이름. answers는 USED와 같은 순서 */
export type Asked = { q: string; answers: AskedAnswer[]; others: string[] };
export type AskedResult = { name: string; host: string; date: string; again: string; questions: Asked[]; about: Asked };

export type AskError = "person" | "name" | "short" | "named" | "day";
export type AskView =
  | { stage: "ready"; name: string; questions: string[]; seal: string; siteKey: string; error?: AskError }
  | { stage: "closed"; name: string; why: "site" | "month"; again: string }
  | { stage: "asking"; name: string; got: number[]; next: string }
  | { stage: "done"; name: string; asked: AskedResult; link: string; failed: boolean };

/** 이/가, 을/를 붙인 이름(글자 그대로, esc 전) */
export const withJosa = (name: string, b: string, v: string) => name + (hasBatchim(name) ? b : v);
export const dayText = (lang: Lang, iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number) as [number, number, number];
  return lang === "ko" ? `${y}년 ${m}월 ${d}일` : `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${d}, ${y}`;
};
export const inAnswer = (r: { name: string; host: string }, a: AskedAnswer) => !!a.text && mentions(a.text, r.name, r.host);
/** 긴 답을 접을 자리(글자 수). 접지 않으면 0. 실제 답은 폰에서 화면 네 개까지 길어진다(2026-12-16 시험). 이름이 접힐 곳에 처음 나오면 접지 않는다 */
export function foldAt(lang: Lang, text: string, nameAt: number): number {
  const keep = lang === "ko" ? 240 : 400;
  if (text.length < keep * 1.6) return 0;
  let line = text.lastIndexOf("\n", keep);
  while (line > 0 && text[line - 1] === "\n") line--; // 빈 줄은 접히는 글에 둔다
  const stop = Math.max(...[". ", "? ", "! "].map((x) => text.lastIndexOf(x, keep))) + 1;
  const end = line > keep * 0.5 ? line : stop > keep * 0.5 ? stop : text.lastIndexOf(" ", keep);
  return end > 0 && nameAt < end ? end : 0;
}
export const hitsOf = (r: AskedResult) => r.questions.filter((q) => q.answers.some((a) => inAnswer(r, a)));

/** 결과 화면의 AI 답 부분. num은 다음 순서 번호를 준다 */
export function askSections(lang: Lang, v: AskView, num: () => string): string {
  const l = pick(lang), u = urlFor(lang);
  const N = esc(v.name), j = (b: string, w: string) => esc(withJosa(v.name, b, w));
  const open = ASKS - 1;

  if (v.stage === "ready") {
    const bad: Record<AskError, string> = {
      person: l("사람인지 확인하지 못했어요. 확인이 끝난 뒤 버튼을 다시 눌러 주세요.", "We couldn't confirm you're a person. Wait for the check to finish, then press the button again."),
      name: l("서비스 이름을 적어 주세요.", "Enter your product's name."),
      short: l("질문을 모두 적어 주세요. 한 질문은 6자가 넘어야 해요.", "Fill in every question. Each needs at least 6 characters."),
      named: l("질문에 서비스 이름이나 주소가 들어 있어요. 빼고 다시 눌러 주세요.", "One of the questions includes your product's name or address. Remove it and try again."),
      day: l("오늘은 더 물을 수 없어요. 한 곳에서 하루 3번까지 물을 수 있어요.", "That's all for today. You can ask up to 3 times a day from one place."),
    };
    const drafted = v.questions.some(Boolean);
    const ph = [l("예: 총무가 쓸 회비 관리 앱 추천해 줘", "e.g. Recommend an app for tracking club dues"), l("예: 회비 낸 사람을 쉽게 보는 방법 있어?", "e.g. Is there an easy way to see who has paid?"), l("예: 안 낸 사람에게 알림을 보내는 서비스 있어?", "e.g. Is there a service that reminds people to pay?")];
    const form = `<form class="panel ask-form" action="${u(`${CHECK_PATH}/ask`)}#ai" method="post"><input type="hidden" name="seal" value="${esc(v.seal)}">
<div class="af-side"><div class="field"><label for="af-name">${l("서비스 이름", "Product name")}</label><input id="af-name" name="name" type="text" maxlength="60" autocomplete="off" required value="${N}"><small>${l("답에서 이 이름을 찾아요. 다르면 고쳐 주세요.", "We look for this name in the answers. Change it if it's wrong.")}</small></div></div>
<fieldset class="af-main"><legend>${l(`AI에게 물을 질문 ${open}개`, `${open} questions for AI`)}</legend><small>${l("서비스 이름은 넣지 마세요. 이름 없이 물어야 AI가 먼저 말하는지 알 수 있어요.", "Leave your product's name out. That's how you see whether AI brings it up on its own.")}</small>
<ol>${v.questions.map((q, i) => `<li><span class="mark" aria-hidden="true">${i + 1}</span><textarea name="q" rows="1" maxlength="160" required placeholder="${ph[i % ph.length]}" aria-label="${l(`질문 ${i + 1}`, `Question ${i + 1}`)}">${esc(q)}</textarea></li>`).join("")}
<li class="fixed"><span class="mark off" aria-hidden="true">${open + 1}</span><p>${l("이름을 넣어서 어떤 서비스인지도 한 번 물어요.", "We also ask what your product is, using its name.")}<small>${l("AI가 내 서비스를 맞게 설명하는지 볼 수 있어요.", "This shows whether AI describes it correctly.")}</small></p></li></ol></fieldset>
<div class="af-end"><div><div class="cf-turnstile" data-sitekey="${esc(v.siteKey)}" data-language="${lang}" data-theme="dark" data-size="flexible" data-action="free-ask"></div><button class="btn primary" type="submit" data-busy="${l("시작하는 중…", "Starting…")}">${l("AI에게 물어보기", "Ask AI")}${ico("right")}</button><p>${l("무료 · 약 1분 · 같은 사이트는 30일에 한 번", "Free · about a minute · once every 30 days per site")}</p></div>
<p class="af-note"><noscript>${l("AI에게 물어보려면 브라우저에서 자바스크립트를 켜 주세요.", "Turn on JavaScript in your browser to ask AI.")} </noscript>${l("질문은 답을 받으려고 OpenAI, Anthropic, Google에 보내요. 받은 답과 이 점검 결과는 30일 동안 보관해요.", "We send the questions to OpenAI, Anthropic and Google to get the answers. We keep the answers and this check result for 30 days.")} <a href="${u("/privacy")}">${l("개인정보 처리방침", "Privacy policy")}</a></p></div></form><script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>`;
    return section(
      {
        id: "ai-title", anchor: "ai", num: num(), kicker: l("AI에게 물어보기", "Ask AI"),
        h: drafted ? l("질문을 확인하면<br>세 AI에게 바로 물어봐요", "Review the questions,<br>then we ask three AIs") : l("질문을 적으면<br>세 AI에게 바로 물어봐요", "Write your questions,<br>then we ask three AIs"),
        p: drafted
          ? l("내 페이지를 읽고 질문을 미리 써 뒀어요. 고객이 실제로 물을 만한 말로 고쳐도 돼요.", "We read your page and drafted the questions. Feel free to reword them the way your customers would ask.")
          : l("고객이 내 서비스를 찾을 때 AI에게 물을 만한 말로 적어 주세요.", "Write what your customers might ask AI when they need a product like yours."),
      },
      `${v.error ? `<p class="form-error" id="ask-error" role="alert">${ico("alert")}${bad[v.error]}</p>` : ""}${form}`,
    );
  }

  if (v.stage === "closed")
    return section(
      { id: "ai-title", anchor: "ai", num: num(), kicker: l("AI에게 물어보기", "Ask AI"), h: v.why === "site" ? l("이 사이트는<br>이미 물었어요", "We've already asked<br>about this site") : l("이번 달 무료 답을<br>모두 썼어요", "This month's free answers<br>have run out") },
      `<aside class="panel again"><div><h3>${l(`${dayText("ko", v.again)}부터 다시 물을 수 있어요`, `You can ask again from ${dayText("en", v.again)}`)}</h3><p>${
        v.why === "site"
          ? l("같은 사이트는 30일에 한 번 물을 수 있어요. 전에 받은 결과 주소가 있으면 그 답을 다시 볼 수 있어요.", "Each site can be asked about once every 30 days. If you kept the result link, you can open those answers again.")
          : l("페이지와 보안은 지금도 점검할 수 있어요. 기다리지 않고 여러 번 물어보려면 조사를 신청해 주세요.", "You can still check your page and its security. To ask many times without waiting, order a report.")
      }</p></div><a class="btn" href="${u("/audit")}">${l(`AI 추천 조사 보기 (${prices("ko").basic}부터)`, `See the full report (from ${prices("en").basic})`)}${ico("right")}</a></aside>`,
    );

  if (v.stage === "asking")
    return section(
      { id: "ai-title", anchor: "ai", num: num(), kicker: l("AI에게 묻는 중", "Asking AI"), h: l("세 AI에게<br>묻고 있어요", "We're asking<br>three AIs now") },
      `<div class="panel asking" data-ask-next="${esc(v.next)}" data-lost="${l("연결이 끊겼어요. 새로고침하면 이어서 받아요.", "The connection was lost. Refresh the page to continue.")}" aria-live="polite"><ul>${USED.map((m, x) => {
        const got = v.got[x] ?? 0;
        return `<li data-ai="${x}"${got === ASKS ? ' class="ok"' : ""}><b>${m.ai}</b><span class="load" aria-hidden="true"><i style="width:${Math.round((got / ASKS) * 100)}%"></i></span><span class="count" data-of="${l(`${ASKS}개 중 #개`, `# of ${ASKS}`)}">${l(`${ASKS}개 중 ${got}개`, `${got} of ${ASKS}`)}</span></li>`;
      }).join("")}</ul><p>${ico("clock")}<span>${l("약 1분 걸려요. 답이 모두 오면 이 자리에 나타나요.", "This takes about a minute. The answers will appear right here.")}</span></p></div>`,
    );

  const a = v.asked, hits = hitsOf(a);
  const light = (t: string) => {
    let out = "", at = 0;
    for (const m of t.matchAll(nameFinder(a.name, a.host))) {
      out += `${esc(t.slice(at, m.index))}<mark>${esc(m[0])}</mark>`;
      at = m.index + m[0].length;
    }
    return out + esc(t.slice(at));
  };
  const answer = (t: string) => {
    const at = foldAt(lang, t, t.search(nameFinder(a.name, a.host)));
    return at ? `${light(t.slice(0, at).trimEnd())}<details class="rest"><summary>${l("답 전체 보기", "Show the full answer")}</summary><div>${light(t.slice(at).replace(/^[ \n]/, ""))}</div></details>` : light(t);
  };
  const lost = l("이번에는 답을 받지 못했어요.", "We didn't get an answer this time.");
  const reply = (x: AskedAnswer, i: number, judge: boolean) => {
    const on = inAnswer(a, x), m = USED[i]!;
    const source = (s: string) => `<a href="${esc(s)}" target="_blank" rel="noopener nofollow">${esc(new URL(s).hostname.replace(/^www\./, ""))}${ico("external")}</a>`;
    return `<article class="reply"><h4><span class="who">${m.ai} <small>${m.model}</small></span>${x.text === null ? "" : `${judge ? `<span class="tag${on ? " good" : ""}">${on ? ico("check") : ""}${on ? l(`${j("이", "가")} 나왔어요`, `Mentions ${N}`) : l("안 나왔어요", "No mention")}</span>` : ""}<span class="way">${x.searched ? l("웹 검색함", "Searched the web") : l("검색 안 함", "No web search")}</span>`}</h4>
${x.text === null ? `<p class="lost">${lost}</p>` : `<blockquote>${answer(x.text)}</blockquote>${x.sources.length ? `<p class="from"><span>${l("AI가 알려 준 출처", "Sources AI gave")}</span>${x.sources.map(source).join("")}</p>` : ""}`}</article>`;
  };
  const first = Math.max(0, a.questions.findIndex((q) => hits.includes(q)));
  const qrow = (q: Asked, i: number) => `<details class="qrow"${i === first ? " open" : ""}><summary><span class="mark" aria-hidden="true">${i + 1}</span><span class="qtext"><b>“${esc(q.q)}”</b></span><span class="who3">${q.answers
    .map((x, k) => {
      const on = inAnswer(a, x);
      return `<span class="say${on ? " on" : ""}">${on ? ico("check") : ""}<span class="ai-name">${USED[k]!.ai} </span>${x.text === null ? l("답 없음", "None") : on ? l("나옴", "Yes") : l("안 나옴", "No")}</span>`;
    })
    .join("")}</span></summary><div class="replies">${q.others.length ? `<p class="others">${l("답에 나온 다른 서비스:", "Other products in the answers:")} ${q.others.map((x) => `<b>${esc(x)}</b>`).join(", ")}</p>` : ""}${q.answers.map((x, k) => reply(x, k, true)).join("\n")}</div></details>`;
  const once = `<p class="ask-once">${ico("info")}<span>${l("모델마다 한 번씩만 물었어요. 다시 물으면 답이 달라질 수 있어요. ChatGPT에는 웹을 검색하고 답하게 했어요. Claude와 Gemini에는 검색 없이 물어서, 새로 나온 서비스를 모를 수 있어요.", "We asked each model only once, so asking again may give different answers. We had ChatGPT search the web. We asked Claude and Gemini without search, so they may not know about newer products.")}</span></p>`;
  return `${section({ id: "ai-title", anchor: "ai", num: num(), kicker: l("질문별 AI 답", "Answers by question"), h: l("AI가 뭐라고 답했는지<br>그대로 읽어 보세요", "Read exactly<br>what AI said"), p: l(`질문에 ${N}${hasBatchim(v.name) ? "이라는" : "라는"} 이름은 넣지 않았어요. 질문을 누르면 세 AI의 답이 열려요.`, `None of these questions mentioned ${N}. Select a question to open all three answers.`) }, `<div class="panel qlist"><div class="qhead" aria-hidden="true"><span>${l("물어본 것", "We asked")}</span><span class="who3">${USED.map((m) => `<span>${m.ai}</span>`).join("")}</span></div>
${a.questions.map(qrow).join("\n")}</div>${once}${hits.length ? "" : `<div class="why">${note(l("왜 안 나왔는지는 이 결과만으로 알 수 없어요. 조사에서는 여러 번 묻고, AI가 참고한 페이지도 함께 보여 드려요.", "This result alone can't tell you why. In the full report, we ask many times and show you the pages AI used."))}</div>`}`)}
${section({ id: "about-title", anchor: "about", num: num(), kicker: l("내 서비스 설명", "How AI describes you"), h: l(`AI가 ${j("을", "를")}<br>맞게 설명하나요?`, `Does AI describe<br>${N} correctly?`), p: l(`이번에는 이름을 넣어서 “${esc(a.about.q)}”라고 물었어요. 무엇을 하는 서비스인지, 기능과 요금은 맞는지 봐 주세요.`, `This time we used the name and asked “${esc(a.about.q)}” See if AI gets the purpose, the features or the price wrong.`) }, `<div class="three-answers">${a.about.answers.map((x, i) => `<div class="panel">${reply(x, i, false)}</div>`).join("\n")}</div>`)}`;
}

/** 결과 주소 안내(답이 온 뒤) */
export function keepBox(lang: Lang, v: Extract<AskView, { stage: "done" }>, example = false): string {
  const l = pick(lang), u = urlFor(lang);
  if (v.failed)
    return `<aside class="panel again keep"><div><h3>${l("답을 하나도 받지 못했어요", "We didn't get any answers")}</h3><p>${l("AI 회사의 서버가 답하지 않았어요. 이번에는 횟수에 넣지 않았으니 다시 점검하고 물어봐 주세요.", "The AI services didn't respond. This one doesn't count, so please check again and ask once more.")}</p></div><a class="btn" href="${u(CHECK_PATH)}">${l("다시 점검하기", "Check again")}${ico("repeat")}</a></aside>`;
  return `<aside class="panel again keep"><div><h3>${l("이 결과는 30일 동안 다시 볼 수 있어요", "You can come back to this result for 30 days")}</h3><p>${l(`${dayText("ko", v.asked.date)}에 점검하고 물은 결과예요. 결과 주소를 복사해 두세요. 주소를 아는 사람만 볼 수 있어요. AI에게는 ${dayText("ko", v.asked.again)}부터 다시 물어볼 수 있어요.`, `We checked and asked on ${dayText("en", v.asked.date)}. Copy the result link and keep it. Only people with the link can see it. You can ask AI about this site again from ${dayText("en", v.asked.again)}.`)}</p></div>${example ? "" : `<button class="btn with-js" type="button" data-copytext="${esc(v.link)}" data-toast="${l("결과 주소를 복사했어요.", "Copied the result link.")}">${ico("copy")}<span>${l("결과 주소 복사", "Copy the result link")}</span></button>`}</aside>`;
}
