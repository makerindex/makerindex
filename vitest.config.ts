import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: ["./test/global-setup.ts"],
    // 시험 파일들이 같은 시험용 DB를 쓰므로 한 번에 하나씩
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
});
