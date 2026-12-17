import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // scripts/ 아래 *.test.mjs는 node --test로 돌리는 시험이라 여기서는 뺀다
    include: ["test/**/*.test.ts"],
    globalSetup: ["./test/global-setup.ts"],
    // 시험 파일들이 같은 시험용 DB를 쓰므로 한 번에 하나씩
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
});
