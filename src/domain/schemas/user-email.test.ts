import { expect, it } from "vitest";

import { userEmailSchema } from "./user-email";

it("이메일 찾기에는 하이픈이 포함된 휴대전화 번호가 필요하다", () => {
  expect(
    userEmailSchema.safeParse({ name: "홍길동", phone: "010-1234-5678" })
      .success,
  ).toBe(true);
  expect(
    userEmailSchema.safeParse({ name: "홍길동", phone: "01012345678" }).success,
  ).toBe(false);
});
