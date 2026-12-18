import "server-only";
import { expect, it, vi } from "vitest";
import { updateUserPasswordAction } from "./update-user-password-action";

vi.mock("@/server/data/user", () => ({ resetUserPasswordService: vi.fn() }));

it("확인 비밀번호가 다르면 해당 필드 오류를 반환한다", async () => {
  const form = new FormData();
  form.set("token", "token");
  form.set("password", "abc123!");
  form.set("confirmPassword", "xyz123!");

  const result = await updateUserPasswordAction(null, form);
  expect(result).toMatchObject({
    success: false,
    error: {
      category: "VALIDATION",
      fieldErrors: { confirmPassword: [expect.any(String)] },
    },
  });
});
