// 주문한 리포트를 사이트에서 여는 화면(할 일 57): 리포트, 질문 하나의 답 전부, 공유 링크 상자, 답 전체 글 파일.
// 본문은 report-main.ts. 주문한 사람은 주문 주소로, 공유 받은 사람은 공유 주소로 연다.
import type { Lang } from "../../i18n";
import type { ReportAnswers, ReportData } from "../../lib/report";
import { fingerprint } from "../css";
import { ico, pick, urlFor, v2page } from "./layout";
import { copyBtn } from "./parts";
import { type ReportLinks, answersMain, reportDay, reportMain } from "./report-main";

export const SHARE_PATH = "/audit/report";
/** at: 리포트의 주소(언어를 뺀 것) · order: 주문 화면 주소와 공유 주소(주문한 사람에게만) */
export type ReportPage = { lang: Lang; baseUrl: string; at: string; order?: { href: string; share: string | null }; just?: "on" | "off"; prev?: ReportData };

const linksOf = (o: ReportPage): ReportLinks => {
  const here = urlFor(o.lang)(o.at);
  return { home: here, answers: (q) => `${here}/${q}`, file: `${here}/answers.txt`, ...(o.order ? { order: o.order.href } : { keep: fingerprint(o.at) }) };
};
const page = (o: ReportPage, d: ReportData, path: string, title: string, main: string) =>
  v2page({
    lang: o.lang, baseUrl: o.baseUrl, path, sheet: "report", noindex: true, oneLang: true,
    title: `${title} · MakerIndex`, description: pick(o.lang)(`${d.service.name}의 AI 추천 조사 리포트예요.`, `AI recommendation report for ${d.service.name}.`), main,
  });

/** 공유 켜기·끄기. 꺼 둔 채로 시작한다 */
function shareBox(o: ReportPage): string {
  const l = pick(o.lang), key = o.order!.share, act = `${o.order!.href}/share`;
  const url = `${o.baseUrl}${urlFor(o.lang)(`${SHARE_PATH}/${key}`)}`;
  const form = (on: boolean, label: string, cls: string) => `<form method="post" action="${act}"><input type="hidden" name="on" value="${on ? 1 : 0}"><button class="btn small${cls}" type="submit">${label}</button></form>`;
  const said = o.just === "on" && key ? l("공유 링크를 만들었어요.", "Share link created.") : o.just === "off" && !key ? l("공유를 껐어요. 전에 보낸 링크는 더 열리지 않아요.", "Sharing is off. Links you sent before no longer work.") : "";
  return `<details class="panel fold-panel share-box" id="share"${o.just ? " open" : ""}><summary><span class="summary-title">${ico("external")}${l("동료에게 공유하기", "Share with your team")} <small>${key ? l("켜져 있어요", "On") : l("꺼져 있어요", "Off")}</small></span></summary><div class="detail-body">
${said ? `<p class="share-said" role="status">${ico("check")}<span>${said}</span></p>` : ""}${key
    ? `<p>${l("이 링크를 아는 사람은 로그인하지 않아도 리포트와 AI 답을 볼 수 있어요. 주문 내용은 보이지 않고, 검색에도 나오지 않아요.", "Anyone with this link can read the report and the AI answers without signing in. They can't see your order, and the page stays out of search engines.")}</p><div class="url-line"><code>${url}</code>${copyBtn(l("링크 복사", "Copy link"), url, "small with-js", l("공유 링크를 복사했어요.", "Share link copied."))}${form(false, l("공유 끄기", "Turn off"), " quiet")}</div>`
    : `<p>${l("링크를 만들면 그 링크를 아는 사람이 리포트를 볼 수 있어요. 주문 내용은 보이지 않고, 언제든 끌 수 있어요.", "Create a link that lets others read this report. They can't see your order, and you can turn it off any time.")}</p><div class="url-line">${form(true, l("공유 링크 만들기", "Create a share link"), "")}</div>`}</div></details>`;
}

export const orderReportPage = (o: ReportPage, d: ReportData) =>
  page(o, d, o.at, pick(o.lang)(`${d.service.name} 조사 리포트`, `${d.service.name} report`), reportMain(d, { ...linksOf(o), ...(o.order ? { box: shareBox(o), prev: o.prev } : {}) }));
export function orderAnswersPage(o: ReportPage, d: ReportData, a: ReportAnswers) {
  const n = d.questions.findIndex((q) => q.id === a.q) + 1;
  return page(o, d, `${o.at}/${a.q}`, pick(o.lang)(`${n}번 질문의 답 · ${d.service.name}`, `Answers to question ${n} · ${d.service.name}`), answersMain(d, a, linksOf(o)));
}

/** 답 전체를 글 파일로. 메모장에서도 읽기 쉽게 줄로만 나눈다 */
export function answersText(d: ReportData, all: ReportAnswers[]): string {
  const l = pick(d.lang), bar = "=".repeat(60);
  const out = [l(`${d.service.name} AI 추천 조사: AI가 답한 원문`, `${d.service.name} AI recommendation report: the AI answers`), l(`답을 받은 날: ${reportDay(d.lang, d.from)} · 답 ${d.answers}개`, `Collected: ${reportDay(d.lang, d.from)} · ${d.answers} answers`), l("AI 답은 틀릴 수 있어 확인이 필요해요. 꾸밈 기호와 글 사이의 링크만 빼고 그대로 실었어요.", "AI answers can be wrong, so check them. Only formatting marks and inline links were removed."), ""];
  d.questions.forEach((q, i) => {
    out.push(bar, `${i + 1}. ${q.text}`, bar, "");
    for (const a of all.find((x) => x.q === q.id)?.answers ?? []) {
      out.push(`[${a.ai} · ${a.model} · ${a.mode === "web" ? l("웹 검색함", "web search") : l("검색 안 함", "no search")} · ${a.run}/${a.of}]`, a.text);
      if (a.sources.length) out.push("", l("출처", "Sources"), ...a.sources.map((s) => `- ${s}`));
      out.push("", "-".repeat(60), "");
    }
  });
  return out.join("\r\n").replace(/\r?\n/g, "\r\n");
}
