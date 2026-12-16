import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./test/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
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
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    {
      name: "core",
      use: { ...devices["Desktop Chrome"] },
      testIgnore: /portone-smoke/,
    },
  ],
});
