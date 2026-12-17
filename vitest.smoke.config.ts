import { defineConfig } from "vitest/config";

// 배포된 운영 앱에 요청하므로 기본 Vitest project와 분리한다 — docs/__test/smoke.md
export default defineConfig({
  test: {
    name: "smoke",
    environment: "node",
    include: ["test/smoke/**/*.smoke.test.ts"],
    fileParallelism: false,
    testTimeout: 30_000,
    retry: 0,
  },
});
