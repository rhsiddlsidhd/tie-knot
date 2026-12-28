import { expect, it } from "vitest";
import type { ResumePayment } from "@/domain/checkout";
import { createAppStore } from "../create-app-store";

const previousPayment: ResumePayment = {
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
  subCategory: "candle",
  thumbnail: "https://example.com/old.jpg",
  originalPrice: 2000,
  discountedPrice: 2000,
  discountAmount: 0,
  optionsTotalPrice: 0,
  quantity: 1,
  selectedFeatures: [],
};

it("새 주문을 담으면 이전 결제 상태와 재결제 정보를 초기화한다", () => {
  const store = createAppStore();
  const state = store.getState();
  state.setResumePayment(previousPayment);
  state.setPaymentStatus("FAILED");
  state.setOrder({ productId: "new", quantity: 1, featureIds: [] });
  expect(store.getState()).toMatchObject({
    order: { productId: "new" },
    paymentStatus: "IDLE",
    resumePayment: null,
  });
});

it("재결제를 시작하면 담아 둔 새 주문과 이전 결제 상태를 초기화한다", () => {
  const store = createAppStore();
  const state = store.getState();
  state.setOrder({ productId: "new", quantity: 1, featureIds: [] });
  state.setPaymentStatus("FAILED");
  state.setResumePayment(previousPayment);
  expect(store.getState()).toMatchObject({
    order: null,
    paymentStatus: "IDLE",
    resumePayment: { merchantUid: "previous" },
  });
});
