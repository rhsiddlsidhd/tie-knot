import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { createAppStore } from "./create-app-store";
import { StoreProvider } from "./StoreProvider";
import { useOrderStore } from "./useOrderStore";

it("주입한 스토어의 결제 상태를 자식에게 전달한다", () => {
  const store = createAppStore();
  store.getState().setPaymentStatus("PAID");
  const { result } = renderHook(() => useOrderStore((s) => s.paymentStatus), {
    wrapper: ({ children }) => (
      <StoreProvider store={store}>{children}</StoreProvider>
    ),
  });
  expect(result.current).toBe("PAID");
});
