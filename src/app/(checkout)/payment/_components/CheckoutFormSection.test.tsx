import { assert, describe, it, expect, vi, beforeEach } from "vitest";
import type { usePortOnePayment } from "../_hooks/usePortOnePayment";
import { render } from "@testing-library/react";

const { pushMock, clearOrderMock, usePortOnePaymentMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  clearOrderMock: vi.fn(),
  usePortOnePaymentMock: vi.fn<typeof usePortOnePayment>(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/server/actions/create-order-action", () => ({
  createOrderAction: vi.fn(),
}));

vi.mock("@/client/stores/useOrderStore", () => ({
  useOrderStore: (
    selector: (s: { clearOrder: () => void; resumePayment: null }) => unknown,
  ) => selector({ clearOrder: clearOrderMock, resumePayment: null }),
}));

vi.mock("../_hooks/usePortOnePayment", () => ({
  usePortOnePayment: usePortOnePaymentMock,
}));
vi.mock("@/client/hooks/useCheckoutData", () => ({
  useCheckoutData: () => ({ data: null as unknown, loading: false }),
}));
vi.mock("../_hooks/useCheckoutForm", () => ({
  useCheckoutForm: () => ({
    errors: {},
    shippingErrors: {},
    requiresShipping: false,
    handleSubmit: vi.fn(),
  }),
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

import { toast } from "sonner";
import { CheckoutFormSection } from "./CheckoutFormSection";

describe("CheckoutFormSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    usePortOnePaymentMock.mockReturnValue({
      paymentStatus: "IDLE",
      triggerPayment: vi.fn(),
    });
  });

  it("결제 성공 시 주문 정보를 비우고 /payment/success로 이동한다", () => {
    render(<CheckoutFormSection />);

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
});
