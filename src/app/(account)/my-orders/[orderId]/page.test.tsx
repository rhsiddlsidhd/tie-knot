import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { OrderDetail } from "@/domain/order";

const { getOwnedOrderDetailMock } = vi.hoisted(() => ({
  getOwnedOrderDetailMock: vi.fn(),
}));

vi.mock("@/server/data/order", () => ({
  getOwnedOrderDetail: getOwnedOrderDetailMock,
}));
vi.mock("@/server/data/auth", () => ({
  verifySession: async () => ({
    role: "USER",
    email: "buyer@example.com",
    userId: "user-1",
  }),
}));

import OrderDetailPage from "./page";

const buildDetail = (
  selectedFeatures: OrderDetail["order"]["product"]["selectedFeatures"],
  finalPrice: number,
): OrderDetail => ({
  order: {
    id: "order-1",
    merchantUid: "ORDER-1",
    userId: "user-1",
    buyerName: "홍길동",
    buyerEmail: "buyer@example.com",
    buyerPhone: "010-1234-5678",
    product: {
      productId: "product-1",
      productType: "digital",
      subCategory: "mobile-wedding-invitation",
      title: "봄맞이 청첩장",
      thumbnail: "https://example.com/thumb.jpg",
      pricing: { originalPrice: 10000, discountedPrice: 9000 },
      quantity: 2,
      selectedFeatures,
    },
    finalPrice,
    discountRate: 0,
    discountAmount: 0,
    payMethod: "CARD",
    orderStatus: "CONFIRMED",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    review: null,
  },
  payment: null,
});

const openPage = async () =>
  render(
    await OrderDetailPage({ params: Promise.resolve({ orderId: "order-1" }) }),
  );

const getRow = (label: string) => {
  const row = screen.getByText(label).parentElement;
  if (!row) throw new Error(`${label} 행이 없습니다.`);
  return within(row);
};

describe("주문 상세 페이지", () => {
  it("옵션이 있는 지난 주문이면 옵션별 금액과 합계, 저장된 결제금액을 보여준다", async () => {
    getOwnedOrderDetailMock.mockResolvedValue(
      buildDetail(
        [
          {
            featureId: "feature-1",
            code: "GUESTBOOK",
            label: "방명록",
            price: 5000,
          },
          {
            featureId: "feature-2",
            code: "GALLERY_LIGHTBOX",
            label: "갤러리 확대",
            price: 3000,
          },
        ],
        26000,
      ),
    );

    await openPage();

    expect(getRow("방명록").getByText("5,000원")).toBeInTheDocument();
    expect(getRow("갤러리 확대").getByText("3,000원")).toBeInTheDocument();
    expect(getRow("옵션 합계").getByText("8,000원")).toBeInTheDocument();
    expect(getRow("최종 결제금액").getByText("26,000원")).toBeInTheDocument();
  });

  it("옵션이 없는 주문이면 옵션 합계를 보여주지 않는다", async () => {
    getOwnedOrderDetailMock.mockResolvedValue(buildDetail([], 18000));

    await openPage();

    expect(getRow("최종 결제금액").getByText("18,000원")).toBeInTheDocument();
    expect(screen.queryByText("옵션 합계")).not.toBeInTheDocument();
  });
});
