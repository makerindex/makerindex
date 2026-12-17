// 웹 등록(/submit) — 확정 시안 design/mockup-v1/WebSubmit.html(12/11) + SubmitDoor.dc.html(12/12 「시안대로 만들어」)
// 상태: 로그인 전 / 처음 / 확인 통과 + 카드 초안 / 막히는 경우 / 공개됨
// 주소 한 줄: 내 개인 GitHub 저장소면 바로 「주인 확인됨」, 사이트·단체 저장소면 「직접 올림 · 주인 확인 전」으로 공개한 뒤 확인 한 줄,
// 이미 목록에 있으면 「내 도구예요」(넘겨받기). 대표 링크는 넣은 주소(저장소면 저장소와 저장소에 적힌 누리집) 중에서만 고른다.
import { html, raw } from "hono/html";
import type { CardError } from "../lib/card";
import type { Owner } from "../db/owners";
import type { Draft, RepoFacts, StopCode } from "../db/submit";
import { CHECKS_PER_DAY, SUBMIT_PER_DAY } from "../db/submit";
import { KINDS, PRICINGS } from "../db/tools";
import { type Lang, formatDate, pathFor, t } from "../i18n";
import { page } from "./layout";
import { FIELD_EN, FIELD_KO } from "./dashboard";
import { draftGuide, nextSteps } from "./guide";

export type SubmitView =
  | { kind: "login"; repo?: string }
  | { kind: "start"; repo?: string }
  | { kind: "stop"; repo: string; code: StopCode; slug?: string }
  | { kind: "draft"; facts: RepoFacts; draft: Draft; error?: { code: string; fields?: CardError[]; slug?: string } }
  | { kind: "done"; slug: string; state: "published" | "held_for_review"; verified?: boolean; url?: string };

const C = {
  en: {
    title: "Publish your tool with one address",
    lede: "Paste your site's address or its GitHub repository. AI writes a card draft; you fix it and publish. A public repository on your own GitHub account is verified right here; anything else gets verified afterwards with one line on your site or repository.",
    loginH: "Log in with GitHub first",
    loginP: "Logging in tells us who posted the card and keeps spam out. We read your public profile and email only; we never get access to your repositories.",
    loginBtn: "Log in with GitHub",
    who: (login: string) => `Logged in as GitHub @${login}`,
    repoLabel: "Your tool's address",
    repoHint: `A homepage or a GitHub repository. You can publish up to ${SUBMIT_PER_DAY} tools a day.`,
    checkBtn: "Check",
    willH: "What happens",
    will: [
      ["Is it already listed?", "If so, we don’t make a new card. You can claim that card instead (“This is my tool”)."],
      ["A repository on your personal GitHub account", "We compare the account you logged in with and the repository owner, then it shows as “Repository verified” right away."],
      ["A site, or a repository of an organization or another account", "It is published as “Posted directly · owner not verified yet”. Right after, one line makes it verified: a meta tag or DNS line gives “Owner verified”, a repository file gives “Repository verified”."],
      ["Does it open?", "We open the address once to write the draft. Repositories must be public, in use (not archived) and not forks."],
    ] as [string, string][],
    passH: "Checks passed",
    pass: {
      mine: "Repository on your personal account",
      mineD: (login: string) => `@${login} = repository owner`,
      other: "Repository of an organization or another account",
      otherD: "After publishing, add one file to the repository to verify ownership.",
      open: "Public · not archived · not a fork",
      openD: (d: string | null) => (d ? `Last pushed ${d}` : "In use"),
      readme: "README found",
      readmeD: (n: number) => `Read the first ${n.toLocaleString("en-US")} characters`,
      readmeAgain: "Checked again when you publish",
      license: (l: string) => `License: ${l}`,
      licenseD: "The card shows it as open source.",
      noLicense: "No license",
      noLicenseD: "You can still publish. The card shows “License not stated”.",
      site: "The site opens",
      siteRead: "Text found",
      siteText: (n: number) => `Read the first ${n.toLocaleString("en-US")} characters of text`,
      siteNoText: "The page has little text (often an app that draws itself in the browser). Fill in the fields yourself.",
      later: "Owner verification comes after publishing",
      laterD: "One line on your home page (meta tag), a file, or DNS.",
    },
    draftH: "Card draft",
    draftPill: "✓ Owner verified when published",
    draftPillLater: "Published as “Posted directly”",
    laterBar: "We have not checked yet that this address is yours. It is published as “Posted directly”, and on the next screen one line gives it “Owner verified”. Do not post tools other people made: makers can report it and it comes down.",
    draftNoAi: "AI could not write a draft from it. Fill in the fields yourself.",
    hint: {
      name: "",
      tagline: "One plain sentence in English",
      what_it_does: "AI draft · you can change it",
      what_it_does_plain: "2–4 plain sentences in English",
      who_for: "Starts with “People who” or “Teams that”",
      url: "Your repository, or the homepage written on it",
      url_site: "The address you entered",
    } as Record<string, string>,
    choose: "Choose…",
    reviewNote: "Before it goes live, the same automatic review as every other tool checks it once more (hidden instructions, hype, near-duplicate cards).",
    publish: "Publish",
    redraft: "Write the draft again",
    errors: {
      invalid_card: "Fix the fields marked below and publish again.",
      review_rejected: "Automatic review rejected this card. Change the text so it plainly describes the software.",
      similar_tool: "You already have a tool with the same name or one-line summary.",
      quota_exceeded: `You have published ${SUBMIT_PER_DAY} tools today. Try again tomorrow (UTC).`,
      duplicate_link: "This link was just listed by someone else.",
    } as Record<string, string>,
    open: "Open it",
    stopH: "This is where it stops",
    stop: {
      bad_url: ["That is not an address we can use", "Paste a public https address like https://yoursite.com or https://github.com/account/repository."],
      not_found: ["We could not find a public repository there", "Check the address. Private repositories cannot be listed; use your site's address instead."],
      archived: ["The repository is archived", "Only repositories still in use can be listed."],
      fork: ["The repository is a fork", "List the original repository instead."],
      no_readme: ["The repository has no README", "AI writes the card draft from the README. Add one and check again, or use your site's address."],
      listed: ["This tool is already listed", "It was imported from a public list or posted earlier. We don’t make a new card: claim this one and you can edit it yourself."],
      listed_mine: ["It is already listed as your tool", "Change it from its management page."],
      github_unavailable: ["GitHub did not answer", "Try again in a few minutes."],
      site_unreachable: ["The site did not open", "Check the address and try again in a few minutes. If the page needs a login, use the address of the public front page."],
      too_many_checks: ["Too many checks today", `You can press Check ${CHECKS_PER_DAY} times a day. Try again tomorrow (UTC).`],
      no_github: ["This account is not a GitHub login", "Log in with GitHub to publish."],
    } as Record<StopCode, [string, string]>,
    claimBtn: "This is my tool",
    seeCard: "See the card",
    manageBtn: "Open its management page",
    doneH: { published: "Published", held_for_review: "Waiting for review" },
    doneP: {
      published: "Your tool is live with “Owner verified”. It now shows up in MakerIndex search and to AIs connected to MakerIndex.",
      held_for_review: "Automatic review asked a person to look at it. A person at MakerIndex looks within 24 hours; you see the result in your dashboard.",
    },
    verifyLater: "Owner verification is one line; you can do it now while you wait.",
    verifyBtn: "Verify ownership",
    toPage: "See its page",
    toDash: "Go to dashboard",
    another: "Publish another",
  },
  ko: {
    title: "주소 한 줄로 내 서비스 올리기",
    lede: "사이트 주소나 GitHub 저장소 주소를 넣으면 AI가 카드 초안을 써요. 고쳐서 공개하면 끝이에요. 내 개인 저장소라면 「저장소 확인됨」이 바로 붙고, 아니면 공개한 뒤 홈페이지나 저장소에 한 줄을 넣어 확인해요.",
    loginH: "먼저 GitHub로 로그인해 주세요",
    loginP: "로그인은 누가 올렸는지 알고 스팸을 막으려는 거예요. 공개 프로필과 이메일만 읽고, 저장소 접근 권한은 요청하지 않아요.",
    loginBtn: "GitHub로 로그인",
    who: (login: string) => `GitHub @${login} 로그인됨`,
    repoLabel: "내 서비스 주소",
    repoHint: `홈페이지 주소나 GitHub 저장소 주소. 하루에 ${SUBMIT_PER_DAY}개까지 올릴 수 있어요.`,
    checkBtn: "확인하기",
    willH: "이렇게 돼요",
    will: [
      ["이미 목록에 있나요", "있으면 새로 만들지 않고, 그 카드를 넘겨받도록 안내해 드려요(「내 서비스예요」)."],
      ["내 개인 GitHub 계정의 저장소면", "로그인한 계정과 저장소 소유자가 같은지 보고, 공개하면 바로 「저장소 확인됨」이에요."],
      ["사이트 주소, 단체·다른 계정의 저장소면", "「직접 올림 · 소유자 확인 전」으로 공개돼요. 바로 다음 화면에서 한 줄로 확인해요. 메타 태그나 DNS면 「소유자 확인됨」, 저장소 파일이면 「저장소 확인됨」이에요."],
      ["열리나요", "초안을 쓰려고 주소를 한 번 열어요. 저장소는 공개 상태여야 하고, 보관된 저장소나 포크는 안 돼요."],
    ] as [string, string][],
    passH: "확인 통과",
    pass: {
      mine: "내 개인 계정의 저장소",
      mineD: (login: string) => `@${login} = 저장소 소유자`,
      other: "단체·다른 계정의 저장소",
      otherD: "공개한 뒤 저장소에 파일 하나를 넣어 소유자 확인을 해요.",
      open: "공개 · 보관 안 됨 · 포크 아님",
      openD: (d: string | null) => (d ? `마지막 수정 ${d}` : "지금 쓰이는 저장소"),
      readme: "README 있음",
      readmeD: (n: number) => `앞부분 ${n.toLocaleString("ko-KR")}자를 읽었어요`,
      readmeAgain: "공개할 때 한 번 더 확인해요",
      license: (l: string) => `라이선스 ${l}`,
      licenseD: "카드에 오픈소스로 나와요.",
      noLicense: "라이선스 없음",
      noLicenseD: "올릴 수는 있어요. 카드에 「라이선스 미표시」로 나와요.",
      site: "사이트가 열려요",
      siteRead: "글 있음",
      siteText: (n: number) => `글 앞부분 ${n.toLocaleString("ko-KR")}자를 읽었어요`,
      siteNoText: "페이지에 글이 거의 없어요(브라우저에서 그려지는 앱이 흔히 그래요). 칸을 직접 채워 주세요.",
      later: "소유자 확인은 공개한 뒤에",
      laterD: "홈페이지 메타 태그 한 줄, 확인 파일, DNS 중 하나.",
    },
    draftH: "카드 초안",
    draftPill: "✓ 공개하면 소유자 확인됨",
    draftPillLater: "공개하면 「직접 올림 · 소유자 확인 전」",
    laterBar: "이 주소는 아직 내 것인지 확인하지 않았어요. 공개하면 「직접 올림」으로 나오고, 바로 다음 화면에서 확인 한 줄로 「소유자 확인됨」을 받을 수 있어요. 남이 만든 것은 올리지 마세요. 만든 사람이 신고하면 내려가요.",
    draftNoAi: "AI가 초안을 쓰지 못했어요. 칸을 직접 채워 주세요.",
    hint: {
      name: "",
      tagline: "영어로, 쉬운 한 문장",
      what_it_does: "AI 초안 · 고칠 수 있어요",
      what_it_does_plain: "영어로, 쉬운 문장 2~4개",
      who_for: "「People who」나 「Teams that」로 시작",
      url: "저장소, 또는 저장소에 적힌 홈페이지",
      url_site: "넣은 주소",
    } as Record<string, string>,
    choose: "고르세요",
    reviewNote: "공개 전에 다른 서비스와 똑같이 자동 검사를 거쳐요(AI를 겨냥한 지시문, 과장된 문구, 거의 같은 카드).",
    publish: "공개하기",
    redraft: "초안 다시 쓰기",
    errors: {
      invalid_card: "아래 표시된 칸을 고친 뒤 다시 공개해 주세요.",
      review_rejected: "자동 검사를 통과하지 못했어요. 서비스를 있는 그대로 설명하도록 글을 고쳐 주세요.",
      similar_tool: "이름이나 한 줄 설명이 같은 서비스가 이미 있어요.",
      quota_exceeded: `오늘 올릴 수 있는 ${SUBMIT_PER_DAY}개를 모두 올렸어요. 내일(UTC) 다시 해 주세요.`,
      duplicate_link: "방금 다른 사람이 같은 링크를 올렸어요.",
    } as Record<string, string>,
    open: "열기",
    stopH: "여기서 멈추는 경우",
    stop: {
      bad_url: ["쓸 수 있는 주소가 아니에요", "https://내사이트.com이나 https://github.com/계정/저장소처럼 공개된 https 주소를 넣어 주세요."],
      not_found: ["그 주소에서 공개 저장소를 찾지 못했어요", "주소를 확인해 주세요. 비공개 저장소는 올릴 수 없어요. 사이트 주소로 올려도 돼요."],
      archived: ["보관된 저장소예요", "지금 쓰이는 저장소만 올릴 수 있어요."],
      fork: ["포크한 저장소예요", "원본 저장소로 올려 주세요."],
      no_readme: ["README가 없어요", "AI가 README로 카드 초안을 써요. README를 넣고 다시 확인하거나, 사이트 주소로 올려 주세요."],
      listed: ["이미 목록에 있는 서비스예요", "공개 목록에서 가져왔거나 먼저 올라온 카드예요. 새로 만들지 않고 이 카드를 넘겨받아 직접 고칠 수 있어요."],
      listed_mine: ["이미 내 서비스로 올라와 있어요", "관리 화면에서 고쳐 주세요."],
      github_unavailable: ["GitHub가 답하지 않았어요", "몇 분 뒤 다시 해 주세요."],
      site_unreachable: ["사이트가 열리지 않았어요", "주소를 확인하고 몇 분 뒤 다시 해 주세요. 로그인해야 보이는 주소라면 공개된 첫 페이지 주소를 넣어 주세요."],
      too_many_checks: ["오늘 확인을 너무 많이 했어요", `확인하기는 하루 ${CHECKS_PER_DAY}번까지예요. 내일(UTC) 다시 해 주세요.`],
      no_github: ["GitHub로 로그인하지 않았어요", "올리려면 GitHub로 로그인해 주세요."],
    } as Record<StopCode, [string, string]>,
    claimBtn: "내 서비스예요",
    seeCard: "카드 보기",
    manageBtn: "관리 화면 열기",
    doneH: { published: "공개했어요", held_for_review: "검토를 기다려요" },
    doneP: {
      published: "「소유자 확인됨」으로 공개됐어요. 이제 MakerIndex 검색과 MakerIndex를 연결한 AI에서 검색돼요.",
      held_for_review: "자동 검사만으로 판단하기 어려웠어요. 담당자가 24시간 안에 확인하고, 결과는 대시보드에서 볼 수 있어요.",
    },
    verifyLater: "소유자 확인은 한 줄이면 돼요. 기다리는 동안 미리 해 둘 수 있어요.",
    verifyBtn: "소유자 확인하기",
    toPage: "공개 페이지 보기",
    toDash: "대시보드로",
    another: "하나 더 올리기",
  },
};

function errorList(lang: Lang, fields: CardError[] | undefined) {
  const F = lang === "ko" ? FIELD_KO : FIELD_EN;
  const named = (fields ?? []).filter((f) => f.field);
  return named.length ? html`<ul>${named.map((f) => html`<li><strong>${F[f.field] ?? f.field}</strong>: ${f.message}</li>`)}</ul>` : "";
}

export function submitPage(o: { lang: Lang; baseUrl: string; owner: (Owner & { provider: string }) | null; view: SubmitView }) {
  const c = C[o.lang];
  const m = t(o.lang);
  const F = o.lang === "ko" ? FIELD_KO : FIELD_EN;
  const v = o.view;
  const login = o.owner?.github_login ?? o.owner?.display_name ?? "";
  const hl = html`<input type="hidden" name="hl" value="${o.lang}">`;
  const repoValue = v.kind === "start" || v.kind === "login" ? (v.repo ?? "") : v.kind === "stop" ? v.repo : v.kind === "draft" ? v.facts.address : "";
  const submitPath = pathFor(o.lang, "/submit");
  // 로그인 뒤 같은 주소가 채워진 화면으로 돌아오게
  const loginNext = repoValue ? `${submitPath}?url=${encodeURIComponent(repoValue)}` : submitPath;
  const will = html`<section class="card"><h2>${c.willH}</h2><ul class="checks">${c.will.map(([b, d]) => html`<li><i class="ic n" aria-hidden="true"></i><div><b>${b}</b><span>${d}</span></div></li>`)}</ul></section>`;

  const repoForm = html`<section class="card">
<form method="post" action="/submit/check" class="form">${hl}
<div class="f"><label for="repo">${c.repoLabel}</label>
<div class="acts-row submit-row"><input id="repo" name="repo" type="text" inputmode="url" autocomplete="url" spellcheck="false" required maxlength="500" placeholder="https://…" value="${repoValue}" aria-describedby="repo-h"><button class="btn btn-pink" type="submit">${c.checkBtn}</button></div>
<p class="small mut" id="repo-h" style="margin:0">${c.repoHint}</p></div>
</form></section>`;

  let main;
  if (v.kind === "login") {
    main = html`<section class="card way"><h2>${c.loginH}</h2><p>${c.loginP}</p>${repoValue ? html`<p class="small mut" style="margin:0"><code>${repoValue}</code></p>` : ""}<div><a class="btn btn-pink" href="/auth/github?next=${encodeURIComponent(loginNext)}">${c.loginBtn}</a></div></section>
${will}`;
  } else if (v.kind === "start") {
    main = html`${repoForm}${will}`;
  } else if (v.kind === "stop") {
    const [h, p] = c.stop[v.code];
    const strong = v.code === "bad_url" || v.code === "not_found";
    const acts =
      v.code === "listed" && v.slug
        ? html`<a class="btn btn-navy" href="${pathFor(o.lang, `/claim/${v.slug}`)}">${c.claimBtn}</a><a class="btn" href="${pathFor(o.lang, `/tools/${v.slug}`)}">${c.seeCard}</a>`
        : v.code === "listed_mine" && v.slug
          ? html`<a class="btn btn-navy" href="${pathFor(o.lang, `/dashboard/tools/${v.slug}`)}">${c.manageBtn}</a>`
          : v.code === "no_github"
            ? html`<a class="btn btn-pink" href="/auth/github?next=${encodeURIComponent(loginNext)}">${c.loginBtn}</a>`
            : "";
    main = html`${repoForm}<section class="card"><h2>${c.stopH}</h2><div class="case${strong ? " case-x" : ""}" role="alert"><h3>${h}</h3><p>${p}</p>${acts ? html`<div class="acts-row">${acts}</div>` : ""}</div></section>`;
  } else if (v.kind === "draft") {
    const f = v.facts;
    const d = v.draft;
    const later = f.mode !== "mine";
    const bad = new Set((v.error?.fields ?? []).map((e) => e.field));
    const hintFor = (name: string) => (name === "what_it_does" && !d.byAi ? c.hint.what_it_does_plain : name === "url" && f.mode === "site" ? c.hint.url_site : c.hint[name]);
    const inv = (name: string) => (bad.has(name) ? raw(' aria-invalid="true"') : "");
    const lab = (name: string) => html`<label for="d-${name}">${name === "url" ? (o.lang === "ko" ? "대표 링크" : "Main link") : (F[name] ?? name)}${hintFor(name) ? html` <span class="hint">${hintFor(name)}</span>` : ""}</label>`;
    const err = v.error
      ? html`<div class="err" role="alert">${c.errors[v.error.code] ?? v.error.code}${v.error.slug ? html` <a href="${pathFor(o.lang, `/dashboard/tools/${v.error.slug}`)}">${c.open}</a>` : ""}${errorList(o.lang, v.error.fields)}</div>`
      : "";
    const ok = (b: string, d2: string) => html`<li><i class="ic" aria-hidden="true">✓</i><div><b>${b}</b><span>${d2}</span></div></li>`;
    const warn = (b: string, d2: string) => html`<li><i class="ic w" aria-hidden="true">!</i><div><b>${b}</b><span>${d2}</span></div></li>`;
    const checks =
      f.mode === "site"
        ? html`${ok(c.pass.site, f.title || f.links[0]!)}
${f.readmeChars >= 40 ? ok(c.pass.siteRead, c.pass.siteText(f.readmeChars)) : warn(c.pass.site, c.pass.siteNoText)}
${warn(c.pass.later, c.pass.laterD)}`
        : html`${f.mode === "mine" ? ok(c.pass.mine, c.pass.mineD(login)) : warn(c.pass.other, c.pass.otherD)}
${ok(c.pass.open, c.pass.openD(f.pushedAt ? formatDate(o.lang, f.pushedAt) : null))}
${ok(c.pass.readme, f.readmeChars ? c.pass.readmeD(f.readmeChars) : c.pass.readmeAgain)}
${f.license ? ok(c.pass.license(f.license), c.pass.licenseD) : warn(c.pass.noLicense, c.pass.noLicenseD)}`;
    main = html`${repoForm}
<section class="card"><h2>${c.passH}</h2><ul class="checks">
${checks}
</ul></section>
<section class="card"><h2>${c.draftH} ${later ? html`<span class="tag">${c.draftPillLater}</span>` : html`<span class="tag tag-ok">${c.draftPill}</span>`}</h2>
${later ? html`<p class="infobar">${c.laterBar}</p>` : ""}
${d.byAi ? "" : html`<p class="mut">${c.draftNoAi}</p>`}
${draftGuide(o.lang)}
${err}
<form method="post" action="/submit/publish" class="form">${hl}
<input type="hidden" name="repo" value="${f.address}"><input type="hidden" name="tags" value="${d.tags.join(", ")}"><input type="hidden" name="by_ai" value="${d.byAi ? "1" : ""}">
<div class="grid2">
<div class="f">${lab("name")}<input id="d-name" name="name" type="text" required value="${d.name}"${inv("name")}></div>
<div class="f">${lab("kind")}<select id="d-kind" name="kind" required${inv("kind")}>${d.kind ? "" : html`<option value="">${c.choose}</option>`}${KINDS.map((k) => html`<option value="${k}"${d.kind === k ? raw(" selected") : ""}>${m.kind[k]}</option>`)}</select></div>
</div>
<div class="f">${lab("tagline")}<input id="d-tagline" name="tagline" type="text" required value="${d.tagline}"${inv("tagline")}></div>
<div class="f">${lab("what_it_does")}<textarea id="d-what_it_does" name="what_it_does" rows="4" required${inv("what_it_does")}>${d.what_it_does}</textarea></div>
<div class="f">${lab("who_for")}<input id="d-who_for" name="who_for" type="text" required value="${d.who_for}"${inv("who_for")}></div>
<div class="grid2">
<div class="f">${lab("pricing")}<select id="d-pricing" name="pricing"${inv("pricing")}>${PRICINGS.map((p) => html`<option value="${p}"${d.pricing === p ? raw(" selected") : ""}>${m.pricing[p]}</option>`)}</select></div>
<div class="f">${lab("url")}<select id="d-url" name="url"${inv("url")}>${f.links.map((u) => html`<option value="${u}"${d.url === u ? raw(" selected") : ""}>${u}</option>`)}</select></div>
</div>
<p class="small mut" style="margin:0">${c.reviewNote}</p>
<div class="acts-row"><button class="btn btn-pink" type="submit">${c.publish}</button><button class="btn" type="submit" formaction="/submit/check" formnovalidate>${c.redraft}</button></div>
</form></section>`;
  } else {
    const verifyLink = v.verified === false ? html`<p>${c.verifyLater}</p>` : "";
    main = html`<section class="card ${v.state === "published" ? "ok-card" : "note-card"}" role="status"><h2>${c.doneH[v.state]}</h2><p>${c.doneP[v.state]}</p>${verifyLink}
<div class="acts-row">${v.verified === false ? html`<a class="btn btn-navy" href="${pathFor(o.lang, `/dashboard/tools/${v.slug}/verify`)}">${c.verifyBtn}</a>` : ""}${v.state === "published" ? html`<a class="btn btn-navy" href="${pathFor(o.lang, `/tools/${v.slug}`)}">${c.toPage}</a>` : ""}<a class="btn" href="${pathFor(o.lang, "/dashboard")}">${c.toDash}</a><a class="btn" href="${submitPath}">${c.another}</a></div></section>
${v.state === "published" && v.verified !== false ? nextSteps(o.lang, v.slug, { published: true, repo: true, ...(v.url ? { url: v.url } : {}) }) : ""}`;
  }

  const body = html`<div class="stack dash narrow">
<div>
${o.owner ? html`<p class="small mut" style="margin:0 0 6px">${c.who(login)}</p>` : ""}
<h1 class="page-h1">${c.title}</h1>
<p class="lead-p">${c.lede}</p>
</div>
${main}
</div>`;

  return page({
    lang: o.lang,
    loggedIn: Boolean(o.owner),
    path: "/submit",
    baseUrl: o.baseUrl,
    title: `${c.title} · MakerIndex`,
    description: c.lede,
    nav: "submit",
    noindex: v.kind !== "login" && v.kind !== "start",
    body,
  });
}
