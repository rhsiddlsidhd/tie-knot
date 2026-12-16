import { fileURLToPath } from "node:url";
import { loadEnvConfig } from "@next/env";
import { defineConfig } from "vitest/config";

loadEnvConfig(process.cwd());

// 실제 외부 API를 호출하므로 기본 Vitest project와 분리한다 — docs/__test/contract.md
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: {
      "server-only": fileURLToPath(
        new URL("./test/support/setup/server-only.ts", import.meta.url),
      ),
    },
  },
  test: {
    name: "contract",
    environment: "node",
    include: ["test/contract/**/*.contract.test.ts"],
    fileParallelism: false,
    testTimeout: 30_000,
    retry: 0,
  },
});
