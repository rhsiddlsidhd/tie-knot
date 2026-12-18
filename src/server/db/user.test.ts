import "server-only";
import { expect, it } from "vitest";
import { UserModel } from "./user";

it("역할을 지정하지 않은 사용자는 일반 회원으로 시작한다", () => {
  expect(new UserModel().role).toBe("USER");
});
