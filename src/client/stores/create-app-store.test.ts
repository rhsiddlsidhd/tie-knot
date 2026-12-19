import { afterEach, expect, it } from "vitest";
import { createAppStore } from "./create-app-store";

afterEach(() => sessionStorage.clear());

it("이전 버전에서 저장된 주문을 폐기하고 복구 완료 상태로 전환한다", () => {
  sessionStorage.setItem(
    "order-storage",
    JSON.stringify({
      version: 0,
      state: { order: { productId: "legacy" } },
    }),
  );
  const store = createAppStore();
  expect(store.getState().order).toBeNull();
  expect(store.getState()._hasHydrated).toBe(true);
});
