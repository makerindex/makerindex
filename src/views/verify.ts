// 주인 증명·넘겨받기(/dashboard/tools/{slug}/verify, /claim/{slug}에서 옴) — 확정 시안 design/mockup-v1/Verify.dc.html
import { html } from "hono/html";
import type { Owner } from "../db/owners";
import { type VerifyFailure, type VerifyMethod, type VerifyState, type VerifyTool, dnsName, tokenLine, wellKnownUrl } from "../db/verify";
import { type Lang, pathFor } from "../i18n";
import { ownerBarFor, withSubject } from "./dashboard";
import { page } from "./layout";

const C = {
  en: {
    crumbTools: "My tools",
    crumbVerify: "Verify ownership",
    crumbClaim: "Claim",
    titleVerify: (n: string) => `Verify ownership of ${n}`,
    titleClaim: (n: string) => `Claim ${n}`,
    leadVerify: "Show that you made this tool. Any one of the three ways below is enough.",
    leadClaim: "This card was listed by someone else or imported from a public list and summarized by AI. Once we confirm you made it, it becomes yours and your AI can keep it up to date.",
    otherH: "Someone else already verified this tool",
    otherP: "If it is yours and was listed by mistake, send a takedown request.",
    otherLink: "Takedown request",
    mineH: "Owner verified",
    mineP: "This tool is already verified as yours.",
    passedVerify: "Owner verified",
    passedClaim: "Claimed",
    passedPVerify: (n: string) => `${n} now shows “Owner verified” on its public page.`,
    passedPClaim: (n: string) => `${n} is now yours. Its page shows “Owner verified” and the imported-card banner is gone. Ask your AI to keep the card up to date, or edit it yourself.`,
    toManage: "Manage the tool",
    toPage: "Public page",
    failedStrong: "Not found yet.",
    fail: {
      not_found: "This tool is not listed.",
      verified_other: "Someone else verified this tool first.",
      already_verified: "This tool is already verified as yours.",
      too_many_checks: "Too many checks today. Try again tomorrow.",
      no_github_repo: "The card has no GitHub repository. Use the file or DNS way.",
      github_not_owner: "Your GitHub account does not own this repository. Organization repositories need the file or DNS way.",
      github_unavailable: "GitHub did not answer. Try again in a few minutes.",
      bad_host: "The tool's link is not a public https site, so the file and DNS ways cannot be used.",
      file_missing: (url: string) => `We opened ${url} but the file was not there. Wait a few minutes after uploading it, then try again. The line stays the same if you close this page.`,
      file_no_token: "The file is there, but the line inside is different. Copy the line exactly.",
      file_unreachable: "We could not reach the site. Try again in a few minutes.",
      dns_no_record: "The TXT record is not visible yet. DNS changes can take minutes to hours.",
      dns_unavailable: "DNS could not be checked. Try again in a few minutes.",
    } as Record<VerifyFailure, string | ((url: string) => string)>,
    ghH: "Verify with GitHub",
    easiest: "Easiest",
    ghP: (repo: string, login: string) => html`Done right away when the repository in the card, <strong>github.com/${repo}</strong>, belongs to the GitHub account you are signed in with (<strong>${login}</strong>).`,
    ghNone: "The card has no GitHub repository. Use one of the ways below.",
    ghBtn: "Verify with GitHub",
    ghNote: "For organization repositories or tools without a repository, use one of the ways below.",
    fileH: "Put a file on your site",
    fileP: (host: string) => html`Upload a file at the address below on <strong>${host}</strong> with the one line inside. Show this box to your AI and it can do it for you.`,
    addr: "Address",
    content: "Content",
    fileBtn: "Check the file",
    copyAi: "Copy instructions for my AI",
    copied: "Copied",
    aiText: (url: string, line: string) => `Please create the file ${url} on my site containing exactly this one line:\n${line}\nIt proves to MakerIndex that I own the site.`,
    dnsH: "Add one line to your domain (DNS)",
    dnsP: "If you cannot put a file on the site, add a TXT record in your domain's settings. It can take minutes to hours to show up.",
    name: "Name",
    type: "Type",
    value: "Value",
    dnsBtn: "Check DNS",
    noHost: "The tool's link is not a public https site, so this way cannot be used.",
    foot: (d: string) => `The line works only for this tool and this account until ${d}. Once verified, the public page shows “Owner verified”, and among equal search results verified tools come first.`,
  },
  ko: {
    crumbTools: "내 도구",
    crumbVerify: "주인 증명",
    crumbClaim: "넘겨받기",
    titleVerify: (n: string) => `${n} 주인 증명`,
    titleClaim: (n: string) => `${n} 넘겨받기`,
    leadVerify: "이 도구를 만든 사람이라는 것을 확인해요. 아래 셋 중 하나만 하면 돼요.",
    leadClaim: "이 도구는 다른 사람이 올렸거나 공개 목록에서 가져와 AI가 요약한 카드예요. 만든 사람이라는 것만 확인되면 내 도구가 되고, 그 뒤로는 내 AI가 고칠 수 있어요.",
    otherH: "이미 다른 주인이 확인한 도구예요",
    otherP: "내 도구인데 잘못 올라갔다면 내림 요청을 보내 주세요.",
    otherLink: "내림 요청",
    mineH: "주인 확인됨",
    mineP: "이미 내 도구로 확인돼 있어요.",
    passedVerify: "주인 확인됨",
    passedClaim: "넘겨받았어요",
    passedPVerify: (n: string) => `${n} 공개 페이지에 「주인 확인됨」이 붙었어요.`,
    passedPClaim: (n: string) => `이제 ${withSubject(n)} 내 도구예요. 공개 페이지에 「주인 확인됨」이 붙었고, 「가져온 도구」 띠는 사라졌어요. 카드를 고치려면 내 AI에게 맡기거나 도구 관리에서 직접 고치세요.`,
    toManage: "도구 관리로",
    toPage: "공개 페이지 보기",
    failedStrong: "아직 못 찾았어요.",
    fail: {
      not_found: "목록에 없는 도구예요.",
      verified_other: "다른 사람이 먼저 주인 확인을 마쳤어요.",
      already_verified: "이미 내 도구로 확인돼 있어요.",
      too_many_checks: "오늘은 확인을 너무 많이 눌렀어요. 내일 다시 해 주세요.",
      no_github_repo: "카드에 GitHub 저장소가 없어요. 확인 파일이나 DNS를 써 주세요.",
      github_not_owner: "로그인한 GitHub 계정이 이 저장소의 주인이 아니에요. 단체(조직) 저장소는 확인 파일이나 DNS를 써 주세요.",
      github_unavailable: "GitHub가 답하지 않았어요. 몇 분 뒤 다시 해 주세요.",
      bad_host: "도구 링크가 공개 https 사이트가 아니라서 확인 파일·DNS를 쓸 수 없어요.",
      file_missing: (url: string) => `${url} 를 열었더니 파일이 없었어요. 파일을 올린 뒤 몇 분 기다렸다가 다시 눌러 주세요. 이 화면을 닫아도 확인 문자는 그대로예요.`,
      file_no_token: "파일은 있지만 안의 줄이 달라요. 확인 문자 줄을 그대로 넣어 주세요.",
      file_unreachable: "사이트에 닿지 않았어요. 몇 분 뒤 다시 해 주세요.",
      dns_no_record: "TXT 기록이 아직 안 보여요. 반영까지 몇 분~몇 시간 걸릴 수 있어요.",
      dns_unavailable: "DNS를 확인하지 못했어요. 몇 분 뒤 다시 해 주세요.",
    } as Record<VerifyFailure, string | ((url: string) => string)>,
    ghH: "GitHub 저장소로 확인",
    easiest: "가장 쉬워요",
    ghP: (repo: string, login: string) => html`카드에 적힌 저장소 <strong>github.com/${repo}</strong>의 주인이 지금 로그인한 GitHub 계정(<strong>${login}</strong>)과 같으면 바로 끝나요.`,
    ghNone: "카드에 GitHub 저장소가 없어요. 아래 방법을 쓰세요.",
    ghBtn: "GitHub 저장소로 확인하기",
    ghNote: "단체(조직) 저장소이거나 저장소가 없는 도구는 아래 방법을 쓰세요.",
    fileH: "내 사이트에 확인 파일 두기",
    fileP: (host: string) => html`도구 사이트 <strong>${host}</strong>에 아래 주소로 파일을 올리고, 안에 확인 문자 한 줄을 넣어 주세요. 내 AI에게 이 칸을 그대로 보여 주면 해 줘요.`,
    addr: "주소",
    content: "내용",
    fileBtn: "파일 확인하기",
    copyAi: "AI에게 줄 설명 복사",
    copied: "복사했어요",
    aiText: (url: string, line: string) => `내 사이트에 ${url} 파일을 만들고, 안에 아래 한 줄만 넣어 줘.\n${line}\nMakerIndex에 내가 이 사이트 주인이라는 것을 보여 주는 파일이야.`,
    dnsH: "도메인(DNS)에 한 줄 넣기",
    dnsP: "사이트에 파일을 둘 수 없으면, 도메인 관리 화면에서 TXT 기록을 하나 추가해 주세요. 반영까지 몇 분~몇 시간 걸릴 수 있어요.",
    name: "이름",
    type: "종류",
    value: "값",
    dnsBtn: "DNS 확인하기",
    noHost: "도구 링크가 공개 https 사이트가 아니라서 이 방법은 쓸 수 없어요.",
    foot: (d: string) => `확인 문자는 이 도구·이 계정에만 쓰이고 ${d}까지 유효해요. 확인되면 공개 페이지에 「주인 확인됨」이 붙고, 검색에서 같은 조건이면 주인 확인된 도구가 먼저 나와요.`,
  },
};

export interface VerifyPageData {
  lang: Lang;
  baseUrl: string;
  owner: Owner & { provider: string };
  tool: VerifyTool;
  state: VerifyState;
  host: string | null;
  repo: string | null;
  token: { token: string; expires_at: string } | null;
  result?: { ok: true; claimed: boolean } | { ok: false; code: VerifyFailure; detail?: string };
  /** 처음 들어올 때 넘겨받기였는지(확인 뒤에도 제목을 유지) */
  claim: boolean;
}

export function verifyPage(o: VerifyPageData) {
  const c = C[o.lang];
  const t = o.tool;
  const dash = pathFor(o.lang, "/dashboard");
  const action = (m: VerifyMethod) => `/dashboard/tools/${t.slug}/verify/${m}`;
  const hl = html`<input type="hidden" name="hl" value="${o.lang}">`;
  const btn = (m: VerifyMethod, label: string) => html`<form method="post" action="${action(m)}" class="inline">${hl}<input type="hidden" name="claim" value="${o.claim ? "1" : ""}"><button class="btn btn-navy" type="submit">${label}</button></form>`;
  const date = o.token ? new Intl.DateTimeFormat(o.lang === "ko" ? "ko-KR" : "en-US", { month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(o.token.expires_at)) : "";
  const passed = o.result?.ok === true;

  let main;
  if (passed) {
    main = html`<section class="card ok-card" role="status"><h2>${o.claim ? c.passedClaim : c.passedVerify}</h2><p>${(o.claim ? c.passedPClaim : c.passedPVerify)(t.name)}</p>
<div class="acts-row"><a class="btn btn-navy" href="${pathFor(o.lang, `/dashboard/tools/${t.slug}`)}">${c.toManage}</a><a class="btn" href="${pathFor(o.lang, `/tools/${t.slug}`)}">${c.toPage}</a></div></section>`;
  } else if (o.state === "verified_other") {
    main = html`<section class="card"><h2>${c.otherH}</h2><p class="mut">${c.otherP} <a href="${pathFor(o.lang, "/report")}?tool=${encodeURIComponent(t.slug)}&amp;kind=takedown">${c.otherLink}</a></p></section>`;
  } else if (o.state === "verified_mine") {
    main = html`<section class="card ok-card"><h2>${c.mineH}</h2><p>${c.mineP}</p><div class="acts-row"><a class="btn btn-navy" href="${pathFor(o.lang, `/dashboard/tools/${t.slug}`)}">${c.toManage}</a></div></section>`;
  } else {
    const fileUrl = o.host ? wellKnownUrl(o.host) : "";
    const line = o.token ? tokenLine(o.token.token) : "";
    const fail = o.result && !o.result.ok ? c.fail[o.result.code] : null;
    main = html`${fail
      ? html`<div class="warn-box" role="alert"><strong>${c.failedStrong}</strong> ${typeof fail === "function" ? fail(fileUrl) : fail}${o.result && !o.result.ok && o.result.detail ? ` (${o.result.detail})` : ""}</div>`
      : ""}
<section class="card way">
<div class="way-head"><span class="num">1</span><h2>${c.ghH}</h2>${o.repo ? html`<span class="tag tag-ok">${c.easiest}</span>` : ""}</div>
${o.repo
    ? html`<p>${c.ghP(o.repo, o.owner.github_login ?? o.owner.display_name)}</p><div>${btn("github_repo", c.ghBtn)}</div><p class="small mut">${c.ghNote}</p>`
    : html`<p class="mut">${c.ghNone}</p>`}
</section>
<section class="card way">
<div class="way-head"><span class="num">2</span><h2>${c.fileH}</h2></div>
${o.host
    ? html`<p>${c.fileP(o.host)}</p>
<div class="codebox">${c.addr}: ${fileUrl}<br>${c.content}: ${line}</div>
<div class="acts-row">${btn("well_known_file", c.fileBtn)}<button class="btn" type="button" data-copy="${c.aiText(fileUrl, line)}" data-copied="${c.copied}">${c.copyAi}</button></div>`
    : html`<p class="mut">${c.noHost}</p>`}
</section>
<section class="card way">
<div class="way-head"><span class="num">3</span><h2>${c.dnsH}</h2></div>
${o.host
    ? html`<p>${c.dnsP}</p><div class="codebox">${c.name}: ${dnsName(o.host)}<br>${c.type}: TXT<br>${c.value}: ${line}</div><div>${btn("dns", c.dnsBtn)}</div>`
    : html`<p class="mut">${c.noHost}</p>`}
</section>
${o.token ? html`<p class="small mut">${c.foot(date)}</p>` : ""}`;
  }

  const title = o.claim ? c.titleClaim(t.name) : c.titleVerify(t.name);
  const body = html`<div class="stack dash stats narrow">
<div>
<p class="crumb-dash"><a href="${dash}#tools">${c.crumbTools}</a> / ${t.status === "published" ? html`<a href="${pathFor(o.lang, `/tools/${t.slug}`)}">${t.name}</a>` : t.name} / ${o.claim ? c.crumbClaim : c.crumbVerify}</p>
<h1>${title}</h1>
${passed || o.state === "verified_mine" || o.state === "verified_other" ? "" : html`<p class="lead-p">${o.claim ? c.leadClaim : c.leadVerify}</p>`}
</div>
${main}
</div>`;

  return page({
    lang: o.lang,
    path: `/dashboard/tools/${t.slug}/verify`,
    baseUrl: o.baseUrl,
    title: `${title} · MakerIndex`,
    description: title,
    noindex: true,
    body,
    ownerBar: ownerBarFor(o.lang, o.owner, 1),
  });
}
