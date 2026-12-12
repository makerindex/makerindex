// 공개 카드 일괄 점검(2026-12-12 대표 결정 3-A, 연구 글 1호의 바탕). 한 달에 한 번 같은 방법으로 다시 돌려 숫자를 견준다.
// 점검기(/makers/check)와 똑같은 코드(runFindCheck)로 카드의 주소를 하나씩 연다. 사이트마다 페이지·robots.txt·사이트맵·AI 명함 파일 자리 몇 번뿐.
// 한 번에 4곳까지만 연다. 로봇 이름은 점검기와 같은 「MakerIndex page check」(남의 로봇을 사칭하지 않는다).
// 카드는 모두 MakerIndex에 올라 있으므로 「MakerIndex에 올라 있어요」는 늘 됨이고, 글의 숫자에서는 뺀다.
// 결과는 대표 PC에만 남긴다(카드별 결과는 공개하지 않고, 글에는 합계만 쓴다).
//
// 쓰는 법(esbuild로 묶어서 node로 돌린다):
//   npx wrangler d1 execute makerindex --remote --env production --json --command "SELECT slug, name, kind, url, source FROM tools WHERE status='published'" > cards.json
//   npx wrangler d1 execute makerindex --remote --env production --json --command "SELECT url, name FROM mcp_watch" > watch.json
//   npx esbuild scripts/measure/bulk-check.ts --bundle --platform=node --format=esm --outfile=<임시>/bulk.mjs
//   node <임시>/bulk.mjs cards.json watch.json out.json
import { readFileSync, writeFileSync } from "node:fs";
import { CHECK_KEYS, runFindCheck, type FindCheckResult } from "../../src/db/find-check";

type Card = { slug: string; name: string; kind: string; url: string; source: string };
type Watch = { url: string; name: string };

const [cardsPath, watchPath, outPath] = process.argv.slice(2);
if (!cardsPath || !watchPath || !outPath) {
  console.error("usage: bulk.mjs cards.json watch.json out.json");
  process.exit(2);
}
const rows = <T>(p: string): T[] => {
  const j = JSON.parse(readFileSync(p, "utf8"));
  return (Array.isArray(j) ? j[0].results : j.results) as T[];
};
const cards = rows<Card>(cardsPath);
const watch = rows<Watch>(watchPath);

// D1 대신: 목록 조회는 늘 「올라 있음」, mcp_watch 조회는 받아 둔 목록에서 LIKE로 고른다
const like = (pattern: string) => new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".")}$`, "i");
const fakeDb = {
  prepare(sql: string) {
    return {
      bind(...args: unknown[]) {
        return {
          async first() {
            return /FROM tools/.test(sql) ? { slug: "-", name: "-" } : null;
          },
          async all() {
            if (!/FROM mcp_watch/.test(sql)) return { results: [] };
            const [a, b, c] = args as string[];
            const hits = watch.filter((w) => like(a!).test(w.url) || like(b!).test(w.url) || w.url === c);
            return { results: hits.slice(0, 3) };
          },
        };
      },
    };
  },
} as unknown as D1Database;

type Row = { slug: string; kind: string; source: string; url: string; platform: boolean; states: Record<string, string>; facts: Record<string, unknown>; refs: FindCheckResult["refs"]; ms: number };
const out: Row[] = [];
let next = 0;
async function worker() {
  while (next < cards.length) {
    const c = cards[next++]!;
    const t = Date.now();
    try {
      const r = await runFindCheck(fakeDb, c.url);
      out.push({
        slug: c.slug,
        kind: c.kind,
        source: c.source,
        url: c.url,
        platform: r.platform,
        states: Object.fromEntries(r.items.map((i) => [i.key, i.state])),
        facts: Object.fromEntries(r.items.map((i) => [i.key, i.facts])),
        refs: r.refs,
        ms: Date.now() - t,
      });
      console.log(`${out.length}/${cards.length} ${c.slug} ${r.items.map((i) => i.state[0]).join("")}`);
    } catch (e) {
      console.log(`fail ${c.slug} ${e}`);
    }
  }
}
await Promise.all([worker(), worker(), worker(), worker()]);
writeFileSync(outPath, JSON.stringify({ at: new Date().toISOString(), keys: CHECK_KEYS, rows: out }, null, 1));
console.log(`done ${out.length}`);
