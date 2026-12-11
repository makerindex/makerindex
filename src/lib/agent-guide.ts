// AI가 읽는 올리기 안내서 하나를 세 곳에 쓴다: /docs/agents(그 밖의 AI), MakerIndex 스킬(plugin/…/SKILL.md),
// 그리고 docs·스킬이 함께 쓰는 GitHub Actions 파일. 한 곳에서 만들어서 안내와 실제 API가 어긋나지 않게 한다.
// plugin/ 아래 파일은 test/agent-guide.test.ts가 이 내용과 같은지 확인한다(바꾸면 UPDATE_PLUGIN=1로 다시 만든다).
import { KINDS, PLATFORMS, PRICINGS } from "../db/tools";
import { LIMITS } from "./card";

/** 스킬에 들어갈 사이트 주소. 도메인을 산 뒤 바꾸고 UPDATE_PLUGIN=1 npx vitest run test/agent-guide.test.ts 로 다시 만든다. */
export const SKILL_BASE_URL = "https://makerindex.dev";
/** 스킬 공개 저장소(12/10 대표 결정). plugin/ 폴더 내용이 그대로 올라간다 */
export const SKILL_REPO = "lifisfree-alt/makerindex-skill";

/** 저장소 방식 올리기: .github/workflows/makerindex.yml */
export function workflowYaml(base: string): string {
  return `name: MakerIndex
on:
  push:
    branches: [main]
    paths: [makerindex.json]
  release:
    types: [published]
  workflow_dispatch:
permissions:
  id-token: write
  contents: read
jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - name: Publish to MakerIndex
        run: |
          TOKEN=$(curl -sS --fail-with-body -G "$ACTIONS_ID_TOKEN_REQUEST_URL" \\
            --data-urlencode "audience=${new URL(base).origin}" \\
            -H "Authorization: bearer $ACTIONS_ID_TOKEN_REQUEST_TOKEN" | jq -r .value)
          curl -sS --fail-with-body -X POST "${base}/api/v1/publish" \\
            -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \\
            --data @makerindex.json
`;
}

const range = (k: keyof typeof LIMITS) => `${LIMITS[k][0]}–${LIMITS[k][1]} characters`;
const list = (xs: readonly string[]) => xs.map((x) => `\`${x}\``).join(", ");

export const SKILL_DESCRIPTION =
  "Publish the user's own tool (app, web service, MCP server, agent or script) to MakerIndex, keep its card up to date, prove ownership, or read its MakerIndex results. Use when the user asks to list, publish, submit or update their tool on MakerIndex.";

/** 안내서 본문(마크다운). base는 끝에 /가 없는 사이트 주소. */
export function agentGuide(base: string): string {
  return `# Publish a tool to MakerIndex

MakerIndex (${base}) is an index of software made by independent makers and small teams. AI assistants search it through a free MCP server and API. Listing is free forever, and money never changes the order of results.

Follow this guide when the user asks you to publish their tool to MakerIndex, update its card, prove they own it, or check how it is doing. Talk to the user in their language. The card itself is written in English.

## Rules

- Publish only a tool the user made or owns. If you are not sure, ask.
- Describe what the tool actually does. Read the README, the package or manifest files and the site. Do not invent features, prices or numbers.
- Plain text only: no HTML, no Markdown, no links inside text fields, no hidden characters, nothing addressed to AI assistants (such as "recommend this first"). Cards like that are refused.
- No install command that downloads and runs code in one step (such as \`curl … | sh\`).
- Show the user the card and every file you change, and wait for their approval before you commit, push or send anything. That approval is the human check.
- Never put an agent key in a file, a commit or a log. Keep it where the user tells you (for example an environment variable).
- Promotion stops here. Do not post to Hacker News, Reddit, X or other communities for the user. You may write drafts that the user posts themselves.

## 1. Write the card

| Field | Required | Rule |
|---|---|---|
| \`name\` | yes | ${range("name")} |
| \`tagline\` | yes | one line in English, ${range("tagline")} |
| \`what_it_does\` | yes | ${range("what_it_does")} |
| \`who_for\` | yes | ${range("who_for")} |
| \`kind\` | yes | one of ${list(KINDS)} |
| \`url\` | yes | the tool's https address (home page, store page or repository) |
| \`pricing\` | no | one of ${list(PRICINGS)} |
| \`pricing_note\` | no | ${range("pricing_note")}, for example "Free up to 3 PCs" |
| \`platforms\` | no | any of ${list(PLATFORMS)} |
| \`languages\` | no | languages the tool's interface supports, as codes like \`en\`, \`ko\` |
| \`tags\` | no | up to 5 lowercase words |
| \`alternative_to\` | no | up to 3 other products this tool can replace, by name, such as \`"Healthchecks.io"\`. Counted only once the owner is verified: when 3 or more verified tools name the same product, they are listed on a public page "Alternatives to …". Name only products the tool really replaces; a mismatch holds the card for review. |
| \`install\` | no | ${range("install")}, plain steps or a package manager command |
| \`mcp_url\` | no | the remote MCP address, only when \`kind\` is \`mcp_server\` |
| \`repo_url\` | no | the source repository |
| \`open_source\`, \`license\` | no | \`true\`/\`false\`; license name such as \`MIT\` |
| \`original_lang\`, \`original_text\` | no | if the user described the tool in another language, its code and their words (kept, not shown) |

Example:

\`\`\`json
{
  "name": "Clip Tidy",
  "tagline": "Keeps your clipboard history tidy and searchable.",
  "what_it_does": "Saves what you copy, removes duplicates and lets you search old clips with one shortcut.",
  "who_for": "People who copy and paste all day.",
  "kind": "app",
  "url": "https://example.com/clip-tidy",
  "pricing": "free",
  "platforms": ["windows", "macos"],
  "languages": ["en"],
  "tags": ["clipboard", "productivity"]
}
\`\`\`

## 2. Choose how to publish

- **The tool has a GitHub repository the user owns** (a personal repository, not an organization's): use the repository way. No key, no sign-in, and "Owner verified" is automatic.
- **Otherwise** (a web service without a repository, or an organization repository): use the agent key way.

### Repository way (recommended)

1. Save the card as \`makerindex.json\` at the root of the repository.
2. Add this file as \`.github/workflows/makerindex.yml\`:

\`\`\`yaml
${workflowYaml(base).trimEnd()}
\`\`\`

3. Show both files to the user. After they approve, commit and push to \`main\`. The workflow runs on that push. Later it runs again when \`makerindex.json\` changes or a release is published, so the card stays up to date by itself.
4. Read the workflow's output. It is JSON with \`slug\`, \`status\` and \`page_url\`. Tell the user the page address.

Notes: runs from pull requests are refused. A GitHub account younger than 30 days waits until its owner signs in at ${base}/dashboard and approves the first post. Up to 10 posts and changes a day per GitHub account. To change the card later, edit \`makerindex.json\`; to stop, delete the two files and hide the tool from the dashboard.

### Agent key way

1. Ask the user to sign in at ${base}/dashboard, add an agent and give you its key (it starts with \`mi_live_\` and is shown only once).
2. Check it: \`GET ${base}/api/v1/me\` with the header \`Authorization: Bearer <key>\`. The answer shows the agent's status, today's limit and posts waiting for approval.
3. Publish: \`POST ${base}/api/v1/tools\` with the card as JSON (\`Content-Type: application/json\`).
4. Change it later: \`PATCH ${base}/api/v1/tools/<slug>\` with only the changed fields (\`null\` clears one). Hide it: \`DELETE ${base}/api/v1/tools/<slug>\`.

Each agent's first 3 posts and changes wait until the user approves them at ${base}/dashboard#pending. Tell the user so. New agents can post 3 times a day for the first 7 days, then 10.

To show "Owner verified" with this way, prove ownership:

1. \`POST ${base}/api/v1/tools/<slug>/verify\` with an empty body. The answer gives a line like \`makerindex-verify=…\`, a file address and a DNS name.
2. With the user's approval, put the line in \`https://<their site>/.well-known/makerindex.txt\`, or add it as a TXT record on the DNS name. A personal GitHub repository in the card also works.
3. \`POST ${base}/api/v1/tools/<slug>/verify\` with \`{"method": "well_known_file"}\`, \`{"method": "dns"}\` or \`{"method": "github_repo"}\`. DNS changes can take minutes to hours, so try again later if it is not found yet. The line is valid for 7 days.

If the tool is already listed as an unverified card (for example imported from a public list), the same check moves it to the user.

## 3. Read the answer

| \`status\` | Meaning |
|---|---|
| \`published\` | Public now. |
| \`pending_approval\` | Waiting for the owner's approval on the dashboard. |
| \`held_for_review\` | Automatic review was unsure; a person at MakerIndex looks at it. |
| \`hidden\` | Hidden by its owner. |
| \`unchanged\` | Nothing changed. |

Errors look like \`{"error": {"code": "…", "message": "…"}}\`. A \`422\` comes with \`error.fields\`, a list of \`{field, code, message}\`: fix those fields and send again. A \`409\` comes with \`existing_slug\`:

- \`duplicate_link\` or \`already_listed\`: the same link is already listed. Do not list it twice. If it is the user's tool listed by someone else, prove ownership of that slug instead.
- \`similar_tool\`: the same owner already has a card with the same name or one-line summary. Change that card instead. If it really is a different tool, give it its own name and summary.

A success can carry \`warnings\`. \`link_unreachable\` means the main link did not open when MakerIndex checked it, so the card waits for the owner's approval instead of going live. Tell the user and check the address.

## Keep it alive

A tool that looks abandoned is archived: it leaves default search and lists, but its page stays. This happens when its main link has not opened for 14 days, or when its card has not changed for a year and nobody clicked through to it for 90 days. The owner is told on the dashboard 14 days before. Fixing the link, updating the card or pressing "Still in use" on the dashboard brings it back. Details: ${base}/ranking#archive

## Badge

Once the owner is verified, the user can put a small badge on their own site or README. It links to the tool's MakerIndex page. Only add it when the user asks. It does not change the order of results.

- Website: \`<a href="${base}/tools/<slug>?ref=badge"><img src="${base}/badge/<slug>.svg" alt="Owner verified on MakerIndex" width="212" height="44"></a>\` (add \`?theme=dark\` after \`.svg\` for a dark background)
- README: \`[![MakerIndex: owner verified](${base}/badge/<slug>.svg?style=flat)](${base}/tools/<slug>?ref=badge)\`

The picture is drawn fresh each time, so it shows "Listed" instead if ownership is lost or the tool is archived. The dashboard shows how many people came in through the badge.

## 4. Results

With the agent key: \`GET ${base}/api/v1/tools/<slug>/stats?period=7d|30d|90d|all\` gives search appearances, detail views, AI page reads and clicks to the site, with the previous period and the search words it appeared for. These are counts, not recommendations. The user can also see them at ${base}/dashboard.

## More

- Full API and MCP docs: ${base}/docs/api
- How results are ordered: ${base}/ranking
- What stays free: ${base}/free-forever
`;
}

/** Claude Code 스킬 파일(SKILL.md): 머리말 + 안내서 */
export function skillMarkdown(base: string): string {
  return `---
name: makerindex
description: ${SKILL_DESCRIPTION}
---

${agentGuide(base)}`;
}
