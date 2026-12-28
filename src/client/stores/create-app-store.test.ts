import { afterEach, expect, it } from "vitest";
import { createAppStore } from "./create-app-store";

afterEach(() => sessionStorage.clear());

it("이전 버전에서 저장된 주문을 폐기하고 복구 완료 상태로 전환한다", () => {
  sessionStorage.setItem(
    "order-storage",
    JSON.stringify({
      version: 1,
      state: { order: { productId: "legacy" } },
    }),
  );
  const store = createAppStore();
  expect(store.getState().order).toBeNull();
  expect(store.getState()._hasHydrated).toBe(true);
});

it("상품 종류가 없는 버전 2의 재결제 정보를 주문과 함께 폐기한다", () => {
  sessionStorage.setItem(
    "order-storage",
    JSON.stringify({
      version: 2,
      state: {
        order: { productId: "legacy" },
        resumePayment: { merchantUid: "legacy" },
      },
    }),
  );
  const store = createAppStore();
  expect(store.getState().order).toBeNull();
  expect(store.getState().resumePayment).toBeNull();
});

it("옛 카테고리 값이 담긴 버전 3의 주문을 폐기한다", () => {
  sessionStorage.setItem(
    "order-storage",
    JSON.stringify({
      version: 3,
      state: {
        order: { productId: "legacy", category: "mobile-invitation" },
      },
    }),
  );
  const store = createAppStore();
  expect(store.getState().order).toBeNull();
});
