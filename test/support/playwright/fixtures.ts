import { expect, test as base } from "@playwright/test";

import { CONTROL_PORT } from "../e2e/environment.mjs";

const RESET_URL = `http://127.0.0.1:${CONTROL_PORT}/reset`;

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
