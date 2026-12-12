// 웹에서 새 도구 올리기. 12/11 대표 「시안대로 만들어」(design/mockup-v1/WebSubmit.html),
// 12/12 대표 「시안대로 만들어」(design/mockup-v1/SubmitDoor.dc.html): 주소 한 줄이면 저장소가 없어도 올린다.
// GitHub로 로그인한 사람이 주소를 넣으면 세 갈래:
//  A) 내 개인 계정의 공개 저장소 → 지금처럼 README로 초안 → 공개하면 바로 「주인 확인됨」
//  B) 사이트 주소 · 단체 저장소 · 다른 계정의 저장소 → 홈페이지(또는 README)로 초안 → 공개하면 「직접 올림 · 주인 확인 전」,
//     바로 주인 확인 화면으로 넘어가 메타 태그·저장소 파일·DNS 한 줄로 「주인 확인됨」을 받는다(가져온 카드와 같은 등급)
//  C) 이미 목록에 있음 → 새로 만들지 않고 「내 도구예요」(넘겨받기)로
// 한도·검사는 갈래와 상관없이 같다: 하루 3개, 확인하기 10번, 카드 검사 + AI 판정기, 같은 링크 한 번, 거의 같은 카드 막기, 새 계정 보류.
import { type Card, type CardError, checkCard } from "../lib/card";
import { newId } from "../lib/ids";
import { githubRepo } from "../lib/outside";
import type { AiBinding, ReviewResult } from "../lib/review";
import { nowIso } from "../lib/time";
import { PRICINGS, type Kind, KINDS, type Pricing } from "./tools";
import { SUMMARY_SYSTEM, licenseOf, readme } from "./import-github";
import { type Summary, summarizeWith } from "./imports";
import { type Fetcher, linkAlive } from "./links";
import { type Owner, logActivity } from "./owners";
import { addRevision, cardValues, linkTaken, similarTool, takeQuota, uniqueSlug } from "./publish";
import { siteHost } from "./verify";

/** 한 계정이 하루에 올릴 수 있는 수(시안: 하루 3개) */
export const SUBMIT_PER_DAY = 3;
/** 한 계정이 하루에 누를 수 있는 「확인하기」(AI 초안을 쓰므로 막아 둔다) */
export const CHECKS_PER_DAY = 10;
const UA = "MakerIndex (+https://makerindex.dev)";
/** 사이트에서 읽는 양(앞부분만) */
const PAGE_BYTES = 300_000;
const PAGE_TEXT = 4_000;

/** 가져오기 지시문에서 「라이브러리면 건너뜀」만 뺀다: 만든 사람이 직접 올리는 것이니 종류는 본인이 고른다 */
const WEB_SYSTEM = `${SUMMARY_SYSTEM.split('Reply {"skip":true}')[0]}Reply {"skip":true} only if the data says too little to describe the software.`;
/** 사이트 주소로 올릴 때: 재료가 저장소가 아니라 홈페이지 */
const SITE_SYSTEM = WEB_SYSTEM.replace("listings of open-source software", "listings of software")
  .replace("The GitHub repository facts and README excerpt are", "The website's address, title, description and page text are")
  .replace("do not copy sentences from the README", "do not copy sentences from the page")
  .replace("as the README or repository writes it", "as the website writes it")
  .replace("at the top of the README", "on the page");

export type StopCode =
  | "bad_url"
  | "not_found"
  | "archived"
  | "fork"
  | "no_readme"
  | "listed"
  | "listed_mine"
  | "github_unavailable"
  | "site_unreachable"
  | "too_many_checks"
  | "no_github";

/** A: 내 개인 저장소 / repo: 단체·다른 계정의 저장소 / site: 사이트 주소 */
export type SubmitMode = "mine" | "repo" | "site";

export interface RepoFacts {
  mode: SubmitMode;
  /** 공개할 때 다시 확인할 주소(폼에 숨겨 두는 값) */
  address: string;
  /** owner/name(GitHub에 적힌 그대로). 사이트면 null */
  repo: string | null;
  repoUrl: string | null;
  /** 대표 링크로 고를 수 있는 것: 저장소면 따로 된 누리집(열리면)과 저장소, 사이트면 그 주소 하나 */
  links: string[];
  license: string | null;
  description: string;
  pushedAt: string | null;
  /** 초안 재료로 읽은 글자 수(README나 사이트 글) */
  readmeChars: number;
  readme: string;
  topics: string[];
  language: string;
  /** 사이트의 <title> */
  title: string;
}

export type RepoCheck = { ok: true; facts: RepoFacts } | { ok: false; code: StopCode; slug?: string };

interface GhRepo {
  full_name?: unknown;
  html_url?: unknown;
  description?: unknown;
  homepage?: unknown;
  private?: unknown;
  archived?: unknown;
  fork?: unknown;
  pushed_at?: unknown;
  topics?: unknown;
  language?: unknown;
  license?: { spdx_id?: unknown } | null;
  owner?: { id?: unknown; type?: unknown } | null;
}

const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** 이미 목록에 있는 같은 저장소(저장소 칸이나 GitHub 저장소 칸) */
async function listedRepo(db: D1Database, repo: string): Promise<{ slug: string; owner_id: string | null; ownership: string } | null> {
  const url = `https://github.com/${repo}`.toLowerCase();
  return db
    .prepare(
      `SELECT slug, owner_id, ownership FROM tools WHERE status != 'removed'
         AND (lower(github_repo) = ? OR lower(rtrim(repo_url, '/')) = ? OR lower(rtrim(repo_url, '/')) = ? OR lower(rtrim(url, '/')) = ?) LIMIT 1`,
    )
    .bind(repo.toLowerCase(), url, `${url}.git`, url)
    .first<{ slug: string; owner_id: string | null; ownership: string }>();
}

/** 내 것으로 이미 올라와 있으면 관리 화면, 남의 것(또는 가져온 카드)이면 넘겨받기 */
const listedStop = (row: { slug: string; owner_id: string | null }, owner: Owner): RepoCheck => ({ ok: false, code: row.owner_id === owner.id ? "listed_mine" : "listed", slug: row.slug });

/** 사람이 넣은 주소를 저장소 주소 모양으로(github.com/… 앞에 https:// 붙이기) */
const repoInput = (input: string) => input.trim().replace(/^http:\/\//i, "https://").replace(/^(?!https:\/\/)(?:www\.)?github\.com\//i, "https://github.com/");

/** 사이트 주소: https만, 공개 이름(IP·localhost 아님), 조각(#)은 뗀다. http면 https로 바꿔 본다 */
export function siteAddress(input: string): string | null {
  let v = input.trim();
  if (!v || /\s/.test(v)) return null;
  if (/^http:\/\//i.test(v)) v = `https://${v.slice(7)}`;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) v = `https://${v}`;
  try {
    const u = new URL(v);
    if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return null;
    if (!siteHost(u.href)) return null;
    u.hash = "";
    return u.href;
  } catch {
    return null;
  }
}

/** 주소 확인: 저장소 주소면 저장소 확인, 아니면 사이트 확인. withReadme가 false면 초안 재료는 읽지 않는다(공개 때 다시 확인하는 경우) */
export async function checkAddress(
  db: D1Database,
  owner: Owner,
  input: string,
  o: { githubAuth?: string; fetcher?: Fetcher; withReadme: boolean },
): Promise<RepoCheck> {
  const me = await db.prepare("SELECT github_id FROM owners WHERE id = ?").bind(owner.id).first<{ github_id: string | null }>();
  if (!me?.github_id) return { ok: false, code: "no_github" };
  const parsed = githubRepo(repoInput(input));
  if (parsed) return checkRepo(db, owner, me.github_id, parsed, o);
  // github.com의 다른 주소(사용자 페이지·gist 등)는 받지 않는다
  if (/^(https?:\/\/)?(www\.)?github\.com(\/|$)/i.test(input.trim())) return { ok: false, code: "bad_url" };
  const site = siteAddress(input);
  if (!site) return { ok: false, code: "bad_url" };
  return checkSite(db, owner, site, o);
}

/**
 * 저장소 확인. 남의 사이트를 두드리지 않도록 GitHub API와 저장소에 적힌 누리집 한 번만 연다.
 * 내 개인 계정의 저장소면 A(mine), 단체·다른 계정의 저장소면 B(repo).
 */
async function checkRepo(
  db: D1Database,
  owner: Owner,
  githubId: string,
  parsed: string,
  o: { githubAuth?: string; fetcher?: Fetcher; withReadme: boolean },
): Promise<RepoCheck> {
  const fetcher = o.fetcher ?? fetch;
  let body: GhRepo;
  try {
    const res = await fetcher(`https://api.github.com/repos/${parsed}`, {
      headers: { "User-Agent": UA, Accept: "application/vnd.github+json", ...(o.githubAuth ? { Authorization: o.githubAuth } : {}) },
      signal: AbortSignal.timeout(8_000),
    });
    if (res.status === 404 || res.status === 451) return { ok: false, code: "not_found" };
    if (!res.ok) return { ok: false, code: "github_unavailable" };
    body = (await res.json()) as GhRepo;
  } catch {
    return { ok: false, code: "github_unavailable" };
  }
  // 계정 이름은 바뀔 수 있어 숫자 id로 비교한다(주인 확인 github_repo 방법과 같게)
  const mine = body.owner?.type === "User" && String(body.owner?.id ?? "") === githubId;
  if (body.private === true) return { ok: false, code: "not_found" };
  if (body.archived === true) return { ok: false, code: "archived" };
  if (body.fork === true) return { ok: false, code: "fork" };

  const repo = githubRepo(s(body.html_url)) ?? parsed;
  const repoUrl = `https://github.com/${repo}`;
  const listed = await listedRepo(db, repo);
  if (listed) {
    // 내 개인 저장소인데 내 것으로 확인돼 있으면 관리 화면, 아니면 넘겨받기(내가 직접 올린 미확인 카드도 같은 확인 화면으로)
    if (mine) return { ok: false, code: listed.owner_id === owner.id && listed.ownership === "verified" ? "listed_mine" : "listed", slug: listed.slug };
    return listedStop(listed, owner);
  }

  const home = s(body.homepage);
  const links = [repoUrl];
  if (/^https:\/\//i.test(home) && !/^https:\/\/(www\.)?github\.com\//i.test(home) && (await linkAlive(home, fetcher))) links.unshift(home);
  for (const url of links) {
    const taken = await linkTaken(db, { url } as Card);
    if (taken) return listedStop(taken, owner);
  }

  let text = "";
  if (o.withReadme) {
    text = await readme(fetcher, repo, o.githubAuth);
    if (text.length < 40) return { ok: false, code: "no_readme" };
  }
  return {
    ok: true,
    facts: {
      mode: mine ? "mine" : "repo",
      address: repoUrl,
      repo,
      repoUrl,
      links,
      license: licenseOf(body),
      description: s(body.description).replace(/\s+/g, " ").slice(0, 500),
      pushedAt: s(body.pushed_at) || null,
      readmeChars: text.length,
      readme: text,
      topics: Array.isArray(body.topics) ? body.topics.filter((x): x is string => typeof x === "string").slice(0, 12) : [],
      language: s(body.language),
      title: "",
    },
  };
}

const decode = (v: string) =>
  v
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(Math.min(parseInt(n, 16), 0x10ffff)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
const oneLine = (v: string, max: number) => decode(v).replace(/\s+/g, " ").trim().slice(0, max);

/** 홈페이지 HTML에서 제목·설명·보이는 글(앞부분)만 꺼낸다 */
export function pageFacts(doc: string): { title: string; description: string; text: string } {
  const meta = (key: string) => {
    for (const tag of doc.match(/<meta\b[^>]*>/gi) ?? []) {
      const name = /\b(?:name|property)\s*=\s*["']?([^"'\s>]+)/i.exec(tag)?.[1]?.toLowerCase();
      if (name !== key) continue;
      const content = (/\bcontent\s*=\s*"([^"]*)"/i.exec(tag) ?? /\bcontent\s*=\s*'([^']*)'/i.exec(tag))?.[1];
      if (content) return content;
    }
    return "";
  };
  const title = oneLine(meta("og:title") || (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(doc)?.[1] ?? ""), 200);
  const description = oneLine(meta("description") || meta("og:description"), 500);
  const text = oneLine(
    doc
      .replace(/<(script|style|noscript|svg|template|iframe)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]+>/g, " "),
    PAGE_TEXT,
  );
  return { title, description, text };
}

/** 사이트 확인: 이미 목록에 있나 → (초안 때만) 홈페이지를 한 번 열어 읽는다. 공개 때는 열리는지만 본다 */
async function checkSite(db: D1Database, owner: Owner, site: string, o: { fetcher?: Fetcher; withReadme: boolean }): Promise<RepoCheck> {
  const fetcher = o.fetcher ?? fetch;
  const taken = await linkTaken(db, { url: site } as Card);
  if (taken) return listedStop(taken, owner);
  let facts = { title: "", description: "", text: "" };
  if (o.withReadme) {
    try {
      const res = await fetcher(site, { headers: { "User-Agent": UA, Accept: "text/html" }, redirect: "follow", signal: AbortSignal.timeout(8_000) });
      if (res.status >= 400 && ![401, 403, 405, 429].includes(res.status)) return { ok: false, code: "site_unreachable" };
      const type = res.headers.get("content-type") ?? "";
      if (res.ok && (!type || /html|text/i.test(type))) facts = pageFacts((await res.text()).slice(0, PAGE_BYTES));
      else await res.body?.cancel();
    } catch {
      return { ok: false, code: "site_unreachable" };
    }
  } else if (!(await linkAlive(site, fetcher))) return { ok: false, code: "site_unreachable" };
  return {
    ok: true,
    facts: {
      mode: "site",
      address: site,
      repo: null,
      repoUrl: null,
      links: [site],
      license: null,
      description: facts.description,
      pushedAt: null,
      readmeChars: facts.text.length,
      readme: facts.text,
      topics: [],
      language: "",
      title: facts.title,
    },
  };
}

export interface Draft {
  name: string;
  kind: Kind | "";
  tagline: string;
  what_it_does: string;
  who_for: string;
  pricing: Pricing;
  url: string;
  tags: string[];
  /** AI가 초안을 못 썼으면 false(빈칸을 직접 채움) */
  byAi: boolean;
}

/** 제목에서 이름만: 「Tidy Logs — Read logs fast」 → 「Tidy Logs」 */
const nameFromTitle = (title: string) => title.split(/\s+[|·•–—-]\s+|:\s/)[0]!.trim().slice(0, 60);

/** 카드 초안. AI가 못 쓰면 저장소 이름·설명(사이트면 제목·설명)으로 빈칸이 많은 초안을 준다 */
export async function draftCard(ai: AiBinding | undefined, f: RepoFacts): Promise<Draft> {
  const site = f.mode === "site";
  const data = (
    site
      ? [`website: ${f.links[0]}`, f.title ? `title: ${f.title}` : "", f.description ? `description: ${f.description}` : "", `page text:\n${f.readme}`]
      : [
          `repository: ${f.repo}`,
          `description: ${f.description}`,
          f.topics.length ? `topics: ${f.topics.join(", ")}` : "",
          f.language ? `main language: ${f.language}` : "",
          `license: ${f.license ?? "none"}`,
          `readme excerpt:\n${f.readme}`,
        ]
  )
    .filter(Boolean)
    .join("\n");
  const enough = site ? f.title.length + f.description.length + f.readme.length >= 40 : true;
  const sum: Summary | null = ai && enough ? await summarizeWith(ai, site ? SITE_SYSTEM : WEB_SYSTEM, data) : null;
  const pricing: Pricing = f.license ? "free" : "unknown";
  if (sum) return { name: sum.name, kind: sum.kind ?? "", tagline: sum.tagline, what_it_does: sum.what_it_does, who_for: sum.who_for, pricing, url: f.links[0]!, tags: sum.tags, byAi: true };
  const name = site ? nameFromTitle(f.title) || (siteHost(f.links[0]!) ?? "").replace(/^www\./, "") : f.repo!.split("/")[1]!;
  return { name, kind: "", tagline: f.description.slice(0, 120), what_it_does: "", who_for: "", pricing, url: f.links[0]!, tags: [], byAi: false };
}

/** 폼 → 초안(다시 보여 줄 때) */
export function draftFromForm(form: Record<string, unknown>, f: RepoFacts): Draft {
  const kind = s(form.kind);
  const pricing = s(form.pricing);
  const url = s(form.url);
  return {
    name: s(form.name),
    kind: (KINDS as readonly string[]).includes(kind) ? (kind as Kind) : "",
    tagline: s(form.tagline),
    what_it_does: s(form.what_it_does),
    who_for: s(form.who_for),
    pricing: (PRICINGS as readonly string[]).includes(pricing) ? (pricing as Pricing) : "unknown",
    url: f.links.includes(url) ? url : f.links[0]!,
    tags: s(form.tags)
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 4),
    byAi: form.by_ai === "1",
  };
}

export type SubmitResult =
  | { ok: true; slug: string; state: "published" | "held_for_review"; verified: boolean }
  | { ok: false; stop: RepoCheck & { ok: false } }
  | { ok: false; facts: RepoFacts; draft: Draft; code: "invalid_card" | "review_rejected" | "similar_tool" | "quota_exceeded" | "duplicate_link"; fields?: CardError[]; slug?: string };

/** 공개하기: 주소 확인을 다시 하고(초안을 받은 뒤 바뀌었을 수 있어서) 카드를 올린다. 내 개인 저장소면 「주인 확인됨」, 아니면 「직접 올림」 */
export async function submitFromWeb(
  db: D1Database,
  owner: Owner,
  form: Record<string, unknown>,
  o: { review: (card: Card) => Promise<ReviewResult>; githubAuth?: string; fetcher?: Fetcher },
): Promise<SubmitResult> {
  const check = await checkAddress(db, owner, s(form.repo), { ...o, withReadme: false });
  if (!check.ok) return { ok: false, stop: check };
  const f = check.facts;
  const verified = f.mode === "mine";
  const draft = draftFromForm(form, f);
  const bad = (code: Extract<SubmitResult, { facts: RepoFacts }>["code"], extra: { fields?: CardError[]; slug?: string } = {}): SubmitResult => ({ ok: false, facts: f, draft, code, ...extra });

  const checked = checkCard({
    name: draft.name,
    tagline: draft.tagline,
    what_it_does: draft.what_it_does,
    who_for: draft.who_for,
    kind: draft.kind,
    url: draft.url,
    pricing: draft.pricing,
    open_source: !!f.license,
    license: f.license,
    repo_url: f.repoUrl,
    tags: draft.tags,
  });
  if (!checked.ok) return bad("invalid_card", { fields: checked.errors });
  const card = checked.card;
  const similar = await similarTool(db, { col: "owner_id", id: owner.id }, card);
  if (similar) return bad("similar_tool", { slug: similar });
  if (!(await takeQuota(db, "repo_quota", "key", `web:${owner.id}`, SUBMIT_PER_DAY))) return bad("quota_exceeded");

  const r = await o.review(card);
  if (r.verdict === "reject") {
    await logActivity(db, { actorType: "owner", actorId: owner.id, ownerId: owner.id, action: "tool.review_reject", detail: { name: card.name, codes: r.codes, via: "web" } });
    return bad("review_rejected", { fields: r.codes.map((code) => ({ field: "", code, message: code })) });
  }
  // 만든 지 30일 안 된 GitHub 계정(limited)은 저장소 등록과 같게 사람 확인 뒤 공개(관리 화면 보류 목록에 나오도록 hold)
  const young = owner.status === "limited";
  const hold = r.verdict === "hold" || young;
  if (young && !r.codes.includes("new_account")) r.codes.push("new_account");
  const status = hold ? "pending" : "published";
  const me = await db.prepare("SELECT github_id FROM owners WHERE id = ?").bind(owner.id).first<{ github_id: string }>();
  const id = newId("tool");
  const slug = await uniqueSlug(db, card.name);
  const now = nowIso();
  try {
    // 주인이 쓴 카드라 승인 단계 없이 바로(판정기 보류만 대표 검토). 관리 화면에서 고칠 수 있게 publish_method는 'key'(저장소 파일로 관리하는 'repo'가 아님)
    // 확인 전(B) 카드는 github_repo를 비워 둔다: 저장소 주인이라는 증명이 아직 없다(주인 확인은 repo_url로 찾는다)
    await db
      .prepare(
        `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, pricing_note, install, mcp_url,
           platforms, languages, open_source, license, repo_url, tags, original_lang, original_text, alternative_to,
           status, ownership, verify_method, owner_id, github_repo, github_repo_owner_id, publish_method, source, written_by_ai,
           review_state, review_codes, link_checked_at, link_ok_at, published_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'key', 'agent', ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        slug,
        ...cardValues(card),
        status,
        verified ? "verified" : "unverified",
        verified ? "github_repo" : null,
        owner.id,
        verified ? f.repo : null,
        verified ? (me?.github_id ?? null) : null,
        draft.byAi ? 1 : 0,
        hold ? "hold" : "ok",
        r.codes.length ? JSON.stringify(r.codes) : null,
        now,
        now,
        status === "published" ? now : null,
        now,
        now,
      )
      .run();
  } catch (e) {
    if (String(e).includes("UNIQUE")) return bad("duplicate_link");
    throw e;
  }
  await addRevision(db, id, card, { owner: owner.id }, "live", hold ? "hold" : "ok");
  if (verified) {
    await db
      .prepare("INSERT INTO verifications (id, tool_id, owner_id, method, token, status, checked_at, created_at) VALUES (?, ?, ?, 'github_repo', '-', 'passed', ?, ?)")
      .bind(newId("ver"), id, owner.id, now, now)
      .run();
  }
  await logActivity(db, {
    actorType: "owner",
    actorId: owner.id,
    ownerId: owner.id,
    action: "tool.create",
    targetType: "tool",
    targetId: id,
    detail: { slug, status, review: r.verdict, via: f.mode === "site" ? "web_site" : f.mode === "repo" ? "web_repo_unverified" : "web" },
  });
  return { ok: true, slug, state: hold ? "held_for_review" : "published", verified };
}
