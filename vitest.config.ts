import { configDefaults, defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";

const server = ["src/server/**/*", "src/app/api/**/*"];
const client = ["src/client/**/*", "src/app/**/{_components,_hooks}/**/*"];

const screens = ["src/app/**/{page,layout,error,global-error,not-found}"];

const unit = (targets: string[]) =>
  targets.map((path) => path + ".test.{ts,tsx}");
const integration = (targets: string[]) =>
  targets.map((path) => path + ".integration.test.{ts,tsx}");
const unitExclude = [
  ...configDefaults.exclude,
  "**/*.{integration,contract,smoke}.test.{ts,tsx}",
];
const network = "./test/support/setup/block-network.ts";
const mongoGuard = "./test/support/setup/block-mongo.ts";
const node = "./test/support/setup/node-polyfill.ts";
const jsdom = "./test/support/setup/jsdom-polyfill.ts";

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
          name: "unit-node",
          environment: "node",
          include: unit([
            ...server,
            "src/{domain,lib}/**/*",
            "src/app/**/{_constants,_utils}/**/*",
            "src/proxy",
          ]),
          exclude: unitExclude,
          setupFiles: [network, node, mongoGuard],
          maxWorkers: 2,
        },
      },
      {
        extends: true,
        test: {
          name: "unit-jsdom",
          environment: "jsdom",
          include: unit([...client, "src/ui/components/**/*", ...screens]),
          exclude: [...unitExclude, "src/app/api/**", "src/app/**/_utils/**"],
          setupFiles: [network, jsdom, mongoGuard],
          maxWorkers: 2,
        },
      },
      {
        extends: true,
        test: {
          name: "integration-db",
          environment: "node",
          include: [
            ...integration([...server, "src/app/**/page"]),
            "test/support/setup/network-guard.integration.test.ts",
          ],
          globalSetup: ["./test/support/setup/mongo-server.ts"],
          // DB를 공유하므로 clearCollections가 다른 파일의 데이터를 지우지 않도록 직렬 실행한다.
          fileParallelism: false,
          maxWorkers: 1,
          setupFiles: [network, node, "./test/support/setup/input-sequence.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration-dom",
          environment: "jsdom",
          include: integration(client),
          exclude: [...configDefaults.exclude, "src/app/api/**"],
          setupFiles: [
            network,
            jsdom,
            "./test/support/setup/integration-dom.ts",
          ],
          maxWorkers: 2,
        },
      },
    ],
  },
});
