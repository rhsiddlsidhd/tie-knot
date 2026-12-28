import "client-only";

import type { StateCreator } from "zustand";
import type { CheckoutSelection, ResumePayment } from "@/domain/checkout";
import type { PayStatus } from "@/domain/payment";
import type { AppStore } from "../create-app-store";

interface OrderSlice {
  order: CheckoutSelection | null;
  setOrder: (selection: CheckoutSelection) => void;
  clearOrder: () => void;
  paymentStatus: PayStatus | "IDLE";
  setPaymentStatus: (status: PayStatus | "IDLE") => void;
  _hasHydrated: boolean;
  setHasHydrated: (state: boolean) => void;
  // PENDING 주문 재결제(GH #78) — PG상 진짜 미결제로 확인된 기존 주문을 같은
  // merchantUid로 재시도할 때 PaymentButton이 채우고, 상품 ID 없이 열린 결제 화면의
  // RetryCheckout이 이 값으로 buyer info 폼 대신 재결제 확인 뷰를 렌더한다.
  resumePayment: ResumePayment | null;
  setResumePayment: (data: ResumePayment) => void;
  clearResumePayment: () => void;
}

const createOrderSlice: StateCreator<AppStore, [], [], OrderSlice> = (set) => ({
  order: null,
  // order 트리거 시점(구매하기/결제하기)과 paymentStatus 트리거 시점(체크아웃 폼 제출)이
  // 서로 달라, 리셋 안 하면 이전 결제 시도의 상태가 새 주문으로 새어 들어간다. 같은 이유로
  // resumePayment도 같이 리셋한다 — 안 하면 새 주문(구매하기)에 이전 재결제 시도가 새어든다.
  setOrder: (selection) =>
    set({ order: selection, paymentStatus: "IDLE", resumePayment: null }),
  clearOrder: () => set({ order: null, resumePayment: null }),
  paymentStatus: "IDLE",
  setPaymentStatus: (status) => set({ paymentStatus: status }),
  _hasHydrated: false,
  setHasHydrated: (state) => set({ _hasHydrated: state }),
  resumePayment: null,
  // 재결제도 새 결제 시도이므로 setOrder와 같은 이유로 나머지를 리셋한다.
  setResumePayment: (data) =>
    set({ resumePayment: data, paymentStatus: "IDLE", order: null }),
  clearResumePayment: () => set({ resumePayment: null }),
});

export { createOrderSlice, type OrderSlice };
