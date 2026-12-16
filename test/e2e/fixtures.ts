import { expect, test as base } from "@playwright/test";

// scripts/e2e/server.mjs의 control server
const RESET_URL = "http://127.0.0.1:3197/reset";

const test = base.extend<{ resetState: void }>({
  resetState: [
    async ({ request }, use) => {
      const response = await request.post(RESET_URL);
      expect(response.status(), "E2E 상태 초기화").toBe(204);
      await use();
    },
    { auto: true },
  ],
});

export { expect, test };
