import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { OrderJson } from "@/domain/order";

const { pushMock, setResumePaymentMock, completePaymentMock } = vi.hoisted(
  () => ({
    pushMock: vi.fn(),
    setResumePaymentMock: vi.fn(),
    completePaymentMock: vi.fn(),
  }),
);

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/client/stores/useOrderStore", () => ({
  useOrderStore: (
    selector: (s: { setResumePayment: (data: unknown) => void }) => unknown,
  ) => selector({ setResumePayment: setResumePaymentMock }),
}));

vi.mock("@/server/actions/complete-payment-action", () => ({
  completePaymentAction: completePaymentMock,
}));

import { PaymentButton } from "./PaymentButton";

const buildOrder = (): OrderJson =>
  ({
    id: "order-1",
    merchantUid: "order-merchant-1",
    userId: "user-1",
    buyerName: "홍길동",
    buyerEmail: "buyer@example.com",
    buyerPhone: "01000000000",
    payMethod: "CARD",
    finalPrice: 9500,
    product: {
      productId: "product-1",
      title: "봄맞이 청첩장",
      productType: "physical",
      thumbnail: "https://example.com/thumb.jpg",
      subCategory: "candle",
      pricing: { originalPrice: 10000, discountedPrice: 9000 },
      quantity: 1,
      selectedFeatures: [
        { featureId: "feature-1", code: "WRAP", label: "포장", price: 500 },
      ],
    },
  }) as unknown as OrderJson;

describe("PaymentButton (컨테이너)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("PG 확인 결과 이미 PAID면 결제 페이지로 가지 않고 주문 상세로 이동한다", async () => {
    completePaymentMock.mockResolvedValue({
      success: true,
      data: { status: "PAID" },
    });
    const user = userEvent.setup();
    render(<PaymentButton order={buildOrder()} />);

    await user.click(screen.getByRole("button", { name: /결제하기/ }));

    expect(completePaymentMock).toHaveBeenCalledWith("order-merchant-1");
    expect(pushMock).toHaveBeenCalledWith("/my-orders/order-1");
    expect(setResumePaymentMock).not.toHaveBeenCalled();
  });

  it("PG 확인 결과 미결제면 기존 merchantUid로 재결제 정보와 주문 요약을 저장하고 결제 페이지로 이동한다", async () => {
    completePaymentMock.mockResolvedValue({
      success: true,
      data: { status: "FAILED" },
    });
    const user = userEvent.setup();
    render(<PaymentButton order={buildOrder()} />);

    await user.click(screen.getByRole("button", { name: /결제하기/ }));

    expect(setResumePaymentMock).toHaveBeenCalledWith(
      expect.objectContaining({
        merchantUid: "order-merchant-1",
        title: "봄맞이 청첩장",
        productType: "physical",
        subCategory: "candle",
        thumbnail: "https://example.com/thumb.jpg",
        originalPrice: 10000,
        discountedPrice: 9000,
        discountAmount: 1000,
        optionsTotalPrice: 500,
        finalPrice: 9500,
        quantity: 1,
        selectedFeatures: [
          { featureId: "feature-1", code: "WRAP", label: "포장", price: 500 },
        ],
      }),
    );
    expect(pushMock).toHaveBeenCalledWith("/payment");
  });

  it("PortOne 조회 자체가 실패해도(EXTERNAL_SERVICE) 재결제로 진행한다", async () => {
    completePaymentMock.mockResolvedValue({
      success: false,
      error: { status: 502, message: "포트원 오류" },
    });
    const user = userEvent.setup();
    render(<PaymentButton order={buildOrder()} />);

    await user.click(screen.getByRole("button", { name: /결제하기/ }));

    expect(setResumePaymentMock).toHaveBeenCalledWith(
      expect.objectContaining({ merchantUid: "order-merchant-1" }),
    );
    expect(pushMock).toHaveBeenCalledWith("/payment");
  });
});
