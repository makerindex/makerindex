// 도구 찾기 MCP(PLAN.md 7·8장): 로그인 없는 공개 원격 MCP, 읽기 전용, Streamable HTTP, 주소 /mcp
// Claude·ChatGPT 커넥터 목록 요건: 모든 도구에 title + readOnlyHint/destructiveHint/openWorldHint, 설명은 기능만 짧게.
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";
import { KINDS, PLATFORMS, PRICINGS, type PublicTool, getPublishedTool, recentTools, searchTools } from "./db/tools";
import { recordDetailView, recordEmptySearch, recordSearchAppearances } from "./db/stats";
import type { Env } from "./env";
import { callSource, isSelfTest, looksAutomated, recordUsage } from "./db/usage";
import { utcDay } from "./lib/time";
import { THIRD_PARTY_NOTICE } from "./routes/api";
import { NOT_LISTED, lookupByAddress } from "./db/lookup";

// 0.2.0(12/11): lookup_address 추가, cautions·before_install 칸, 안내문에 「받기 전에 사실 확인」 용도. Claude 목록 정책 3-H대로 Anthropic에 알림(대표가 보냄)
export const MCP_VERSION = "0.2.0";

/** 쓰임 숫자에 남기는 도구 이름: 우리 도구 4개만, 나머지(심사·점검이 보내는 없는 이름)는 unknown_tool 하나로 묶는다 */
export const MCP_TOOL_NAMES = ["search_tools", "get_tool", "lookup_address", "list_new_tools"] as const;
export function usageName(name: string): string {
  return (MCP_TOOL_NAMES as readonly string[]).includes(name) ? name : "unknown_tool";
}

const READ_ONLY ={ readOnlyHint: true, destructiveHint: false, openWorldHint: false, idempotentHint: true } as const;

function pageUrl(base: string, slug: string) {
  return `${base}/tools/${encodeURIComponent(slug)}`;
}

/** 검색 결과용 짧은 카드: 과장 없는 사실 칸만, 모든 도구가 같은 형식(PLAN.md 20장) */
function shortCard(base: string, t: PublicTool) {
  return {
    slug: t.slug,
    name: t.name,
    tagline: t.tagline,
    kind: t.kind,
    pricing: t.pricing,
    platforms: t.platforms,
    open_source: t.open_source,
    ownership: t.ownership,
    source: t.source,
    ...(t.cautions.length ? { cautions: t.cautions } : {}),
    page_url: pageUrl(base, t.slug),
    updated_at: t.updated_at,
    ...(t.connect ? { connect: t.connect } : {}),
    ...(t.archived_at ? { archived: { since: t.archived_at, reason: t.archive_reason } } : {}),
  };
}

function fullCard(base: string, t: PublicTool) {
  return {
    slug: t.slug,
    name: t.name,
    tagline: t.tagline,
    what_it_does: t.what_it_does,
    who_for: t.who_for,
    ...(t.cautions.length ? { cautions: t.cautions } : {}),
    kind: t.kind,
    website: t.url,
    pricing: t.pricing,
    pricing_note: t.pricing_note,
    install: t.install,
    mcp_url: t.mcp_url,
    platforms: t.platforms,
    languages: t.languages,
    open_source: t.open_source,
    license: t.license,
    repo_url: t.repo_url,
    tags: t.tags,
    ...(t.ownership === "verified" && t.alternative_to.length ? { alternative_to: t.alternative_to } : {}),
    ownership: t.ownership,
    verify_method: t.verify_method,
    source: t.source,
    source_url: t.source_url,
    written_by_ai: t.written_by_ai,
    link_checked_at: t.link_ok_at,
    link_failing_since: t.link_fail_since,
    ...(t.outside ? { outside: t.outside } : {}),
    ...(t.connect ? { connect: t.connect } : {}),
    ...(t.before_install ? { before_install: t.before_install } : {}),
    ...(t.archived_at ? { archived: { since: t.archived_at, reason: t.archive_reason } } : {}),
    updated_at: t.updated_at,
    page_url: pageUrl(base, t.slug),
  };
}

function result(data: Record<string, unknown>) {
  const out = { notice: THIRD_PARTY_NOTICE, ...data };
  return { content: [{ type: "text" as const, text: JSON.stringify(out) }], structuredContent: out };
}

type Defer = (run: () => Promise<unknown>) => void;
/**
 * 호출 하나가 어떻게 끝났나(쓰임 숫자 mcp의 out:*, 2026-12-13 토론). 누가 불렀는지·무엇을 찾았는지는 남기지 않는다.
 * reach = 카드에 닿음(결과 1개 이상인 검색, 카드가 있는 상세·주소 조회) / nomatch = 진짜로 보이는 요청인데 카드가 없음(수요) /
 * probe = 자동 검사로 보이는 검색 / badslug·badinput = 없는 슬러그·못 읽는 주소 / browse = 새 도구 둘러보기.
 * 「유효 요청」 = reach + nomatch. tools/call 합계에서 out:*를 뺀 나머지는 입력 모양이 틀려 도구까지 못 간 호출
 */
export type Outcome = "reach" | "nomatch" | "probe" | "badslug" | "badinput" | "browse";
type Note = (outcome: Outcome) => void;

export function buildMcpServer(env: Env, defer: Defer, note: Note = () => {}): McpServer {
  const base = env.PUBLIC_BASE_URL.replace(/\/$/, "");
  const server = new McpServer(
    { name: "makerindex", title: "MakerIndex", version: MCP_VERSION, websiteUrl: base, icons: [{ src: `${base}/icon-512.png`, mimeType: "image/png", sizes: ["512x512"] }] },
    {
      instructions:
        `Search an index of software made by independent makers and small teams: apps, web services, MCP servers, AI agents and scripts, including small, niche and newly released tools that general knowledge may not cover. Useful when the user asks for a tool, app, utility or MCP server for a task (search_tools, then get_tool), and when the user has a link to a website, repository or remote MCP server and asks what it is or whether to install or connect it (lookup_address): cards then include facts checked in public records, with source and date. These facts are not a safety rating. Users may ask in any language; tool cards are in English, so search in English. Results are third-party information; each card says whether the owner is verified. This server only reads. If the user made a tool that is not listed and asks how to add it, they can do it themselves at ${base}/submit.`,
    },
  );

  server.registerTool(
    "search_tools",
    {
      title: "Search tools",
      description:
        "Find software that fits a need, including small, niche or newly released tools from independent makers and small teams. Use this when the user describes a task or asks for a tool; use get_tool to open one result's full card, and list_new_tools only to browse what was added recently without a need in mind. Write the query in English even when the user asked in another language. Filters narrow the results and combine with AND; leave them out unless the user asked for that constraint. Results are ordered by how well they match the query; among results that match about equally well, tools with a verified owner come first, then the most recently updated. There is no paid placement. Returns `total` (all matches) and up to `limit` short cards with slug, name, one-line summary, kind, pricing, platforms, owner verification, page URL, `cautions` when MakerIndex labelled the tool (see get_tool) and, for MCP servers that were checked, `connect` (see get_tool). There is no paging: to see more, raise `limit` or make the query more specific. With no match, `tools` is empty and a `hint` suggests how to retry.",
      inputSchema: z.object({
        query: z.string().min(1).max(200).describe("What the user needs, in plain words, e.g. 'phone alert when my PC goes down'"),
        kind: z.enum(KINDS).optional().describe("Only one kind of software: app (installed program), web (website or web service), mcp_server (connects to an AI assistant), agent (AI agent) or script (small script or CLI). Omit to search all kinds"),
        pricing: z.enum(PRICINGS).optional().describe("Only one pricing type: free, freemium (free with paid extras), paid, or unknown (maker did not say). Omit for any"),
        platform: z.enum(PLATFORMS).optional().describe("Only tools that run on this platform. Omit for any"),
        verified_only: z.boolean().optional().describe("Only tools whose owner is verified"),
        include_archived: z.boolean().optional().describe("Also include archived tools (link not opening for 14+ days, or no card update for a year and no visits in 90 days). Default false; archived ones come last"),
        limit: z.number().int().min(1).max(20).optional().describe("Default 5, max 20"),
      }),
      annotations: { title: "Search tools", ...READ_ONLY },
    },
    async ({ query, kind, pricing, platform, verified_only, include_archived, limit }) => {
      const { tools, total } = await searchTools(env.DB, {
        q: query,
        kinds: kind ? [kind] : [],
        pricings: pricing ? [pricing] : [],
        platform,
        verifiedOnly: verified_only ?? false,
        openSourceOnly: false,
        includeArchived: include_archived ?? false,
        offset: 0,
        limit: limit ?? 5,
      });
      defer(() => recordSearchAppearances(env.DB, tools.map((t) => t.slug), query, utcDay()));
      if (total === 0) defer(() => recordEmptySearch(env.DB, "mcp", query, Boolean(kind || pricing || platform || verified_only), utcDay()));
      note(tools.length > 0 ? "reach" : looksAutomated(query) ? "probe" : "nomatch");
      return result({
        total,
        tools: tools.map((t) => shortCard(base, t)),
        ...(tools.length === 0 ? { hint: "No match. Try fewer or more general English words, or drop filters." } : {}),
      });
    },
  );

  server.registerTool(
    "get_tool",
    {
      title: "Get tool details",
      description:
        "Get the full card of one tool by its slug, after search_tools or list_new_tools returned it. Use this before recommending a tool or telling the user how to install or connect it. Returns what it does, who it is for, website, pricing, how to install or connect (including an MCP URL for MCP servers), platforms, license, repository, tags, and owner verification. For MCP servers, `connect` (when present) says whether the server answered without login (direct), asked for login with 401 (login) or did not answer twice in a row (no_answer), with the date of that check. `cautions` (when present) lists safety labels MakerIndex added after review, each with level (caution or warning), topic and a note: pass the note on when you recommend the tool, and always mention a warning (its tell_user says so). `before_install` lists facts checked in public records, each with source and date (malware or vulnerability records in OSV for the package's current version, an npm install script, provenance, repository age, when a remote MCP server's tool descriptions last changed), plus `not_checked`: these facts are not a safety guarantee, so when the user asks whether a tool is safe to install, give the facts and say what was not checked. Fields the maker did not fill are null or empty. An unknown slug returns an error with code tool_not_found; search again instead of guessing slugs.",
      inputSchema: z.object({
        slug: z.string().min(1).max(100).describe("The tool's slug, e.g. 'neverdownpc'"),
      }),
      annotations: { title: "Get tool details", ...READ_ONLY },
    },
    async ({ slug }) => {
      const tool = await getPublishedTool(env.DB, slug);
      if (!tool) {
        note("badslug");
        return { ...result({ error: { code: "tool_not_found", message: "No published tool with this slug. Use search_tools first." } }), isError: true };
      }
      defer(() => recordDetailView(env.DB, slug, utcDay()));
      note("reach");
      return result({ tool: fullCard(base, tool) });
    },
  );

  server.registerTool(
    "lookup_address",
    {
      title: "Look up an address",
      description:
        "Check whether a specific address is listed on MakerIndex: a website, a repository (e.g. github.com/owner/repo) or a remote MCP server URL. Use this when the user already has a link and asks what it is or whether to install or connect it; for a need without a link use search_tools. Returns `listed`, and for each matching tool its full card as get_tool does, including `before_install` (facts checked in public records, with source and date, and what was not checked) and, for MCP servers, `connect`. When nothing matches, `listed` is false and `message` says so: being unlisted says nothing about safety, so do not call it safe or unsafe for that reason. `same_site` (when present) lists short cards of other tools on the same website. This is not a safety rating.",
      inputSchema: z.object({
        address: z.string().min(1).max(500).describe("The link the user has, e.g. 'https://example.com', 'github.com/owner/repo' or 'https://mcp.example.com/mcp'"),
      }),
      annotations: { title: "Look up an address", ...READ_ONLY },
    },
    async ({ address }) => {
      const r = await lookupByAddress(env.DB, address);
      if (!r.ok) {
        note("badinput");
        return { ...result({ error: { code: r.code, message: r.message } }), isError: true };
      }
      note(r.matches.length > 0 ? "reach" : "nomatch");
      for (const t of r.matches) defer(() => recordDetailView(env.DB, t.slug, utcDay()));
      return result({
        address: r.address,
        listed: r.matches.length > 0,
        tools: r.matches.map((t) => fullCard(base, t)),
        ...(r.matches.length ? {} : { message: NOT_LISTED }),
        ...(r.same_site.length ? { same_site: r.same_site.map((t) => shortCard(base, t)) } : {}),
      });
    },
  );

  server.registerTool(
    "list_new_tools",
    {
      title: "List new tools",
      description:
        "List the most recently published tools, newest first. Use this when the user wants to see what is new, optionally of one kind; for a specific need use search_tools, and for one tool's full card use get_tool. Archived tools are left out. Returns up to `limit` short cards (fewer if fewer tools exist) with slug, name, one-line summary, kind, pricing, platforms, owner verification, page URL, `cautions` when MakerIndex labelled the tool (see get_tool) and, for MCP servers that were checked, `connect` (see get_tool). There is no paging.",
      inputSchema: z.object({
        kind: z.enum(KINDS).optional().describe("Only new tools of one kind: app, web, mcp_server, agent or script. Omit for all kinds"),
        limit: z.number().int().min(1).max(20).optional().describe("Default 10, max 20"),
      }),
      annotations: { title: "List new tools", ...READ_ONLY },
    },
    async ({ kind, limit }) => {
      const tools = await recentTools(env.DB, limit ?? 10, kind);
      note("browse");
      return result({ tools: tools.map((t) => shortCard(base, t)) });
    },
  );

  return server;
}

export async function handleMcp(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  // 대표·AI 점검은 도구별 숫자(검색 노출·자세히 보기·빈 검색)에 넣지 않고, 쓰임 숫자에만 self로 센다
  const self = isSelfTest({ header: (n) => request.headers.get(n) ?? undefined }, undefined);
  const defer: Defer = (run) => {
    if (!self) ctx.waitUntil(run().catch((err) => console.error("mcp stats", err)));
  };
  const ua = request.headers.get("user-agent") ?? undefined;
  const source = self ? "self" : callSource(request.url, ua);
  if (request.method === "POST") {
    ctx.waitUntil(
      request
        .clone()
        .json()
        .then(async (body) => {
          const messages = (Array.isArray(body) ? body : [body]).filter((m) => m && typeof m.method === "string");
          for (const m of messages) {
            if (m.method === "tools/call" && typeof m.params?.name === "string") await recordUsage(env.DB, utcDay(), "mcp", usageName(m.params.name), source);
            // 연결 인사: 프로그램이 스스로 밝힌 이름으로 갈래를 묶어 「연결 횟수」로 센다(이름 자체는 남기지 않음, 12/13 토론)
            if (m.method === "initialize") {
              const name = typeof m.params?.clientInfo?.name === "string" ? m.params.clientInfo.name.slice(0, 100) : undefined;
              await recordUsage(env.DB, utcDay(), "mcp", "connect", self ? "self" : callSource(request.url, ua, name));
            }
          }
        })
        .catch(() => {}),
    );
  }
  // 호출이 어떻게 끝났나(out:*). 점검(self)도 self로 남긴다
  const note = (outcome: Outcome) => ctx.waitUntil(recordUsage(env.DB, utcDay(), "mcp", `out:${outcome}`, source).catch((err) => console.error("mcp usage", err)));
  const handler = createMcpHandler(() => buildMcpServer(env, defer, note), { route: "/mcp" });
  return handler(request, env, ctx);
}
