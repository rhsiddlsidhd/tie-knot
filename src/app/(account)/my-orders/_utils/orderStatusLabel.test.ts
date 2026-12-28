import { describe, it, expect } from "vitest";
import { resolveOrderStatusLabel } from "./orderStatusLabel";

const mobileInvitation = {
  productType: "digital",
  subCategory: "mobile-wedding-invitation",
} as const;
const otherDigital = {
  productType: "digital",
  subCategory: "program-book",
} as const;
const physical = { productType: "physical", subCategory: "candle" } as const;

describe("resolveOrderStatusLabel", () => {
  it("모바일 청첩장은 정보 입력과 발행 기준 라벨을 쓴다", () => {
    expect(resolveOrderStatusLabel("CONFIRMED", mobileInvitation)).toBe(
      "정보입력 대기",
    );
    expect(resolveOrderStatusLabel("COMPLETED", mobileInvitation)).toBe(
      "발행완료",
    );
  });

  it("모바일 청첩장이 아닌 디지털 상품은 중립 라벨을 쓴다", () => {
    expect(resolveOrderStatusLabel("CONFIRMED", otherDigital)).toBe("결제완료");
    expect(resolveOrderStatusLabel("COMPLETED", otherDigital)).toBe("완료");
  });

  it("실물 상품은 배송 기준 라벨을 쓴다", () => {
    expect(resolveOrderStatusLabel("CONFIRMED", physical)).toBe("배송준비중");
    expect(resolveOrderStatusLabel("COMPLETED", physical)).toBe("배송완료");
  });

  it("서브카테고리가 저장되지 않은 실물 상품도 배송 기준 라벨을 쓴다", () => {
    expect(
      resolveOrderStatusLabel("CONFIRMED", { productType: "physical" }),
    ).toBe("배송준비중");
  });

  it.each([mobileInvitation, otherDigital, physical])(
    "$subCategory 상품의 주문대기와 취소 라벨은 같다",
    (product) => {
      expect(resolveOrderStatusLabel("PENDING", product)).toBe("주문대기");
      expect(resolveOrderStatusLabel("CANCELLED", product)).toBe("취소");
    },
  );
});
