import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import type { CreateOrderResult } from "@/domain/checkout";

const { requestPaymentMock } = vi.hoisted(() => ({
  requestPaymentMock: vi.fn(),
}));

vi.mock("@/client/integrations/portone/request-payment", () => ({
  requestPayment: requestPaymentMock,
}));

vi.mock("@/server/actions/complete-payment-action", () => ({
  completePaymentAction: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn() },
}));

import { completePaymentAction } from "@/server/actions/complete-payment-action";
import { createAppStore } from "@/client/stores/create-app-store";
import { StoreProvider } from "@/client/stores/StoreProvider";
import { usePortOnePayment } from "./usePortOnePayment";

const orderData: CreateOrderResult = {
  merchantUid: "merchant-1",
  finalPrice: 10000,
  payMethod: "CARD",
  buyerName: "홍길동",
  buyerEmail: "a@b.com",
  buyerPhone: "010-0000-0000",
  title: "청첩장",
  productType: "digital",
  userId: "user-1",
  productId: "product-1",
  message: "",
};

const renderPayment = (
  options: Parameters<typeof usePortOnePayment>[0],
  store = createAppStore(),
) =>
  renderHook(() => usePortOnePayment(options), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <StoreProvider store={store}>{children}</StoreProvider>
    ),
  });

describe("usePortOnePayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_PORTONE_STORE_ID", "store-1");
    vi.stubEnv("NEXT_PUBLIC_PORTONE_CHANNEL_KEY", "channel-1");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    sessionStorage.clear();
  });

  it("정상 경로: 결제/검증 성공 시 onSuccess를 merchantUid로 호출한다", async () => {
    requestPaymentMock.mockResolvedValue({ paymentId: "merchant-1" });
    vi.mocked(completePaymentAction).mockResolvedValue({
      success: true,
      data: { status: "PAID" },
    });

    const onSuccess = vi.fn();
    const { result } = renderPayment({ onSuccess });

    await act(async () => {
      await result.current.triggerPayment(orderData);
    });

    expect(completePaymentAction).toHaveBeenCalledWith("merchant-1");
    expect(requestPaymentMock).toHaveBeenCalledWith(
      expect.objectContaining({
        redirectUrl: `${location.origin}/payment-result`,
      }),
    );
    await waitFor(() => {
      expect(result.current.paymentStatus).toBe("PAID");
    });
    expect(onSuccess).toHaveBeenCalledExactlyOnceWith("merchant-1", {
      isOnScreen: true,
      isOrderUnchanged: true,
    });
  });

  it("주문의 결제 식별자·금액·결제수단·상품 ID로 결제를 요청한다", async () => {
    requestPaymentMock.mockResolvedValue({ paymentId: "merchant-1" });
    vi.mocked(completePaymentAction).mockResolvedValue({
      success: true,
      data: { status: "PAID" },
    });
    const { result } = renderPayment({ onSuccess: vi.fn() });

    await act(async () => {
      await result.current.triggerPayment(orderData);
    });

    expect(requestPaymentMock).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentId: "merchant-1",
        totalAmount: 10000,
        currency: "CURRENCY_KRW",
        payMethod: "CARD",
        customData: { productId: "product-1" },
      }),
    );
  });

  it.each([
    {
      name: "디지털",
      productType: "digital" as const,
      title: "봄날의 청첩장",
      sent: "DIGITAL",
    },
    {
      name: "실물",
      productType: "physical" as const,
      title: "답례품 캔들",
      sent: "REAL",
    },
  ])(
    "$name 상품이면 상품 종류 $sent와 상품명 그대로의 주문명을 보낸다",
    async ({ productType, title, sent }) => {
      requestPaymentMock.mockResolvedValue({ paymentId: undefined });
      const { result } = renderPayment({ onSuccess: vi.fn() });

      await act(async () => {
        await result.current.triggerPayment({
          ...orderData,
          productType,
          title,
        });
      });

      expect(requestPaymentMock).toHaveBeenCalledWith(
        expect.objectContaining({ productType: sent, orderName: title }),
      );
    },
  );

  it("서버 검증 실패 시 실패 상태로 전환하고 onError를 호출한다", async () => {
    requestPaymentMock.mockResolvedValue({ paymentId: "merchant-1" });
    vi.mocked(completePaymentAction).mockResolvedValue({
      success: false,
      error: { status: 400, message: "결제 검증에 실패했습니다." },
    });

    const onSuccess = vi.fn();
    const onError = vi.fn();
    const { result } = renderPayment({ onSuccess, onError });

    await act(async () => {
      await result.current.triggerPayment(orderData);
    });

    await waitFor(() => {
      expect(result.current.paymentStatus).toBe("FAILED");
    });
    expect(onError).toHaveBeenCalledWith("결제 검증에 실패했습니다.");
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("paymentId가 없으면 결제 정보 오류로 처리하고 completePayment를 호출하지 않는다", async () => {
    requestPaymentMock.mockResolvedValue({ paymentId: undefined });

    const onSuccess = vi.fn();
    const onError = vi.fn();
    const { result } = renderPayment({ onSuccess, onError });

    await act(async () => {
      await result.current.triggerPayment(orderData);
    });

    expect(completePaymentAction).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith("결제 정보가 올바르지 않습니다.");
  });

  it("검증은 성공했지만 상태가 PAID가 아니면 실패로 처리한다", async () => {
    requestPaymentMock.mockResolvedValue({ paymentId: "merchant-1" });
    vi.mocked(completePaymentAction).mockResolvedValue({
      success: true,
      data: { status: "PENDING" },
    });

    const onSuccess = vi.fn();
    const onError = vi.fn();
    const { result } = renderPayment({ onSuccess, onError });

    await act(async () => {
      await result.current.triggerPayment(orderData);
    });

    await waitFor(() => {
      expect(result.current.paymentStatus).toBe("PENDING");
    });
    expect(onError).toHaveBeenCalledWith(
      "결제 검증에 실패했습니다. 고객센터에 문의해주세요.",
    );
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("PortOne SDK 호출이 예외를 던지면 결제 중 오류로 처리한다", async () => {
    requestPaymentMock.mockRejectedValue(new Error("network down"));

    const onSuccess = vi.fn();
    const onError = vi.fn();
    const { result } = renderPayment({ onSuccess, onError });

    await act(async () => {
      await result.current.triggerPayment(orderData);
    });

    expect(completePaymentAction).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith("결제 중 오류가 발생했습니다.");
  });

  it.each([
    { name: "성공", status: "PAID" as const },
    { name: "실패", status: "FAILED" as const },
  ])(
    "확인 중 다른 상품을 고르면 $name 결과가 새 주문의 결제 상태를 바꾸지 않는다",
    async ({ status }) => {
      const store = createAppStore();
      store
        .getState()
        .setOrder({ productId: "product-1", quantity: 1, featureIds: [] });
      requestPaymentMock.mockResolvedValue({ paymentId: "merchant-1" });
      vi.mocked(completePaymentAction).mockImplementation(async () => {
        store
          .getState()
          .setOrder({ productId: "product-2", quantity: 1, featureIds: [] });
        return { success: true, data: { status } };
      });
      const { result } = renderPayment({ onSuccess: vi.fn() }, store);

      await act(async () => {
        await result.current.triggerPayment(orderData);
      });

      expect(store.getState().paymentStatus).toBe("IDLE");
    },
  );
});
