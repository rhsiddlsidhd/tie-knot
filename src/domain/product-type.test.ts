import { describe, expect, it } from "vitest";

import {
  CUSTOMER_INPUT_ROUTES,
  isProductTypeAllowed,
  isShippingRequired,
  resolveProductNotices,
} from "./product-type";

describe("isProductTypeAllowed", () => {
  it("모바일 청첩장은 디지털 상품만 허용한다", () => {
    expect(isProductTypeAllowed("mobile-wedding-invitation", "digital")).toBe(
      true,
    );
    expect(isProductTypeAllowed("mobile-wedding-invitation", "physical")).toBe(
      false,
    );
  });

  it.each(["candle", "program-book"])(
    "%s 서브카테고리는 고른 상품 종류를 그대로 허용한다",
    (subCategory) => {
      expect(isProductTypeAllowed(subCategory, "digital")).toBe(true);
      expect(isProductTypeAllowed(subCategory, "physical")).toBe(true);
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

describe("resolveProductNotices", () => {
  it("모바일 청첩장은 발행·열람 기한·환불 불가를 안내한다", () => {
    expect(
      resolveProductNotices({
        productType: "digital",
        subCategory: "mobile-wedding-invitation",
      }),
    ).toEqual([
      "결제 후 내 주문에서 초대장 정보를 입력하고 발행할 수 있습니다.",
      "발행한 초대장은 예식일 10일 뒤까지 볼 수 있습니다.",
      "디지털 상품 특성상 구매 후 환불이 불가합니다.",
    ]);
  });

  it("다른 디지털 상품은 초대장 안내 없이 온라인 제공과 환불 불가를 안내한다", () => {
    expect(
      resolveProductNotices({
        productType: "digital",
        subCategory: "program-book",
      }),
    ).toEqual([
      "배송 없이 온라인으로 제공됩니다.",
      "디지털 상품 특성상 구매 후 환불이 불가합니다.",
    ]);
  });

  it("실물 상품은 배송을 안내한다", () => {
    expect(
      resolveProductNotices({ productType: "physical", subCategory: "candle" }),
    ).toEqual(["입력한 배송지로 배송됩니다."]);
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
