import { describe, it, expect } from "vitest";
import { resolveOrderStatusLabel } from "./orderStatusLabel";

describe("resolveOrderStatusLabel", () => {
  it("디지털 상품은 정보 입력과 발행 기준 라벨을 쓴다", () => {
    expect(resolveOrderStatusLabel("CONFIRMED", "digital")).toBe(
      "정보입력 대기",
    );
    expect(resolveOrderStatusLabel("COMPLETED", "digital")).toBe("발행완료");
  });

  it("실물 상품은 배송 기준 라벨을 쓴다", () => {
    expect(resolveOrderStatusLabel("CONFIRMED", "physical")).toBe("배송준비중");
    expect(resolveOrderStatusLabel("COMPLETED", "physical")).toBe("배송완료");
  });

  it.each(["digital", "physical"] as const)(
    "%s 상품의 주문대기와 취소 라벨은 같다",
    (productType) => {
      expect(resolveOrderStatusLabel("PENDING", productType)).toBe("주문대기");
      expect(resolveOrderStatusLabel("CANCELLED", productType)).toBe("취소");
    },
  );
});
