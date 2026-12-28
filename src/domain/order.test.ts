import { describe, expect, it } from "vitest";

import { resolveOrderSubCategory } from "./order";

describe("resolveOrderSubCategory", () => {
  it("주문에 저장된 서브카테고리를 그대로 쓴다", () => {
    expect(
      resolveOrderSubCategory({
        productType: "digital",
        subCategory: "program-book",
      }),
    ).toBe("program-book");
  });

  it("값이 없는 디지털 주문은 모바일 청첩장으로 본다", () => {
    expect(resolveOrderSubCategory({ productType: "digital" })).toBe(
      "mobile-wedding-invitation",
    );
  });

  it("값이 없는 실물 주문은 서브카테고리를 정하지 않는다", () => {
    expect(resolveOrderSubCategory({ productType: "physical" })).toBe(
      undefined,
    );
  });
});
