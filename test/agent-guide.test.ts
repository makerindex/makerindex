// 10단계: MakerIndex 스킬(plugin/)과 /docs/agents가 같은 안내서에서 나오고, 안내서가 실제 API와 맞는지
// plugin/ 파일을 다시 만들려면: UPDATE_PLUGIN=1 npx vitest run test/agent-guide.test.ts
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { KINDS, PLATFORMS, PRICINGS } from "../src/db/tools";
import { SKILL_BASE_URL, SKILL_DESCRIPTION, agentGuide, skillMarkdown, workflowYaml } from "../src/lib/agent-guide";
import { CARD_FIELDS, checkCard } from "../src/lib/card";
import { BASE, startApp } from "./helpers";

const VERSION = "0.2.4";
const pluginFiles: Record<string, string> = {
  ".claude-plugin/marketplace.json": `${JSON.stringify(
    {
      name: "makerindex",
      owner: { name: "MakerIndex" },
      description: "Skills for publishing your own tools to MakerIndex.",
      plugins: [{ name: "makerindex", source: "./plugins/makerindex", description: SKILL_DESCRIPTION, version: VERSION }],
    },
    null,
    2,
  )}\n`,
  "plugins/makerindex/.claude-plugin/plugin.json": `${JSON.stringify(
    { name: "makerindex", description: SKILL_DESCRIPTION, version: VERSION, homepage: `${SKILL_BASE_URL}/makers`, license: "MIT" },
    null,
    2,
  )}\n`,
  "plugins/makerindex/skills/makerindex/SKILL.md": skillMarkdown(SKILL_BASE_URL),
};

describe("스킬 파일", () => {
  it("plugin/ 아래 파일이 안내서와 같다", () => {
    for (const [rel, want] of Object.entries(pluginFiles)) {
      const path = join("plugin", rel);
      if (process.env.UPDATE_PLUGIN === "1") {
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, want);
      }
      expect(existsSync(path), path).toBe(true);
      expect(readFileSync(path, "utf8").replace(/\r\n/g, "\n"), path).toBe(want);
    }
  });

  it("스킬 머리말: 이름과 설명(1,024자 이하, 따옴표 없이 한 줄)", () => {
    const md = skillMarkdown(SKILL_BASE_URL);
    expect(md.startsWith("---\nname: makerindex\ndescription: ")).toBe(true);
    expect(SKILL_DESCRIPTION.length).toBeLessThan(1024);
    expect(SKILL_DESCRIPTION).not.toMatch(/[\n:"]/);
  });
});

describe("안내서가 실제 규칙과 맞는다", () => {
  const guide = agentGuide(BASE);

  it("카드 칸을 모두 설명하고, 고를 수 있는 값이 같다", () => {
    for (const f of CARD_FIELDS) expect(guide, f).toContain(`\`${f}\``);
    for (const v of [...KINDS, ...PRICINGS, ...PLATFORMS]) expect(guide, v).toContain(`\`${v}\``);
  });

  it("예시 카드가 실제 검사를 통과한다", () => {
    const json = /```json\n([\s\S]*?)\n```/.exec(guide)?.[1];
    expect(json).toBeTruthy();
    expect(checkCard(JSON.parse(json!)).ok).toBe(true);
  });

  it("GitHub Actions 파일: 이 사이트 주소를 audience로, /api/v1/publish로", () => {
    const y = workflowYaml(BASE);
    expect(guide).toContain(y.trimEnd());
    expect(y).toContain(`audience=${BASE}`);
    expect(y).toContain(`"${BASE}/api/v1/publish"`);
    expect(y).toContain("id-token: write");
  });
});

describe("/docs/agents", () => {
  let ctx: Awaited<ReturnType<typeof startApp>>;
  beforeAll(async () => {
    ctx = await startApp();
  });
  afterAll(async () => ctx?.dispose());

  it("영어 마크다운으로, 한국어 주소에서도 같은 내용", async () => {
    for (const path of ["/docs/agents", "/ko/docs/agents"]) {
      const res = await ctx.fetchApp(path);
      expect(res.status, path).toBe(200);
      expect(res.headers.get("content-type")).toContain("text/markdown");
      expect(await res.text()).toBe(agentGuide(BASE));
    }
  });

  it("API 문서의 GitHub Actions 파일도 같은 것", async () => {
    const page = await (await ctx.fetchApp("/docs/api")).text();
    expect(page).toContain("--data @makerindex.json");
    expect(page).toContain(`audience=${BASE}`);
  });

  it("llms.txt가 안내서를 가리킨다", async () => {
    expect(await (await ctx.fetchApp("/llms.txt")).text()).toContain(`${BASE}/docs/agents`);
  });
});
