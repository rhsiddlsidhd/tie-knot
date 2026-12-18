import { describe, expect, it } from "vitest";
import { isPageTitle } from "./page";

describe("isPageTitle", () => {
  it("등록된 페이지 키 payment를 인정한다", () => {
    expect(isPageTitle("payment")).toBe(true);
  });

  it.each(["", "Payment", "/payment", "주문하기", "toString", "__proto__"])(
    "등록된 키와 정확히 일치하지 않는 '%s'를 거부한다",
    (value) => {
      expect(isPageTitle(value)).toBe(false);
    },
  );
});
