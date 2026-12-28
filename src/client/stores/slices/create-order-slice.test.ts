import { expect, it } from "vitest";
import { createAppStore } from "../create-app-store";

it("새 주문을 담으면 이전 결제 상태와 재결제 정보를 초기화한다", () => {
  const store = createAppStore();
  const state = store.getState();
  state.setPaymentStatus("FAILED");
  state.setResumePayment({
    merchantUid: "previous",
    finalPrice: 2000,
    payMethod: "CARD",
    buyerName: "김민수",
    buyerEmail: "buyer@example.com",
    buyerPhone: "010-1234-5678",
    title: "카드",
    productType: "physical",
    userId: "user-1",
    productId: "old",
    message: "",
  });
  state.setOrder({
    productId: "new",
    productType: "digital",
    category: "mobile-invitation",
    title: "초대장",
    thumbnail: "https://example.com/new.jpg",
    originalPrice: 3000,
    discountedPrice: 3000,
    discountAmount: 0,
    optionsTotalPrice: 0,
    finalPrice: 3000,
    quantity: 1,
    selectedFeatures: [],
  });
  expect(store.getState()).toMatchObject({
    order: { productId: "new" },
    paymentStatus: "IDLE",
    resumePayment: null,
  });
});
