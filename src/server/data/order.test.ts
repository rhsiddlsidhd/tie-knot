import "server-only";
import { expect, it, vi } from "vitest";
import { getOwnedOrderDetail } from "./order";

const { order, emptyList } = vi.hoisted(() => ({
  order: {
    _id: "000000000000000000000001",
    userId: "buyer",
    paymentId: "payment",
    product: {
      productId: "removed",
      productType: "physical",
      category: "favor",
      selectedFeatures: [],
    },
  },
  emptyList: () => ({ select: () => ({ lean: async () => [] }) }),
}));
vi.mock("@/server/db/connect", () => ({ dbConnect: async () => {} }));
vi.mock("@/server/db/order", () => ({
  OrderModel: { findById: () => ({ lean: async () => order }) },
}));
vi.mock("@/server/db/mobile-invitation", () => ({
  MobileInvitationModel: { find: emptyList },
}));
vi.mock("@/server/db/product", () => ({ ProductModel: { find: emptyList } }));
vi.mock("@/server/db/review", () => ({ ReviewModel: { find: emptyList } }));
vi.mock("@/server/db/payment", () => ({
  PaymentModel: {
    find: emptyList,
    findById: () => ({
      lean: async () => ({ status: "PENDING", requestAmount: 1000 }),
    }),
  },
}));

it("상품과 청첩장을 찾지 못하면 주문 상세에서 연관 필드를 생략한다", async () => {
  const detail = await getOwnedOrderDetail(order._id, order.userId);
  expect.soft(detail.order.product).not.toHaveProperty("category");
  expect.soft(detail.order).not.toHaveProperty("mobileInvitationStatus");
  expect.soft(detail.order).not.toHaveProperty("mobileInvitationPublicKey");
  expect(detail.order).not.toHaveProperty("virtualAccount");
});

it("서브카테고리가 저장되지 않은 실물 주문도 오류 없이 상세를 돌려준다", async () => {
  const detail = await getOwnedOrderDetail(order._id, order.userId);
  expect(detail.order.product.productType).toBe("physical");
  expect(detail.order.product).not.toHaveProperty("subCategory");
});

it("결제 대기 중에는 주문 상세에 실제 기록된 결제 정보만 담는다", async () => {
  const detail = await getOwnedOrderDetail(order._id, order.userId);
  expect(detail.payment).toStrictEqual({
    status: "PENDING",
    requestAmount: 1000,
  });
});
