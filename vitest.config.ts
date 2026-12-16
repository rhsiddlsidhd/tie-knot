import { configDefaults, defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";

// jsdom project가 수집하지 않는 Node 전용 경로. unit project가 담당한다.
const nodeOnlySources = [
  "src/app/api/**",
  "src/app/**/_utils/**",
  "src/ui/stores/slices/**",
  "src/ui/context/**/reducer.*",
];

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
    alias: {
      "server-only": fileURLToPath(
        new URL("./test/support/setup/server-only.ts", import.meta.url),
      ),
    },
  },
  test: {
    // 개발자 .env와 실제 secret에 의존하지 않도록 테스트 전용 값을 고정한다.
    env: {
      JWT_SECRET: "test-jwt-secret-at-least-thirty-two-characters",
      ENTRY_JWT_SECRET: "test-entry-secret-at-least-thirty-two-characters",
      PORTONE_API_SECRET: "test-portone-api-secret",
    },
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: [
            "src/actions/**/*.unit.test.ts",
            "src/adapters/server/**/*.unit.test.ts",
            "src/core/**/*.unit.test.ts",
            "src/app/api/**/*.unit.test.ts",
            "src/app/**/_utils/**/*.unit.test.ts",
            "src/ui/stores/slices/**/*.unit.test.ts",
            "src/ui/context/**/reducer.unit.test.ts",
            "src/boundary.unit.test.ts",
            "src/proxy.unit.test.ts",
            "tooling/**/*.unit.test.mjs",
          ],
          setupFiles: [
            "./test/support/setup/block-network.ts",
            "./test/support/setup/node-polyfill.ts",
          ],
          maxWorkers: 2,
        },
      },
      {
        extends: true,
        test: {
          name: "component",
          environment: "jsdom",
          include: [
            "src/ui/**/*.component.test.{ts,tsx}",
            "src/app/**/*.component.test.{ts,tsx}",
            "src/adapters/browser/**/*.component.test.ts",
          ],
          exclude: [...configDefaults.exclude, ...nodeOnlySources],
          setupFiles: [
            "./test/support/setup/block-network.ts",
            "./test/support/setup/jsdom-polyfill.ts",
          ],
          maxWorkers: 2,
        },
      },
      {
        // Hook·Component → SWR → fetcher 연결을 HTTP 응답만 대체해 검증한다.
        extends: true,
        test: {
          name: "integration-dom",
          environment: "jsdom",
          include: [
            "src/ui/**/*.integration.test.{ts,tsx}",
            "src/app/**/*.integration.test.{ts,tsx}",
          ],
          exclude: [...configDefaults.exclude, ...nodeOnlySources],
          setupFiles: [
            "./test/support/setup/block-network.ts",
            "./test/support/setup/jsdom-polyfill.ts",
          ],
          maxWorkers: 2,
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          environment: "node",
          include: ["test/integration/**/*.integration.test.{ts,tsx}"],
          globalSetup: ["./test/support/setup/mongo-server.ts"],
          fileParallelism: false,
          maxWorkers: 1,
          setupFiles: [
            "./test/support/setup/block-network.ts",
            "./test/support/setup/node-polyfill.ts",
            "./test/support/setup/jsdom-polyfill.ts",
          ],
        },
      },
    ],
  },
});
