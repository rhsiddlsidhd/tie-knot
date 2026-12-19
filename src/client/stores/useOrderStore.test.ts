import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { StoreProvider } from "./StoreProvider";
import { useOrderStore } from "./useOrderStore";

it("결제 상태가 바뀌면 구독한 값도 바뀐다", () => {
  const { result } = renderHook(
    () => ({
      status: useOrderStore((s) => s.paymentStatus),
      setStatus: useOrderStore((s) => s.setPaymentStatus),
    }),
    { wrapper: StoreProvider },
  );
  act(() => result.current.setStatus("PENDING"));
  expect(result.current.status).toBe("PENDING");
});
