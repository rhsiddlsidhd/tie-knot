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

  it("디지털 상품이면 발행·열람 기한·환불 불가를 안내한다", () => {
    vi.mocked(useCheckoutData).mockReturnValue({
      data: ORDER,
      loading: false,
      error: null,
    });
    render(<OrderSummary />);

    expect(screen.getByText("모바일 초대장")).toBeInTheDocument();
    expect(
      screen.getByText(
        "결제 후 내 주문에서 초대장 정보를 입력하고 발행할 수 있습니다.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("발행한 초대장은 예식일 10일 뒤까지 볼 수 있습니다."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("디지털 상품 특성상 구매 후 환불이 불가합니다."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/이메일|평생|배송지/)).not.toBeInTheDocument();
  });

  it("실물 상품이면 배송 안내만 하고 디지털 안내는 보여주지 않는다", () => {
    vi.mocked(useCheckoutData).mockReturnValue({
      data: { ...ORDER, productType: "physical", title: "답례품 캔들" },
      loading: false,
      error: null,
    });
    render(<OrderSummary />);

    expect(screen.getByText("배송 상품")).toBeInTheDocument();
    expect(screen.getByText("입력한 배송지로 배송됩니다.")).toBeInTheDocument();
    expect(
      screen.queryByText(/디지털|환불|초대장|호스팅|이메일/),
    ).not.toBeInTheDocument();
  });
});
