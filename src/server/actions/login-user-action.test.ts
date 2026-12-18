import "server-only";
import { expect, it, vi } from "vitest";
import { loginUserAction } from "./login-user-action";

vi.mock("@/server/data/auth", () => ({ loginUserService: vi.fn() }));

it("로그인 이메일 형식이 잘못되면 이메일 오류를 반환한다", async () => {
  const form = new FormData();
  form.set("email", "invalid");
  form.set("password", "abc123!");

  const result = await loginUserAction(null, form);
  expect(result).toMatchObject({
    success: false,
    error: {
      category: "VALIDATION",
      fieldErrors: { email: [expect.any(String)] },
    },
  });
});
