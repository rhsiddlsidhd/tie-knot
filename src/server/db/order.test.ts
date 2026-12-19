import "server-only";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MOBILE_INVITATION_CATEGORY } from "@/domain/product-category";
import { OrderModel, setOrderCancelReason } from "@/server/db/order";

beforeEach(() => {
  vi.spyOn(OrderModel.collection, "findOneAndUpdate").mockResolvedValue(null);
});

afterEach(() => {
  vi.restoreAllMocks();
});

it("상품을 함께 수정하지 않아도 유효한 배송지로 변경할 수 있다", async () => {
  const shipping = {
    receiver: "김철수",
    phone: "010-1234-5678",
    address: "서울시 강남구",
    addressDetail: "101호",
  };

  await expect(
    OrderModel.findOneAndUpdate(
      {},
      { $set: { shipping } },
      { runValidators: true },
    ),
  ).resolves.toBeNull();
});

it("배송이 필요한 상품의 배송지를 제거하면 거부한다", async () => {
  await expect(
    OrderModel.findOneAndUpdate(
      { "product.category": "favor" },
      { $unset: { shipping: 1 } },
      { runValidators: true },
    ),
  ).rejects.toMatchObject({
    errors: {
      shipping: { kind: "required", message: "Path `shipping` is required." },
    },
  });
});

it("모바일초대장으로 한정한 주문은 배송지를 제거할 수 있다", async () => {
  await expect(
    OrderModel.findOneAndUpdate(
      { "product.category": MOBILE_INVITATION_CATEGORY },
      { $unset: { shipping: 1 } },
      { runValidators: true },
    ),
  ).resolves.toBeNull();
});

it("취소 사유가 사라지면 기존 문서의 해당 필드를 제거하는 갱신을 만든다", () => {
  const order = OrderModel.hydrate({ cancelReason: "이전 사유" });
  setOrderCancelReason(order, undefined);
  expect(order.getChanges()).toMatchObject({ $unset: { cancelReason: 1 } });
  expect(order.toObject()).not.toHaveProperty("cancelReason");
});

it("취소 사유가 있으면 문서에 받은 문자열을 기록한다", () => {
  const order = OrderModel.hydrate({});
  setOrderCancelReason(order, "주문자 취소");
  expect(order.getChanges()).toMatchObject({
    $set: { cancelReason: "주문자 취소" },
  });
});
