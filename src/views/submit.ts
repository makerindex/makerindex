// 웹 등록(/submit) — 확정 시안 design/mockup-v1/WebSubmit.html(12/11 대표 「시안대로 만들어」)
// 상태: 로그인 전 / 처음 / 확인 통과 + 카드 초안 / 막히는 경우 / 공개됨
// 시안과 다른 점: 카드에 꼭 필요한 「누구에게」 칸을 더했고, 대표 링크는 저장소와 저장소에 적힌 누리집 중에서만 고른다(남의 사이트를 내 도구로 올리지 못하게).
import { html, raw } from "hono/html";
import type { CardError } from "../lib/card";
import type { Owner } from "../db/owners";
import type { Draft, RepoFacts, StopCode } from "../db/submit";
import { CHECKS_PER_DAY, SUBMIT_PER_DAY } from "../db/submit";
import { KINDS, PRICINGS } from "../db/tools";
import { type Lang, formatDate, pathFor, t } from "../i18n";
import { page } from "./layout";
import { FIELD_EN, FIELD_KO } from "./dashboard";

export type SubmitView =
  | { kind: "login" }
  | { kind: "start"; repo?: string }
  | { kind: "stop"; repo: string; code: StopCode; slug?: string }
  | { kind: "draft"; facts: RepoFacts; draft: Draft; error?: { code: string; fields?: CardError[]; slug?: string } }
  | { kind: "done"; slug: string; state: "published" | "held_for_review" };

const C = {
  en: {
    title: "Publish a tool from its GitHub repository",
    lede: "If it is a public repository on your own GitHub account, owner verification happens right here. AI writes a card draft from the README; you fix it and publish, and it shows as “Owner verified”.",
    loginH: "Log in with GitHub first",
    loginP: "We check that the repository belongs to the account you log in with. We only read your public profile; we never get access to your repositories.",
    loginBtn: "Log in with GitHub",
    who: (login: string) => `Logged in as GitHub @${login}`,
    repoLabel: "Repository address",
    repoHint: `Like github.com/account/repository. You can publish up to ${SUBMIT_PER_DAY} tools a day.`,
    checkBtn: "Check",
    willH: "What we check",
    will: [
      ["Is it a repository on your personal account?", "We compare the GitHub account you logged in with and the repository owner. No file or DNS needed."],
      ["Public · not archived · not a fork", "Only original repositories that are in use."],
      ["Does it have a README?", "AI uses it as material for the card draft. It does not copy it."],
      ["Is it already listed?", "If so, we don’t make a new card; we take you to “take over” instead."],
    ] as [string, string][],
    passH: "Checks passed",
    pass: {
      mine: "Repository on your personal account",
      mineD: (login: string) => `@${login} = repository owner`,
      open: "Public · not archived · not a fork",
      openD: (d: string | null) => (d ? `Last pushed ${d}` : "In use"),
      readme: "README found",
      readmeD: (n: number) => `Read the first ${n.toLocaleString("en-US")} characters`,
      readmeAgain: "Checked again when you publish",
      license: (l: string) => `License: ${l}`,
      licenseD: "The card shows it as open source.",
      noLicense: "No license",
      noLicenseD: "You can still publish. The card shows “License not stated”.",
    },
    draftH: "Card draft",
    draftPill: "✓ Owner verified when published",
    draftNoAi: "AI could not write a draft from this README. Fill in the fields yourself.",
    hint: {
      name: "",
      tagline: "One plain sentence in English",
      what_it_does: "AI draft · you can change it",
      what_it_does_plain: "2–4 plain sentences in English",
      who_for: "Starts with “People who” or “Teams that”",
      url: "Your repository, or the homepage written on it",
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
      bad_url: ["That is not a GitHub repository address", "Paste an address like https://github.com/account/repository."],
      not_found: ["We could not find a public repository there", "Check the address. Private repositories cannot be listed."],
      org: ["It is a repository of an organization account", "Logging in alone cannot tell who owns it. You can still list it: make the card with the MakerIndex skill or an agent key, then verify ownership with a file on your site or one DNS line."],
      not_mine: ["It is not your repository", "You can only publish tools you made. If you like someone else’s tool, tell its maker about MakerIndex."],
      archived: ["The repository is archived", "Only repositories still in use can be listed."],
      fork: ["The repository is a fork", "List the original repository instead."],
      no_readme: ["The repository has no README", "AI writes the card draft from the README. Add one and check again."],
      listed: ["It is already listed (a card imported from a public list, or posted earlier)", "We don’t make a new card. Take over that card with the same check, and then you can edit it."],
      listed_mine: ["It is already listed as your tool", "Change it from its management page."],
      github_unavailable: ["GitHub did not answer", "Try again in a few minutes."],
      too_many_checks: ["Too many checks today", `You can press Check ${CHECKS_PER_DAY} times a day. Try again tomorrow (UTC).`],
      no_github: ["This account is not a GitHub login", "Log in with GitHub to publish from a repository."],
    } as Record<StopCode, [string, string]>,
    claimBtn: "Take over this card",
    manageBtn: "Open its management page",
    otherWays: "Other ways to list",
    doneH: { published: "Published", held_for_review: "Waiting for review" },
    doneP: {
      published: "Your tool is live with “Owner verified”. AI search can find it from now on.",
      held_for_review: "Automatic review asked a person to look at it. A person at MakerIndex looks within 24 hours; you see the result in your dashboard.",
    },
    toPage: "See its page",
    toDash: "Go to dashboard",
    another: "Publish another",
  },
  ko: {
    title: "GitHub 저장소 주소 한 줄로 도구 올리기",
    lede: "내 GitHub 계정의 공개 저장소면, 주인 확인까지 이 화면에서 끝나요. AI가 README로 카드 초안을 쓰고, 고친 뒤 공개하면 「주인 확인됨」으로 나와요.",
    loginH: "먼저 GitHub로 로그인해 주세요",
    loginP: "로그인한 계정과 저장소 주인이 같은지 봐요. 공개 프로필만 읽고, 저장소에 손대는 권한은 받지 않아요.",
    loginBtn: "GitHub로 로그인",
    who: (login: string) => `GitHub @${login} 로그인됨`,
    repoLabel: "저장소 주소",
    repoHint: `github.com/계정/저장소 모양. 하루에 ${SUBMIT_PER_DAY}개까지 올릴 수 있어요.`,
    checkBtn: "확인하기",
    willH: "확인하는 것",
    will: [
      ["내 개인 계정의 저장소인가요", "로그인한 GitHub 계정과 저장소 주인이 같은지 봐요. 파일·DNS는 필요 없어요."],
      ["공개 · 보관 안 됨 · 포크 아님", "지금 쓰이는 원본 저장소만 받아요."],
      ["README가 있나요", "AI가 카드 초안을 쓰는 재료예요. 그대로 베끼지 않아요."],
      ["이미 목록에 있나요", "있으면 새로 만들지 않고 「넘겨받기」로 이어 드려요."],
    ] as [string, string][],
    passH: "확인 통과",
    pass: {
      mine: "내 개인 계정의 저장소",
      mineD: (login: string) => `@${login} = 저장소 주인`,
      open: "공개 · 보관 안 됨 · 포크 아님",
      openD: (d: string | null) => (d ? `마지막 고침 ${d}` : "지금 쓰이는 저장소"),
      readme: "README 있음",
      readmeD: (n: number) => `앞부분 ${n.toLocaleString("ko-KR")}자를 읽었어요`,
      readmeAgain: "공개할 때 한 번 더 확인해요",
      license: (l: string) => `라이선스 ${l}`,
      licenseD: "카드에 오픈소스로 나와요.",
      noLicense: "라이선스 없음",
      noLicenseD: "올릴 수는 있어요. 카드에 「라이선스 미표시」로 나와요.",
    },
    draftH: "카드 초안",
    draftPill: "✓ 공개하면 주인 확인됨",
    draftNoAi: "AI가 이 README로 초안을 쓰지 못했어요. 칸을 직접 채워 주세요.",
    hint: {
      name: "",
      tagline: "영어로, 쉬운 한 문장",
      what_it_does: "AI 초안 · 고칠 수 있어요",
      what_it_does_plain: "영어로, 쉬운 문장 2~4개",
      who_for: "「People who」나 「Teams that」로 시작",
      url: "저장소, 또는 저장소에 적힌 누리집",
    } as Record<string, string>,
    choose: "고르세요",
    reviewNote: "공개 전에 다른 도구와 똑같은 판정기가 한 번 더 봐요(지시문 섞기·과장 문구·거의 같은 카드).",
    publish: "공개하기",
    redraft: "초안 다시 쓰기",
    errors: {
      invalid_card: "아래 표시된 칸을 고친 뒤 다시 공개해 주세요.",
      review_rejected: "자동 판정기가 이 카드를 받지 않았어요. 소프트웨어를 있는 그대로 설명하도록 글을 고쳐 주세요.",
      similar_tool: "이름이나 한 줄 설명이 같은 도구가 이미 있어요.",
      quota_exceeded: `오늘 ${SUBMIT_PER_DAY}개를 올렸어요. 내일(UTC) 다시 해 주세요.`,
      duplicate_link: "방금 다른 사람이 같은 링크를 올렸어요.",
    } as Record<string, string>,
    open: "열기",
    stopH: "여기서 멈추는 경우",
    stop: {
      bad_url: ["GitHub 저장소 주소가 아니에요", "https://github.com/계정/저장소 모양으로 넣어 주세요."],
      not_found: ["그 주소에서 공개 저장소를 찾지 못했어요", "주소를 확인해 주세요. 비공개 저장소는 올릴 수 없어요."],
      org: ["단체(조직) 계정의 저장소예요", "로그인만으로는 주인을 알 수 없어요. 카드는 MakerIndex 스킬이나 에이전트 키로 만들 수 있고, 주인 확인은 사이트에 파일 하나를 두거나 DNS에 한 줄을 넣어 해요."],
      not_mine: ["내 저장소가 아니에요", "남의 도구는 올릴 수 없어요. 좋은 도구라면 만든 사람에게 MakerIndex를 알려 주세요."],
      archived: ["보관된 저장소예요", "지금 쓰이는 저장소만 올릴 수 있어요."],
      fork: ["포크한 저장소예요", "원본 저장소로 올려 주세요."],
      no_readme: ["README가 없어요", "AI가 README로 카드 초안을 써요. README를 넣고 다시 확인해 주세요."],
      listed: ["이미 목록에 있어요(공개 목록에서 가져온 카드거나 먼저 올라온 카드)", "새로 만들지 않아요. 같은 확인으로 그 카드를 넘겨받으면 내용을 고칠 수 있어요."],
      listed_mine: ["이미 내 도구로 올라와 있어요", "관리 화면에서 고쳐 주세요."],
      github_unavailable: ["GitHub가 답하지 않았어요", "몇 분 뒤 다시 해 주세요."],
      too_many_checks: ["오늘 확인을 너무 많이 했어요", `확인하기는 하루 ${CHECKS_PER_DAY}번까지예요. 내일(UTC) 다시 해 주세요.`],
      no_github: ["GitHub 로그인 계정이 아니에요", "저장소로 올리려면 GitHub로 로그인해 주세요."],
    } as Record<StopCode, [string, string]>,
    claimBtn: "이 카드 넘겨받기",
    manageBtn: "관리 화면 열기",
    otherWays: "다른 방법으로 올리기",
    doneH: { published: "공개했어요", held_for_review: "검토를 기다려요" },
    doneP: {
      published: "「주인 확인됨」으로 공개됐어요. 이제 AI 검색에서 찾을 수 있어요.",
      held_for_review: "자동 판정기가 사람 확인을 요청했어요. 24시간 안에 MakerIndex 사람이 보고, 결과는 대시보드에서 볼 수 있어요.",
    },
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
  const repoValue = v.kind === "start" ? (v.repo ?? "") : v.kind === "stop" ? v.repo : v.kind === "draft" ? v.facts.repoUrl : "";

  const repoForm = html`<section class="card">
<form method="post" action="/submit/check" class="form">${hl}
<div class="f"><label for="repo">${c.repoLabel}</label>
<div class="acts-row submit-row"><input id="repo" name="repo" type="url" inputmode="url" autocomplete="off" required placeholder="https://github.com/…" value="${repoValue}" aria-describedby="repo-h"><button class="btn btn-pink" type="submit">${c.checkBtn}</button></div>
<p class="small mut" id="repo-h" style="margin:0">${c.repoHint}</p></div>
</form></section>`;

  let main;
  if (v.kind === "login") {
    main = html`<section class="card way"><h2>${c.loginH}</h2><p>${c.loginP}</p><div><a class="btn btn-pink" href="/auth/github?next=${encodeURIComponent(pathFor(o.lang, "/submit"))}">${c.loginBtn}</a></div></section>
<section class="card"><h2>${c.willH}</h2><ul class="checks">${c.will.map(([b, d]) => html`<li><i class="ic n" aria-hidden="true"></i><div><b>${b}</b><span>${d}</span></div></li>`)}</ul></section>`;
  } else if (v.kind === "start") {
    main = html`${repoForm}<section class="card"><h2>${c.willH}</h2><ul class="checks">${c.will.map(([b, d]) => html`<li><i class="ic n" aria-hidden="true"></i><div><b>${b}</b><span>${d}</span></div></li>`)}</ul></section>`;
  } else if (v.kind === "stop") {
    const [h, p] = c.stop[v.code];
    const strong = v.code === "not_mine" || v.code === "bad_url" || v.code === "not_found";
    const acts =
      v.code === "listed" && v.slug
        ? html`<a class="btn btn-navy" href="${pathFor(o.lang, `/claim/${v.slug}`)}">${c.claimBtn}</a>`
        : v.code === "listed_mine" && v.slug
          ? html`<a class="btn btn-navy" href="${pathFor(o.lang, `/dashboard/tools/${v.slug}`)}">${c.manageBtn}</a>`
          : v.code === "org"
            ? html`<a class="btn" href="${pathFor(o.lang, "/makers")}">${c.otherWays}</a>`
            : v.code === "no_github"
                ? html`<a class="btn btn-pink" href="/auth/github?next=${encodeURIComponent(pathFor(o.lang, "/submit"))}">${c.loginBtn}</a>`
                : "";
    main = html`${repoForm}<section class="card"><h2>${c.stopH}</h2><div class="case${strong ? " case-x" : ""}" role="alert"><h3>${h}</h3><p>${p}</p>${acts ? html`<div class="acts-row">${acts}</div>` : ""}</div></section>`;
  } else if (v.kind === "draft") {
    const f = v.facts;
    const d = v.draft;
    const bad = new Set((v.error?.fields ?? []).map((e) => e.field));
    const hintFor = (name: string) => (name === "what_it_does" && !d.byAi ? c.hint.what_it_does_plain : c.hint[name]);
    const inv = (name: string) => (bad.has(name) ? raw(' aria-invalid="true"') : "");
    const lab = (name: string) => html`<label for="d-${name}">${name === "url" ? (o.lang === "ko" ? "대표 링크" : "Main link") : (F[name] ?? name)}${hintFor(name) ? html` <span class="hint">${hintFor(name)}</span>` : ""}</label>`;
    const err = v.error
      ? html`<div class="err" role="alert">${c.errors[v.error.code] ?? v.error.code}${v.error.slug ? html` <a href="${pathFor(o.lang, `/dashboard/tools/${v.error.slug}`)}">${c.open}</a>` : ""}${errorList(o.lang, v.error.fields)}</div>`
      : "";
    main = html`${repoForm}
<section class="card"><h2>${c.passH}</h2><ul class="checks">
<li><i class="ic" aria-hidden="true">✓</i><div><b>${c.pass.mine}</b><span>${c.pass.mineD(login)}</span></div></li>
<li><i class="ic" aria-hidden="true">✓</i><div><b>${c.pass.open}</b><span>${c.pass.openD(f.pushedAt ? formatDate(o.lang, f.pushedAt) : null)}</span></div></li>
<li><i class="ic" aria-hidden="true">✓</i><div><b>${c.pass.readme}</b><span>${f.readmeChars ? c.pass.readmeD(f.readmeChars) : c.pass.readmeAgain}</span></div></li>
${f.license
    ? html`<li><i class="ic" aria-hidden="true">✓</i><div><b>${c.pass.license(f.license)}</b><span>${c.pass.licenseD}</span></div></li>`
    : html`<li><i class="ic w" aria-hidden="true">!</i><div><b>${c.pass.noLicense}</b><span>${c.pass.noLicenseD}</span></div></li>`}
</ul></section>
<section class="card"><h2>${c.draftH} <span class="tag tag-ok">${c.draftPill}</span></h2>
${d.byAi ? "" : html`<p class="mut">${c.draftNoAi}</p>`}
${err}
<form method="post" action="/submit/publish" class="form">${hl}
<input type="hidden" name="repo" value="${f.repoUrl}"><input type="hidden" name="tags" value="${d.tags.join(", ")}"><input type="hidden" name="by_ai" value="${d.byAi ? "1" : ""}">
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
    main = html`<section class="card ${v.state === "published" ? "ok-card" : "note-card"}" role="status"><h2>${c.doneH[v.state]}</h2><p>${c.doneP[v.state]}</p>
<div class="acts-row">${v.state === "published" ? html`<a class="btn btn-navy" href="${pathFor(o.lang, `/tools/${v.slug}`)}">${c.toPage}</a>` : ""}<a class="btn" href="${pathFor(o.lang, "/dashboard")}">${c.toDash}</a><a class="btn" href="${pathFor(o.lang, "/submit")}">${c.another}</a></div></section>`;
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
    path: "/submit",
    baseUrl: o.baseUrl,
    title: `${c.title} · MakerIndex`,
    description: c.lede,
    nav: "makers",
    noindex: v.kind !== "login" && v.kind !== "start",
    body,
  });
}
