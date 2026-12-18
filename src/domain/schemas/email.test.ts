import { expect, it } from "vitest";

import { emailSchema } from "./email";

it("올바른 이메일만 허용한다", () => {
  expect(emailSchema.safeParse({ email: "user@example.org" }).success).toBe(
    true,
  );
  expect(emailSchema.safeParse({ email: "user" }).success).toBe(false);
});
