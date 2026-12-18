// 주인 증명·넘겨받기(/dashboard/tools/{slug}/verify, /claim/{slug}에서 옴) — 확정 시안 design/mockup-v1/Verify.dc.html
import { html } from "hono/html";
import type { Owner } from "../db/owners";
import { type CheckMethod, REPO_FILE_PATH, type VerifyFailure, type VerifyState, type VerifyTool, dnsName, metaTag, tokenLine, wellKnownUrl } from "../db/verify";
import { type Lang, pathFor } from "../i18n";
import { ownerBarFor, withSubject } from "./dashboard";
import { nextSteps, verifyGuide } from "./guide";
import { page } from "./layout";

const C = {
  en: {
    crumbTools: "My tools",
    crumbVerify: "Verify ownership",
    crumbClaim: "Claim",
    titleVerify: (n: string) => `Verify ownership of ${n}`,
    titleClaim: (n: string) => `Claim ${n}`,
    leadVerify: "Show that you made this tool. Any one of the ways below is enough.",
    posted: (n: string) => `${n} is published. One line left to show it is yours (within 7 days; you can come back any time).`,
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
      meta_missing: "We opened the home page but the tag was not in it. Save and publish the site, wait a few minutes, then try again.",
      repo_file_missing: "The file is not on the repository's default branch yet. Commit it there, then try again.",
      no_order: "We couldn't find a report for this site, ordered with the email of the GitHub account you're signed in with, where you confirmed ownership.",
      order_line_gone: "The line you added for the report is no longer on the site. Use one of the ways below.",
    } as Record<VerifyFailure, string | ((url: string) => string)>,
    orderH: "Use the check from your AI visibility report",
    orderP: (host: string) => html`You already confirmed ownership of <strong>${host}</strong> for a report ordered with your account's email. If the line you added then is still on the site, you're done without adding anything new.`,
    orderBtn: "Finish with the report check",
    metaH: "Add one tag to your home page",
    metaP: (host: string) => html`Paste this into the <code>&lt;head&gt;</code> of <strong>https://${host}/</strong>. Site builders without DNS access usually have a “custom code (head)” box for it. Google's site check works the same way.`,
    metaBtn: "I added it, check",
    copy: "Copy",
    metaAi: (host: string, tag: string) => `Please add this tag inside the <head> of the home page of https://${host}/ and publish:\n${tag}\nIt proves to MakerIndex that I own the site.`,
    repoFileH: "Add a file to the repository",
    repoFileP: (repo: string) => html`On GitHub, open <strong>github.com/${repo}</strong> → Add file → Create new file. Name it <code>${REPO_FILE_PATH}</code>, put the one line inside and commit it to the default branch. Organization repositories work too.`,
    repoFileBtn: "Check the repository",
    moreH: "Other ways: a file on your site, or DNS",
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
    foot: (d: string) => `The line works only for this tool and this account until ${d}.`,
  },
  ko: {
    crumbTools: "내 서비스",
    crumbVerify: "소유자 확인",
    crumbClaim: "넘겨받기",
    titleVerify: (n: string) => `${n} 소유자 확인`,
    titleClaim: (n: string) => `${n} 넘겨받기`,
    leadVerify: "이 서비스를 만든 사람이라는 것을 확인해요. 아래 방법 중 하나만 하면 돼요.",
    posted: (n: string) => `${withSubject(n)} 공개됐어요. 이제 소유자 확인만 남았어요. 7일 안에 하면 되고, 나중에 다시 와도 돼요.`,
    leadClaim: "이 서비스는 다른 사람이 올렸거나 공개 목록에서 가져와 AI가 요약한 카드예요. 만든 사람이라는 것만 확인되면 내 서비스가 되고, 그 뒤로는 내 AI가 고칠 수 있어요.",
    otherH: "이미 다른 소유자가 확인한 서비스예요",
    otherP: "내 서비스인데 잘못 올라갔다면 게시 중단 요청을 보내 주세요.",
    otherLink: "게시 중단 요청",
    mineH: "소유자 확인됨",
    mineP: "이미 내 서비스로 확인돼 있어요.",
    passedVerify: "소유자 확인됨",
    passedClaim: "넘겨받았어요",
    passedPVerify: (n: string) => `${n} 공개 페이지에 「소유자 확인됨」이 붙었어요.`,
    passedPClaim: (n: string) => `이제 ${withSubject(n)} 내 서비스예요. 공개 페이지에 「소유자 확인됨」이 붙었고, 공개 목록에서 가져왔다는 안내는 사라졌어요. 카드를 고치려면 내 AI에게 맡기거나 서비스 관리에서 직접 고치세요.`,
    toManage: "서비스 관리로",
    toPage: "공개 페이지 보기",
    failedStrong: "아직 못 찾았어요.",
    fail: {
      not_found: "목록에 없는 서비스예요.",
      verified_other: "다른 사람이 먼저 소유자 확인을 마쳤어요.",
      already_verified: "이미 내 서비스로 확인돼 있어요.",
      too_many_checks: "오늘은 확인을 너무 많이 눌렀어요. 내일 다시 해 주세요.",
      no_github_repo: "카드에 GitHub 저장소가 없어요. 확인 파일이나 DNS를 써 주세요.",
      github_not_owner: "로그인한 GitHub 계정이 이 저장소의 소유자가 아니에요. 단체(조직) 저장소는 확인 파일이나 DNS를 써 주세요.",
      github_unavailable: "GitHub가 답하지 않았어요. 몇 분 뒤 다시 해 주세요.",
      bad_host: "대표 링크가 공개 https 사이트가 아니라서 확인 파일·DNS를 쓸 수 없어요.",
      file_missing: (url: string) => `${url} 주소에서 파일을 찾지 못했어요. 파일을 올린 뒤 몇 분 기다렸다가 다시 눌러 주세요. 이 화면을 닫아도 확인 문자는 그대로예요.`,
      file_no_token: "파일은 있지만 내용이 달라요. 확인 문자 줄을 그대로 넣어 주세요.",
      file_unreachable: "사이트에 연결하지 못했어요. 몇 분 뒤 다시 해 주세요.",
      dns_no_record: "TXT 레코드가 아직 안 보여요. 반영까지 몇 분~몇 시간 걸릴 수 있어요.",
      dns_unavailable: "DNS를 확인하지 못했어요. 몇 분 뒤 다시 해 주세요.",
      meta_missing: "첫 페이지를 열었는데 태그가 없었어요. 사이트를 저장·게시하고 몇 분 뒤 다시 눌러 주세요.",
      repo_file_missing: "저장소 기본 브랜치에 파일이 아직 없어요. 기본 브랜치에 커밋한 뒤 다시 눌러 주세요.",
      no_order: "로그인한 GitHub 계정의 메일로 신청하고 소유자 확인까지 마친 이 사이트의 진단 주문을 찾지 못했어요.",
      order_line_gone: "진단 때 넣은 확인 줄이 사이트에 없어요. 아래 방법 중 하나로 확인해 주세요.",
    } as Record<VerifyFailure, string | ((url: string) => string)>,
    orderH: "AI 검색 노출 진단 때 한 확인으로 끝내기",
    orderP: (host: string) => html`로그인한 계정의 메일로 신청한 진단에서 <strong>${host}</strong>의 소유자 확인을 이미 했어요. 그때 사이트에 넣은 줄이 아직 있으면 새로 넣지 않아도 돼요.`,
    orderBtn: "진단 때 한 확인으로 끝내기",
    metaH: "홈페이지에 메타 태그 한 줄",
    metaP: (host: string) => html`<strong>https://${host}/</strong> 첫 페이지의 <code>&lt;head&gt;</code> 안에 붙여 넣어요. DNS를 바꿀 수 없는 노코드·AI 빌더 사이트도 「사용자 정의 코드(head)」 칸에 넣으면 돼요. Google 사이트 확인과 같은 방식이에요.`,
    metaBtn: "넣었어요, 확인하기",
    copy: "복사",
    metaAi: (host: string, tag: string) => `https://${host}/ 첫 페이지의 <head> 안에 아래 태그를 넣고 게시해 줘.\n${tag}\nMakerIndex에 내가 이 사이트 소유자라는 것을 보여 주는 태그야.`,
    repoFileH: "저장소에 파일 하나",
    repoFileP: (repo: string) => html`GitHub에서 <strong>github.com/${repo}</strong> → Add file → Create new file. 이름은 <code>${REPO_FILE_PATH}</code>, 내용은 확인 문자 한 줄. 기본 브랜치에 커밋하면 끝. 단체(조직) 저장소도 돼요.`,
    repoFileBtn: "저장소 확인하기",
    moreH: "다른 방법: 사이트에 확인 파일 · DNS 한 줄",
    ghH: "GitHub 저장소로 확인",
    easiest: "가장 쉬워요",
    ghP: (repo: string, login: string) => html`카드에 적힌 저장소 <strong>github.com/${repo}</strong>의 소유자가 지금 로그인한 GitHub 계정(<strong>${login}</strong>)과 같으면 바로 끝나요.`,
    ghNone: "카드에 GitHub 저장소가 없어요. 아래 방법을 쓰세요.",
    ghBtn: "GitHub 저장소로 확인하기",
    ghNote: "단체(조직) 저장소이거나 저장소가 없는 서비스는 아래 방법을 쓰세요.",
    fileH: "내 사이트에 확인 파일 두기",
    fileP: (host: string) => html`공식 사이트 <strong>${host}</strong>에 아래 주소로 파일을 올리고, 안에 확인 문자 한 줄을 넣어 주세요. 내 AI에게 이 칸을 그대로 보여 주면 해 줘요.`,
    addr: "주소",
    content: "내용",
    fileBtn: "파일 확인하기",
    copyAi: "AI에게 줄 설명 복사",
    copied: "복사했어요",
    aiText: (url: string, line: string) => `내 사이트에 ${url} 파일을 만들고, 안에 아래 한 줄만 넣어 줘.\n${line}\nMakerIndex에 내가 이 사이트 소유자라는 것을 보여 주는 파일이야.`,
    dnsH: "도메인(DNS)에 한 줄 넣기",
    dnsP: "사이트에 파일을 둘 수 없으면, 도메인 관리 화면에서 TXT 레코드를 하나 추가해 주세요. 반영까지 몇 분~몇 시간 걸릴 수 있어요.",
    name: "이름",
    type: "종류",
    value: "값",
    dnsBtn: "DNS 확인하기",
    noHost: "대표 링크가 공개 https 사이트가 아니라서 이 방법은 쓸 수 없어요.",
    foot: (d: string) => `확인 문자는 이 서비스와 이 계정에만 쓰이고 ${d}까지 유효해요.`,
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
  /** 웹 등록(주소 한 줄)으로 막 공개한 뒤 넘어왔는지 */
  posted?: boolean;
  /** 같은 메일로 신청해 이 사이트의 주인 확인을 마친 조사가 있는지 */
  order?: boolean;
}

export function verifyPage(o: VerifyPageData) {
  const c = C[o.lang];
  const t = o.tool;
  const dash = pathFor(o.lang, "/dashboard");
  const action = (m: CheckMethod | "order") => `/dashboard/tools/${t.slug}/verify/${m}`;
  const hl = html`<input type="hidden" name="hl" value="${o.lang}">`;
  const btn = (m: CheckMethod | "order", label: string) => html`<form method="post" action="${action(m)}" class="inline">${hl}<input type="hidden" name="claim" value="${o.claim ? "1" : ""}"><button class="btn btn-navy" type="submit">${label}</button></form>`;
  const date = o.token ? new Intl.DateTimeFormat(o.lang === "ko" ? "ko-KR" : "en-US", { month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(o.token.expires_at)) : "";
  const passed = o.result?.ok === true;

  let main;
  if (passed) {
    main = html`<section class="card ok-card" role="status"><h2>${o.claim ? c.passedClaim : c.passedVerify}</h2><p>${(o.claim ? c.passedPClaim : c.passedPVerify)(t.name)}</p>
<div class="acts-row"><a class="btn btn-navy" href="${pathFor(o.lang, `/dashboard/tools/${t.slug}`)}">${c.toManage}</a><a class="btn" href="${pathFor(o.lang, `/tools/${t.slug}`)}">${c.toPage}</a></div></section>
${nextSteps(o.lang, t.slug, { published: t.status === "published", repo: Boolean(t.github_repo), url: t.url })}`;
  } else if (o.state === "verified_other") {
    main = html`<section class="card"><h2>${c.otherH}</h2><p class="mut">${c.otherP} <a href="${pathFor(o.lang, "/report")}?tool=${encodeURIComponent(t.slug)}&amp;kind=takedown">${c.otherLink}</a></p></section>`;
  } else if (o.state === "verified_mine") {
    main = html`<section class="card ok-card"><h2>${c.mineH}</h2><p>${c.mineP}</p><div class="acts-row"><a class="btn btn-navy" href="${pathFor(o.lang, `/dashboard/tools/${t.slug}`)}">${c.toManage}</a></div></section>`;
  } else {
    const fileUrl = o.host ? wellKnownUrl(o.host) : "";
    const line = o.token ? tokenLine(o.token.token) : "";
    const fail = o.result && !o.result.ok ? c.fail[o.result.code] : null;
    const tag = o.token ? metaTag(o.token.token) : "";
    // 순서(12/12 시안): 저장소가 있으면 GitHub 로그인 → 메타 태그 → 저장소 파일, 사이트 파일·DNS는 접어 둠
    const ways: { h: string; easiest: boolean; body: unknown }[] = [];
    // 조사에서 이미 확인한 사이트면 그 확인을 먼저 권한다(고객 행동 지도 7번)
    if (o.order && o.host) ways.push({ h: c.orderH, easiest: true, body: html`<p>${c.orderP(o.host)}</p><div>${btn("order", c.orderBtn)}</div>` });
    if (o.repo) ways.push({ h: c.ghH, easiest: true, body: html`<p>${c.ghP(o.repo, o.owner.github_login ?? o.owner.display_name)}</p><div>${btn("github_repo", c.ghBtn)}</div><p class="small mut">${c.ghNote}</p>` });
    if (o.host)
      ways.push({
        h: c.metaH,
        easiest: true,
        body: html`<p>${c.metaP(o.host)}</p>
<div class="codebox">${tag}</div>
<div class="acts-row">${btn("meta_tag", c.metaBtn)}<button class="btn" type="button" data-copy="${tag}" data-copied="${c.copied}">${c.copy}</button><button class="btn" type="button" data-copy="${c.metaAi(o.host, tag)}" data-copied="${c.copied}">${c.copyAi}</button></div>`,
      });
    if (o.repo) ways.push({ h: c.repoFileH, easiest: false, body: html`<p>${c.repoFileP(o.repo)}</p><div class="codebox">${c.content}: ${line}</div><div>${btn("repo_file", c.repoFileBtn)}</div>` });
    if (!ways.length) ways.push({ h: c.metaH, easiest: false, body: html`<p class="mut">${c.noHost}</p>` });
    main = html`${fail
      ? html`<div class="warn-box" role="alert"><strong>${c.failedStrong}</strong> ${typeof fail === "function" ? fail(fileUrl) : fail}${o.result && !o.result.ok && o.result.detail ? ` (${o.result.detail})` : ""}</div>`
      : ""}
${verifyGuide(o.lang, o.claim)}
${ways.map((w, i) => html`<section class="card way">
<div class="way-head"><span class="num">${i + 1}</span><h2>${w.h}</h2>${i === 0 && w.easiest ? html`<span class="tag tag-ok">${c.easiest}</span>` : ""}</div>
${w.body}
</section>`)}
${o.host
    ? html`<details class="card way">
<summary><strong>${c.moreH}</strong></summary>
<h3>${c.fileH}</h3>
<p>${c.fileP(o.host)}</p>
<div class="codebox">${c.addr}: ${fileUrl}<br>${c.content}: ${line}</div>
<div class="acts-row">${btn("well_known_file", c.fileBtn)}<button class="btn" type="button" data-copy="${c.aiText(fileUrl, line)}" data-copied="${c.copied}">${c.copyAi}</button></div>
<h3>${c.dnsH}</h3>
<p>${c.dnsP}</p><div class="codebox">${c.name}: ${dnsName(o.host)}<br>${c.type}: TXT<br>${c.value}: ${line}</div><div>${btn("dns", c.dnsBtn)}</div>
</details>`
    : ""}
${o.token ? html`<p class="small mut">${c.foot(date)}</p>` : ""}`;
  }

  const title = o.claim ? c.titleClaim(t.name) : c.titleVerify(t.name);
  const body = html`<div class="stack dash stats narrow">
<div>
<p class="crumb-dash"><a href="${dash}#tools">${c.crumbTools}</a> / ${t.status === "published" ? html`<a href="${pathFor(o.lang, `/tools/${t.slug}`)}">${t.name}</a>` : t.name} / ${o.claim ? c.crumbClaim : c.crumbVerify}</p>
<h1>${title}</h1>
${passed || o.state === "verified_mine" || o.state === "verified_other" ? "" : html`${o.posted ? html`<p class="ok-line" role="status">${c.posted(t.name)}</p>` : ""}<p class="lead-p">${o.claim ? c.leadClaim : c.leadVerify}</p>`}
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

// 「내 도구예요」를 로그인 전에 눌렀을 때: GitHub로 가기 전 한 화면(12/12 시안 SubmitDoor.dc.html 6번)
const INTRO = {
  en: {
    title: (n: string) => `To claim ${n}`,
    checkH: "What we check",
    checkP: "That you can edit this tool's repository or site. A repository on your personal account is checked by logging in; otherwise one line (a meta tag, a file or DNS).",
    scopeH: "What GitHub asks for",
    scopeP: "Reading your account name and email only. The email is used only to contact you about your tools and takedown requests, and is never shown anywhere.",
    neverH: "What we never do",
    neverP: "Write to your repositories, read your code, see private repositories or post in your name. No payment either.",
    after: "Once claimed, you edit the card yourself and it shows “Owner verified”. “Before you install” comes from public records, so owners cannot change it.",
    go: "Log in with GitHub and continue",
    back: "Back to the tool page",
  },
  ko: {
    title: (n: string) => `${n} 넘겨받기`,
    checkH: "확인하는 것",
    checkP: "이 서비스의 저장소나 사이트를 내가 고칠 수 있는지. 개인 저장소면 로그인만으로, 아니면 한 줄(메타 태그·파일·DNS)로.",
    scopeH: "GitHub가 묻는 권한",
    scopeP: "계정 이름과 이메일 읽기뿐. 이메일은 내 서비스·게시 중단 요청에 관해 연락할 때만 쓰고 어디에도 공개하지 않아요.",
    neverH: "하지 않는 것",
    neverP: "저장소에 쓰기, 코드 읽기, 비공개 저장소 보기, 내 이름으로 글쓰기. 돈도 받지 않아요.",
    after: "넘겨받으면 카드를 직접 고칠 수 있고 「소유자 확인됨」이 붙어요. 「설치 전 확인 사항」은 공개 기록에서 모은 사실이라 소유자도 바꿀 수 없어요.",
    go: "GitHub로 로그인하고 계속",
    back: "상세 페이지로 돌아가기",
  },
};

export function claimIntroPage(o: { lang: Lang; baseUrl: string; tool: { slug: string; name: string }; loggedIn?: boolean }) {
  const c = INTRO[o.lang];
  const title = c.title(o.tool.name);
  const next = pathFor(o.lang, `/claim/${o.tool.slug}`);
  const body = html`<div class="stack dash narrow">
<h1 class="page-h1">${title}</h1>
<section class="card claim-intro">
<div class="claim-cols">
<div><h2>${c.checkH}</h2><p>${c.checkP}</p></div>
<div><h2>${c.scopeH}</h2><p>${c.scopeP}</p></div>
<div><h2>${c.neverH}</h2><p>${c.neverP}</p></div>
</div>
<p>${c.after}</p>
<div class="acts-row"><a class="btn btn-navy" href="/auth/github?next=${encodeURIComponent(next)}">${c.go}</a><a class="btn" href="${pathFor(o.lang, `/tools/${o.tool.slug}`)}">${c.back}</a></div>
</section>
</div>`;
  return page({ lang: o.lang, loggedIn: Boolean(o.loggedIn), path: `/claim/${o.tool.slug}`, baseUrl: o.baseUrl, title: `${title} · MakerIndex`, description: title, noindex: true, body });
}
