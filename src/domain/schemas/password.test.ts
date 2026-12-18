import { expect, it } from "vitest";

import { passwordSchema } from "./password";

it("영문과 숫자, 특수문자를 포함하는 6자부터 12자까지 허용한다", () => {
  for (const password of ["Test1!", "Password123!"])
    expect(passwordSchema.safeParse(password).success).toBe(true);
  for (const password of [
    "Abc1!",
    "Password1234!",
    "Test12",
    "Test!!",
    "12345!",
  ])
    expect(passwordSchema.safeParse(password).success).toBe(false);
});
