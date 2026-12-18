import { expect, it } from "vitest";

import { authSessionResponseSchema } from "./auth";

it("세션이 없으면 null을 허용하고 모르는 권한은 거부한다", () => {
  expect(authSessionResponseSchema.parse(null)).toBeNull();
  expect(
    authSessionResponseSchema.safeParse({
      role: "UNKNOWN",
      email: "user@example.org",
      userId: "u1",
    }).success,
  ).toBe(false);
});
