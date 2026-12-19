import { expect, it } from "vitest";

import { registerSchema } from "./register";

it("가입할 때 비밀번호와 확인 값이 일치해야 한다", () => {
  const input = {
    name: "홍길동",
    email: "user@example.org",
    phone: "010-1234-5678",
    password: "Test1!",
    confirmPassword: "Test1!",
  };
  expect(registerSchema.safeParse(input).success).toBe(true);
  expect(
    registerSchema.safeParse({ ...input, confirmPassword: "Test2!" }).success,
  ).toBe(false);
});
