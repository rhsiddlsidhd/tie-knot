import { configDefaults, defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";

const server = ["src/server/**/*", "src/app/api/**/*"];
const client = ["src/client/**/*", "src/app/**/{_components,_hooks}/**/*"];

// 현재 폴더 — 소스 이관 후 이 블록과 아래의 current 참조를 함께 제거한다.
const current = {
  server: [
    "src/{actions,services}/**/*",
    "src/adapters/server/{bcrypt,cookies,jose}/**/*",
  ],
  pure: ["src/boundary"],
  client: [
    "src/ui/{hooks,stores,context,utils}/**/*",
    "src/ui/fetcher",
    "src/adapters/browser/**/*",
  ],
  // 기존 진입점 테스트도 보존한다. page의 DB 배선은 렌더링 없이 검사한다.
  screens: ["src/app/**/{page,layout,error,global-error}"],
  db: ["src/app/**/page"],
};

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
            "src/app/**/_utils/**/*",
            "src/proxy",
            ...current.server,
            ...current.pure,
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
          include: unit([
            ...client,
            "src/ui/components/**/*",
            ...current.client,
            ...current.screens,
          ]),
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
            ...integration([...server, ...current.server, ...current.db]),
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
          include: integration([...client, ...current.client]),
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
