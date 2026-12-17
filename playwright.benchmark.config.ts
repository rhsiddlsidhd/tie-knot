import { defineConfig, devices } from "@playwright/test";

import baseConfig from "./playwright.config";

const baseURL = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./test/benchmarks",
  timeout: 180_000,
  expect: { timeout: 10_000 },
  workers: 1,
  retries: 0,
  reporter: [
    ["list"],
    ["json", { outputFile: "test-results/admin-products-benchmark.json" }],
  ],
  use: { ...baseConfig.use, ...devices["Desktop Chrome"], baseURL },
  webServer: {
    command: "node scripts/e2e/server.mjs",
    url: `${baseURL}/login`,
    env: { BASE_URL: baseURL, DEPLOYMENT_BASE_URL: baseURL },
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
