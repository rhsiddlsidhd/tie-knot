import { describe, expect, it } from "vitest";

import {
  CUSTOMER_INPUT_ROUTES,
  isShippingRequired,
  resolveProductType,
} from "./product-type";

describe("resolveProductType", () => {
  it("모바일 초대장 카테고리는 디지털 상품이다", () => {
    expect(resolveProductType("invitation")).toBe("digital");
  });

  it.each(["favor", "accessory", "guestbook", "ceremony"] as const)(
    "%s 카테고리는 실물 상품이다",
    (category) => {
      expect(resolveProductType(category)).toBe("physical");
    },
  );
});

describe("isShippingRequired", () => {
  it("디지털 상품은 배송이 필요 없다", () => {
    expect(isShippingRequired("digital")).toBe(false);
  });

  it("실물 상품은 배송이 필요하다", () => {
    expect(isShippingRequired("physical")).toBe(true);
  });

  it("상품 종류를 모르면 배송이 필요하다고 본다", () => {
    expect(isShippingRequired(undefined)).toBe(true);
  });
});

describe("CUSTOMER_INPUT_ROUTES", () => {
  it("모바일 청첩장은 초대장 입력 화면으로 연결한다", () => {
    expect(
      CUSTOMER_INPUT_ROUTES["mobile-wedding-invitation"]?.("order-1"),
    ).toBe("/my-orders/order-1/mobile-invitation");
  });

  it("다른 서브카테고리에는 구매 후 정보 입력 경로가 없다", () => {
    expect(Object.keys(CUSTOMER_INPUT_ROUTES)).toEqual([
      "mobile-wedding-invitation",
    ]);
  });
});
