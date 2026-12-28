import { act, renderHook } from "@testing-library/react";
import { assert, beforeEach, describe, expect, it, vi } from "vitest";
import type { usePortOnePayment } from "./usePortOnePayment";

const { pushMock, clearOrderMock, usePortOnePaymentMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  clearOrderMock: vi.fn(),
  usePortOnePaymentMock: vi.fn<typeof usePortOnePayment>(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));
vi.mock("@/client/stores/useOrderStore", () => ({
  useOrderStore: (selector: (s: { clearOrder: () => void }) => unknown) =>
    selector({ clearOrder: clearOrderMock }),
}));
vi.mock("./usePortOnePayment", () => ({
  usePortOnePayment: usePortOnePaymentMock,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

import { toast } from "sonner";
import { useCheckoutPayment } from "./useCheckoutPayment";

describe("useCheckoutPayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    usePortOnePaymentMock.mockReturnValue({
      paymentStatus: "IDLE",
      triggerPayment: vi.fn(),
    });
  });

  it("결제 성공 시 주문 정보를 비우고 /payment/success로 이동한다", () => {
    renderHook(() => useCheckoutPayment());

    const [call] = usePortOnePaymentMock.mock.calls;
    assert.isDefined(call);
    const [{ onSuccess }] = call;
    onSuccess("merchant-1");

    expect(clearOrderMock).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("결제가 완료되었습니다!");
    expect(pushMock).toHaveBeenCalledWith(
      "/payment/success?orderId=merchant-1",
    );
  });

  it("결제에 실패하면 오류 문구를 돌려주고 주문 정보를 비우지 않는다", () => {
    const { result } = renderHook(() => useCheckoutPayment());

    const [call] = usePortOnePaymentMock.mock.calls;
    assert.isDefined(call);
    const [{ onError }] = call;
    act(() => onError?.("결제에 실패했습니다."));

    expect(result.current.errorMessage).toBe("결제에 실패했습니다.");
    expect(clearOrderMock).not.toHaveBeenCalled();
  });
});
