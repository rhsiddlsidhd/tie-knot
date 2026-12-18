import { expect, it } from "vitest";

import { passwordConfirmationSchema } from "./password-confirmation";

it("확인 비밀번호가 다르면 확인 필드에 오류가 생긴다", () => {
  const input = {
    token: "token",
    password: "Test1!",
    confirmPassword: "Test2!",
  };
  expect(
    passwordConfirmationSchema.safeParse(input).error?.issues[0]?.path,
  ).toEqual(["confirmPassword"]);
});
