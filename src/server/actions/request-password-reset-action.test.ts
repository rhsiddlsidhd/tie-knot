import "server-only";
import { expect, it, vi } from "vitest";
import { requestPasswordResetAction } from "./request-password-reset-action";

vi.mock("@/server/data/user", () => ({ requestPasswordResetService: vi.fn() }));

it("잘못된 이메일로 재설정을 요청하면 이메일 오류를 반환한다", async () => {
  const form = new FormData();
  form.set("email", "user@");

  const result = await requestPasswordResetAction(null, form);
  expect(result).toMatchObject({
    success: false,
    error: {
      category: "VALIDATION",
      fieldErrors: { email: [expect.any(String)] },
    },
  });
});
