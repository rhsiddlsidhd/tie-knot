import { defineConfig, devices } from "@playwright/test";

import { APP_PORT } from "./test/support/e2e/environment.mjs";

const baseURL = `http://127.0.0.1:${APP_PORT}`;

export { baseURL };

export default defineConfig({
  testDir: "./test/e2e",
  testMatch: "**/*.spec.ts",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  // 모든 테스트가 DB 하나를 공유하고 테스트마다 초기화하므로 직렬로 실행한다.
  workers: 1,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL, trace: "retain-on-failure" },
  webServer: {
    command: "node scripts/e2e/server.mjs",
    url: `${baseURL}/login`,
    env: {
      BASE_URL: baseURL,
      DEPLOYMENT_BASE_URL: baseURL,
      NEXT_PUBLIC_KAKAO_MAP_API_KEY: "kakao-map-e2e",
    },
    reuseExistingServer:
      !process.env.CI && process.env.E2E_REUSE_SERVER === "1",
    timeout: 120_000,
  },
  projects: [
    {
      name: "core",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
