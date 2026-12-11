// 웹에서 새 도구 올리기(12/11 대표 「시안대로 만들어」: design/mockup-v1/WebSubmit.html).
// GitHub로 로그인한 사람이 자기 개인 계정의 공개 저장소 주소를 넣으면:
// 1) 확인: 내 개인 계정의 저장소인가 · 공개/보관 안 됨/포크 아님 · README 있음 · 이미 목록에 있나(있으면 넘겨받기로)
// 2) 카드 초안: README를 재료로 AI가 영어로 새로 쓴다(가져오기와 같은 지시문, 라이브러리도 받음). 고칠 수 있다.
// 3) 공개: 같은 확인을 한 번 더 하고, 코드 검사·AI 판정기를 거쳐 「주인 확인됨」으로 올린다.
// 단체(조직) 저장소는 로그인만으로 주인을 알 수 없어 받지 않는다(파일·DNS 확인 안내). 저장소 없는 웹 서비스는 다음 단계.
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

/** 한 계정이 하루에 올릴 수 있는 수(시안: 하루 3개) */
export const SUBMIT_PER_DAY = 3;
/** 한 계정이 하루에 누를 수 있는 「확인하기」(AI 초안을 쓰므로 막아 둔다) */
export const CHECKS_PER_DAY = 10;
const UA = "MakerIndex (+https://makerindex.dev)";

/** 가져오기 지시문에서 「라이브러리면 건너뜀」만 뺀다: 만든 사람이 직접 올리는 것이니 종류는 본인이 고른다 */
const WEB_SYSTEM = `${SUMMARY_SYSTEM.split('Reply {"skip":true}')[0]}Reply {"skip":true} only if the data says too little to describe the software.`;

export type StopCode =
  | "bad_url"
  | "not_found"
  | "org"
  | "not_mine"
  | "archived"
  | "fork"
  | "no_readme"
  | "listed"
  | "listed_mine"
  | "github_unavailable"
  | "too_many_checks"
  | "no_github";

export interface RepoFacts {
  /** owner/name(GitHub에 적힌 그대로) */
  repo: string;
  repoUrl: string;
  /** 대표 링크로 고를 수 있는 것: 따로 된 누리집이 열리면 그것과 저장소 */
  links: string[];
  license: string | null;
  description: string;
  pushedAt: string | null;
  readmeChars: number;
  readme: string;
  topics: string[];
  language: string;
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

/**
 * 저장소 확인(시안의 확인 4줄). withReadme가 false면 README는 읽지 않는다(공개 때 다시 확인하는 경우).
 * 남의 사이트를 두드리지 않도록 GitHub API와 저장소에 적힌 누리집 한 번만 연다.
 */
export async function checkRepo(
  db: D1Database,
  owner: Owner,
  input: string,
  o: { githubAuth?: string; fetcher?: Fetcher; withReadme: boolean },
): Promise<RepoCheck> {
  const fetcher = o.fetcher ?? fetch;
  const parsed = githubRepo(input.trim().replace(/^http:\/\//i, "https://").replace(/^(?!https:\/\/)(?:www\.)?github\.com\//i, "https://github.com/"));
  if (!parsed) return { ok: false, code: "bad_url" };
  const me = await db.prepare("SELECT github_id FROM owners WHERE id = ?").bind(owner.id).first<{ github_id: string | null }>();
  if (!me?.github_id) return { ok: false, code: "no_github" };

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
  if (body.owner?.type !== "User") return { ok: false, code: body.owner?.type === "Organization" ? "org" : "not_mine" };
  if (String(body.owner?.id ?? "") !== me.github_id) return { ok: false, code: "not_mine" };
  if (body.private === true) return { ok: false, code: "not_found" };
  if (body.archived === true) return { ok: false, code: "archived" };
  if (body.fork === true) return { ok: false, code: "fork" };

  const repo = githubRepo(s(body.html_url)) ?? parsed;
  const repoUrl = `https://github.com/${repo}`;
  const listed = await listedRepo(db, repo);
  if (listed) return { ok: false, code: listed.owner_id === owner.id && listed.ownership === "verified" ? "listed_mine" : "listed", slug: listed.slug };

  const home = s(body.homepage);
  const links = [repoUrl];
  if (/^https:\/\//i.test(home) && !/^https:\/\/(www\.)?github\.com\//i.test(home) && (await linkAlive(home, fetcher))) links.unshift(home);
  for (const url of links) {
    const taken = await linkTaken(db, { url } as Card);
    if (taken) return { ok: false, code: taken.owner_id === owner.id ? "listed_mine" : "listed", slug: taken.slug };
  }

  let text = "";
  if (o.withReadme) {
    text = await readme(fetcher, repo, o.githubAuth);
    if (text.length < 40) return { ok: false, code: "no_readme" };
  }
  return {
    ok: true,
    facts: {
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

/** 카드 초안. AI가 못 쓰면 저장소 이름·설명으로 빈칸이 많은 초안을 준다 */
export async function draftCard(ai: AiBinding | undefined, f: RepoFacts): Promise<Draft> {
  const data = [
    `repository: ${f.repo}`,
    `description: ${f.description}`,
    f.topics.length ? `topics: ${f.topics.join(", ")}` : "",
    f.language ? `main language: ${f.language}` : "",
    `license: ${f.license ?? "none"}`,
    `readme excerpt:\n${f.readme}`,
  ]
    .filter(Boolean)
    .join("\n");
  const sum: Summary | null = ai ? await summarizeWith(ai, WEB_SYSTEM, data) : null;
  const pricing: Pricing = f.license ? "free" : "unknown";
  if (sum) return { name: sum.name, kind: sum.kind ?? "", tagline: sum.tagline, what_it_does: sum.what_it_does, who_for: sum.who_for, pricing, url: f.links[0]!, tags: sum.tags, byAi: true };
  return { name: f.repo.split("/")[1]!, kind: "", tagline: f.description.slice(0, 120), what_it_does: "", who_for: "", pricing, url: f.links[0]!, tags: [], byAi: false };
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
  | { ok: true; slug: string; state: "published" | "held_for_review" }
  | { ok: false; stop: RepoCheck & { ok: false } }
  | { ok: false; facts: RepoFacts; draft: Draft; code: "invalid_card" | "review_rejected" | "similar_tool" | "quota_exceeded" | "duplicate_link"; fields?: CardError[]; slug?: string };

/** 공개하기: 저장소 확인을 다시 하고(초안을 받은 뒤 바뀌었을 수 있어서) 카드를 올린다. 「주인 확인됨」으로 */
export async function submitFromWeb(
  db: D1Database,
  owner: Owner,
  form: Record<string, unknown>,
  o: { review: (card: Card) => Promise<ReviewResult>; githubAuth?: string; fetcher?: Fetcher },
): Promise<SubmitResult> {
  const check = await checkRepo(db, owner, s(form.repo), { ...o, withReadme: false });
  if (!check.ok) return { ok: false, stop: check };
  const f = check.facts;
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
    await db
      .prepare(
        `INSERT INTO tools (id, slug, name, tagline, what_it_does, who_for, kind, url, url_norm, pricing, pricing_note, install, mcp_url,
           platforms, languages, open_source, license, repo_url, tags, original_lang, original_text, alternative_to,
           status, ownership, verify_method, owner_id, github_repo, github_repo_owner_id, publish_method, source, written_by_ai,
           review_state, review_codes, link_checked_at, link_ok_at, published_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'verified', 'github_repo', ?, ?, ?, 'key', 'agent', ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        slug,
        ...cardValues(card),
        status,
        owner.id,
        f.repo,
        me?.github_id ?? null,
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
  await db
    .prepare("INSERT INTO verifications (id, tool_id, owner_id, method, token, status, checked_at, created_at) VALUES (?, ?, ?, 'github_repo', '-', 'passed', ?, ?)")
    .bind(newId("ver"), id, owner.id, now, now)
    .run();
  await logActivity(db, { actorType: "owner", actorId: owner.id, ownerId: owner.id, action: "tool.create", targetType: "tool", targetId: id, detail: { slug, status, review: r.verdict, via: "web" } });
  return { ok: true, slug, state: hold ? "held_for_review" : "published" };
}
