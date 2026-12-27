import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { MOBILE_INVITATION_CATEGORY } from "@/domain/product-category";
import type { CheckoutItem } from "@/domain/checkout";
import { useCheckoutData } from "@/client/hooks/useCheckoutData";
import { OrderSummary } from "./OrderSummary";

vi.mock("@/client/hooks/useCheckoutData", () => ({ useCheckoutData: vi.fn() }));

const ORDER: CheckoutItem = {
  productId: "product-1",
  productType: "digital",
  category: MOBILE_INVITATION_CATEGORY,
  title: "봄날의 청첩장",
  thumbnail: "https://res.cloudinary.com/demo/image/upload/invitation.jpg",
  originalPrice: 12000,
  discountedPrice: 10000,
  discountAmount: 2000,
  optionsTotalPrice: 5000,
  finalPrice: 15000,
  quantity: 1,
  selectedFeatures: [
    {
      featureId: "feature-1",
      code: "GUESTBOOK",
      label: "방명록",
      price: 5000,
    },
  ],
};

describe("OrderSummary", () => {
  it("loading 중이면 로딩 안내를 렌더링한다", () => {
    vi.mocked(useCheckoutData).mockReturnValue({
      data: null,
      loading: true,
      error: null,
    });
    render(<OrderSummary />);

    expect(screen.getByText("주문 정보를 불러오는 중...")).toBeInTheDocument();
  });

  it("order가 없으면 상품 정보 없음을 안내한다", () => {
    vi.mocked(useCheckoutData).mockReturnValue({
      data: null,
      loading: false,
      error: null,
    });
    render(<OrderSummary />);

    expect(
      screen.getByText("상품 정보를 찾을 수 없습니다."),
    ).toBeInTheDocument();
  });

  it("주문 정보가 있으면 주문 내역과 총 결제금액을 렌더링한다", () => {
    vi.mocked(useCheckoutData).mockReturnValue({
      data: ORDER,
      loading: false,
      error: null,
    });
    render(<OrderSummary />);

    expect(screen.getByText("봄날의 청첩장")).toBeInTheDocument();
    expect(screen.getByText(/방명록/)).toBeInTheDocument();
    expect(screen.getByText(/15,000/)).toBeInTheDocument();
  });
});
