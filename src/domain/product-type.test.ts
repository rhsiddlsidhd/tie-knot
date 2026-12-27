import { describe, expect, it } from "vitest";

import {
  CUSTOMER_INPUT_ROUTES,
  isShippingRequired,
  resolveProductType,
} from "./product-type";

describe("resolveProductType", () => {
  it("모바일 초대장 카테고리는 디지털 상품이다", () => {
    expect(resolveProductType("mobile-invitation")).toBe("digital");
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
  it("디지털 상품만 구매 후 정보 입력 경로가 있다", () => {
    expect(CUSTOMER_INPUT_ROUTES.digital?.("order-1")).toBe(
      "/my-orders/order-1/mobile-invitation",
    );
    expect(CUSTOMER_INPUT_ROUTES.physical).toBeUndefined();
  });
});
