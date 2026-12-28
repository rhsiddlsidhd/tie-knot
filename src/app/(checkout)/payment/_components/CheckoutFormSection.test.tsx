import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { CheckoutItem } from "@/domain/checkout";

const { createOrderMock, triggerPaymentMock } = vi.hoisted(() => ({
  createOrderMock: vi.fn(),
  triggerPaymentMock: vi.fn(),
}));

vi.mock("@/server/actions/create-order-action", () => ({
  createOrderAction: createOrderMock,
}));
vi.mock("../_hooks/useCheckoutPayment", async () => {
  const { useState } = await import("react");
  return {
    useCheckoutPayment: () => {
      const [errorMessage, setErrorMessage] = useState<string | null>(null);
      return {
        paymentStatus: "IDLE",
        triggerPayment: triggerPaymentMock,
        errorMessage,
        setErrorMessage,
      };
    },
  };
});
vi.mock("@/client/integrations/daum/useDaumPopup", () => ({
  useDaumPopup: () => ({ address: "", handleDaumAddressPopup: vi.fn() }),
}));

import { CheckoutFormSection } from "./CheckoutFormSection";

const digitalOrder: CheckoutItem = {
  productId: "product-1",
  productType: "digital",
  category: "invitation",
  subCategory: "mobile-wedding-invitation",
  title: "봄맞이 청첩장",
  thumbnail: "https://example.com/thumb.jpg",
  originalPrice: 10000,
  discountedPrice: 9000,
  discountAmount: 1000,
  optionsTotalPrice: 0,
  finalPrice: 9000,
  quantity: 1,
  selectedFeatures: [],
};

const submitBuyerInfo = async () => {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("이름"), "홍길동");
  await user.type(screen.getByLabelText("이메일"), "hong@example.com");
  await user.type(screen.getByLabelText("연락처"), "010-1234-5678");
  await user.click(screen.getByRole("checkbox"));
  await user.click(screen.getByRole("button", { name: "결제하기" }));
};

describe("CheckoutFormSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("실물 상품이면 배송지 입력란을 보여준다", () => {
    render(
      <CheckoutFormSection
        order={{ ...digitalOrder, productType: "physical" }}
      />,
    );

    expect(screen.getByText("배송 정보")).toBeInTheDocument();
  });

  it("주문을 저장하면 저장된 주문으로 결제를 시작한다", async () => {
    const createdOrder = { merchantUid: "ORDER-1", finalPrice: 9000 };
    createOrderMock.mockResolvedValue({ success: true, data: createdOrder });
    render(<CheckoutFormSection order={digitalOrder} />);

    expect(screen.queryByText("배송 정보")).not.toBeInTheDocument();
    await submitBuyerInfo();

    await waitFor(() =>
      expect(triggerPaymentMock).toHaveBeenCalledWith(createdOrder),
    );
  });

  it("서버가 주문을 거부하면 이유를 보여주고 결제를 시작하지 않는다", async () => {
    createOrderMock.mockResolvedValue({
      success: false,
      error: {
        status: 400,
        message:
          "상품 가격이 변경되었습니다. 상품 페이지에서 다시 주문해주세요.",
      },
    });
    render(<CheckoutFormSection order={digitalOrder} />);

    await submitBuyerInfo();

    expect(
      await screen.findByText(
        "상품 가격이 변경되었습니다. 상품 페이지에서 다시 주문해주세요.",
      ),
    ).toBeInTheDocument();
    expect(triggerPaymentMock).not.toHaveBeenCalled();
  });
});
