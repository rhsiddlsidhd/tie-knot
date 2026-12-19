import { expect, it } from "vitest";

import { banksResponseSchema } from "./bank";

it("은행 목록에서 한국어 은행명이 누락되면 거부한다", () => {
  expect(
    banksResponseSchema.safeParse([{ bank: "001", name: { ko: "은행" } }])
      .success,
  ).toBe(true);
  expect(
    banksResponseSchema.safeParse([{ bank: "001", name: {} }]).success,
  ).toBe(false);
});
