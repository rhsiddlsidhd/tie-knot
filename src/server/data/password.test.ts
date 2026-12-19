import "server-only";
import { expect, it } from "vitest";
import { hashPassword, comparePasswords } from "./password";

it("해시를 만들 때 사용한 비밀번호만 일치한다", async () => {
  const hash = await hashPassword("pass123!");
  expect(await comparePasswords("pass123!", hash)).toBe(true);
  expect(await comparePasswords("pass124!", hash)).toBe(false);
});
