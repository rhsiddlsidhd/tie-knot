import { expect, it } from "vitest";

import { loginSchema } from "./login";

it("로그인 유지 여부는 문자열로 전달할 수 없다", () => {
  const input = {
    email: "user@example.org",
    password: "Test1!",
    remember: false,
  };
  expect(loginSchema.safeParse(input).success).toBe(true);
  expect(loginSchema.safeParse({ ...input, remember: "false" }).success).toBe(
    false,
  );
});
