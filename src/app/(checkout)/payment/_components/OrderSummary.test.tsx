import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { CheckoutSummary } from "@/domain/checkout";
import { OrderSummary } from "./OrderSummary";

const order: CheckoutSummary = {
  productType: "digital",
  subCategory: "mobile-wedding-invitation",
  title: "봄날의 청첩장",
  thumbnail: "https://res.cloudinary.com/demo/image/upload/invitation.jpg",
  originalPrice: 12000,
  discountedPrice: 10000,
  discountAmount: 2000,
  finalPrice: 10000,
  quantity: 1,
};

describe("OrderSummary", () => {
  it("주문 내역과 총 결제금액을 보여주고, 옵션이 없으면 옵션 구역은 보여주지 않는다", () => {
    render(<OrderSummary order={order} />);

    expect(screen.getByText("봄날의 청첩장")).toBeInTheDocument();
    expect(screen.getByText("총 결제금액").parentElement).toHaveTextContent(
      "10,000원",
    );
    expect(screen.queryByText(/옵션/)).not.toBeInTheDocument();
  });

  it("옵션이 있는 지난 주문이면 옵션과 옵션 총액을 보여준다", () => {
    render(
      <OrderSummary
        order={{
          ...order,
          finalPrice: 15000,
          optionsTotalPrice: 5000,
          selectedFeatures: [
            {
              featureId: "feature-1",
              code: "GUESTBOOK",
              label: "방명록",
              price: 5000,
            },
          ],
        }}
      />,
    );

    expect(screen.getByText("- 방명록")).toBeInTheDocument();
    expect(screen.getByText("옵션 총액").parentElement).toHaveTextContent(
      "+5,000원",
    );
    expect(screen.getByText("총 결제금액").parentElement).toHaveTextContent(
      "15,000원",
    );
  });

  it("모바일 청첩장이면 발행·열람 기한·환불 불가를 안내한다", () => {
    render(<OrderSummary order={order} />);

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

  it("모바일 청첩장이 아닌 디지털 상품이면 초대장 이름과 안내를 보여주지 않는다", () => {
    render(
      <OrderSummary
        order={{
          ...order,
          title: "예식 순서지 파일",
          subCategory: "program-book",
        }}
      />,
    );

    expect(screen.getByText("디지털 상품")).toBeInTheDocument();
    expect(
      screen.getByText("배송 없이 온라인으로 제공됩니다."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("디지털 상품 특성상 구매 후 환불이 불가합니다."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/초대장|청첩장|발행|배송지/),
    ).not.toBeInTheDocument();
  });

  it("실물 상품이면 배송 안내만 하고 디지털 안내는 보여주지 않는다", () => {
    render(
      <OrderSummary
        order={{
          ...order,
          productType: "physical",
          subCategory: "candle",
          title: "답례품 캔들",
        }}
      />,
    );

    expect(screen.getByText("배송 상품")).toBeInTheDocument();
    expect(screen.getByText("입력한 배송지로 배송됩니다.")).toBeInTheDocument();
    expect(
      screen.queryByText(/디지털|환불|초대장|호스팅|이메일/),
    ).not.toBeInTheDocument();
  });
});
