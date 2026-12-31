import { SUB_CATEGORY_MAP } from "@/domain/product-category";
import { OrderModel } from "@/server/db/order";
import type { buildOrderInput } from "../factories/build-order-input";
import { nextObjectId } from "./input-sequence";

// 인가와 가격 검증을 거치지 않고 테스트의 초기 주문 상태를 DB에 직접 만든다.
const insertOrder = async (input: ReturnType<typeof buildOrderInput>) => {
  const { category, pricing, quantity, selectedFeatures = [] } = input.product;
  const order = await OrderModel.create({
    ...input,
    // 주문 요청에는 없고 서버가 상품에서 채우는 값이다.
    product: { ...input.product, subCategory: SUB_CATEGORY_MAP[category][0] },
    merchantUid: `ORDER-${nextObjectId()}`,
    finalPrice:
      pricing.discountedPrice * quantity +
      selectedFeatures.reduce((total, { price }) => total + price, 0),
  });
  return order.toObject();
};

export { insertOrder };
