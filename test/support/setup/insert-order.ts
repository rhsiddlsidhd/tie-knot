import { OrderModel } from "@/server/db/order";
import type { buildOrderInput } from "../factories/build-order-input";
import { nextObjectId } from "./input-sequence";

// 인가와 가격 검증을 거치지 않고 테스트의 초기 주문 상태를 DB에 직접 만든다.
const insertOrder = async (input: ReturnType<typeof buildOrderInput>) => {
  const { pricing, quantity, selectedFeatures } = input.product;
  const order = await OrderModel.create({
    ...input,
    merchantUid: `ORDER-${nextObjectId()}`,
    finalPrice:
      pricing.discountedPrice * quantity +
      selectedFeatures.reduce((total, { price }) => total + price, 0),
  });
  return order.toObject();
};

export { insertOrder };
