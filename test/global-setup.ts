// 시험 전에 시험 전용 DB(.wrangler/test-state)를 새로 만들고 표·예시 데이터를 넣는다. 개발용 DB는 건드리지 않는다.
import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { join } from "node:path";

export const TEST_STATE = ".wrangler/test-state";

export default function setup() {
  rmSync(TEST_STATE, { recursive: true, force: true });
  const wrangler = join("node_modules", "wrangler", "bin", "wrangler.js");
  const run = (...args: string[]) =>
    execFileSync(process.execPath, [wrangler, ...args, "--local", "--persist-to", TEST_STATE], { stdio: "pipe", env: { ...process.env, CI: "1" } });
  run("d1", "migrations", "apply", "makerindex");
  run("d1", "execute", "makerindex", "--file", "seeds/dev.sql");
}
