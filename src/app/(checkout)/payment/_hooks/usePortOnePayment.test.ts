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

// paymentStatus가 주문 스토어로 이전됨(OrderSummary와 공유 목적) — 실제 zustand
// create로 대체 구현해 hook의 selector 구독이 실제로 재렌더를 트리거하게 한다.
vi.mock("@/client/stores/useOrderStore", async () => {
  const { create } = await import("zustand");
  const useOrderStore = create<{
    paymentStatus: string;
    setPaymentStatus: (status: string) => void;
  }>((set) => ({
    paymentStatus: "IDLE",
    setPaymentStatus: (status) => set({ paymentStatus: status }),
  }));
  return { useOrderStore };
});

import { completePaymentAction } from "@/server/actions/complete-payment-action";
import { useOrderStore } from "@/client/stores/useOrderStore";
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

describe("usePortOnePayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // useOrderStore는 여기서 실제 zustand create()로 대체 mock됐지만, 정적 타입은
    // 여전히 실제 selector-only 훅 시그니처라 setState가 안 보인다 — mock 전용 캐스팅.
    (
      useOrderStore as unknown as {
        setState: (partial: { paymentStatus: string }) => void;
      }
    ).setState({
      paymentStatus: "IDLE",
    });
    vi.stubEnv("NEXT_PUBLIC_PORTONE_STORE_ID", "store-1");
    vi.stubEnv("NEXT_PUBLIC_PORTONE_CHANNEL_KEY", "channel-1");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("정상 경로: 결제/검증 성공 시 onSuccess를 merchantUid로 호출한다", async () => {
    requestPaymentMock.mockResolvedValue({ paymentId: "merchant-1" });
    vi.mocked(completePaymentAction).mockResolvedValue({
      success: true,
      data: { status: "PAID" },
    });

    const onSuccess = vi.fn();
    const { result } = renderHook(() => usePortOnePayment({ onSuccess }));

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
    expect(onSuccess).toHaveBeenCalledWith("merchant-1");
  });

  it("주문의 결제 식별자·금액·결제수단·상품 ID로 결제를 요청한다", async () => {
    requestPaymentMock.mockResolvedValue({ paymentId: "merchant-1" });
    vi.mocked(completePaymentAction).mockResolvedValue({
      success: true,
      data: { status: "PAID" },
    });
    const { result } = renderHook(() =>
      usePortOnePayment({ onSuccess: vi.fn() }),
    );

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
      const { result } = renderHook(() =>
        usePortOnePayment({ onSuccess: vi.fn() }),
      );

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
    const { result } = renderHook(() =>
      usePortOnePayment({ onSuccess, onError }),
    );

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
    const { result } = renderHook(() =>
      usePortOnePayment({ onSuccess, onError }),
    );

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
    const { result } = renderHook(() =>
      usePortOnePayment({ onSuccess, onError }),
    );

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
    const { result } = renderHook(() =>
      usePortOnePayment({ onSuccess, onError }),
    );

    await act(async () => {
      await result.current.triggerPayment(orderData);
    });

    expect(completePaymentAction).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith("결제 중 오류가 발생했습니다.");
  });
});
