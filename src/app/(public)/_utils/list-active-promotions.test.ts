import { describe, it, expect } from "vitest";
import { listActivePromotions } from "./list-active-promotions";

describe("listActivePromotions", () => {
  it("한국 시간 2027년 12월 25일이 끝나기 직전까지 할인 배너를 포함한다", () => {
    const promotions = listActivePromotions(
      new Date("2027-12-25T23:59:59+09:00"),
    );

    expect(promotions.map(({ id }) => id)).toEqual([
      "brand-intro",
      "launch-discount",
      "trust-review",
    ]);
  });

  it("한국 시간 2027년 12월 26일부터 할인 배너를 빼고 기한 없는 배너는 남긴다", () => {
    const promotions = listActivePromotions(
      new Date("2027-12-26T00:00:00+09:00"),
    );

    expect(promotions.map(({ id }) => id)).toEqual([
      "brand-intro",
      "trust-review",
    ]);
  });
});
