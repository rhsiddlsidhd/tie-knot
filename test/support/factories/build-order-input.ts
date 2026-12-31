import type { CreateOrderInput } from "@/domain/schemas/order";
import type { OrderJson } from "@/domain/order";
import { INVITATION_CATEGORY } from "@/domain/product-category";
import type { ProductType } from "@/domain/product-type";
import { nextObjectId } from "../setup/input-sequence";

interface OrderInput extends CreateOrderInput {
  userId: string;
  // 주문 요청에는 없고 서버가 상품에서 정한다. insertOrder처럼 주문 문서를 직접 만드는
  // 테스트가 쓴다.
  product: CreateOrderInput["product"] & {
    productType: ProductType;
    // 옵션을 팔던 때의 지난 주문을 만들 때만 넣는다.
    selectedFeatures?: OrderJson["product"]["selectedFeatures"];
  };
}

const buildOrderInput = (overrides?: Partial<OrderInput>): OrderInput => ({
  userId: nextObjectId(),
  buyerName: "김철수",
  buyerEmail: "buyer@example.com",
  buyerPhone: "010-1234-5678",
  payMethod: "CARD",
  discountRate: 0,
  discountAmount: 0,
  product: {
    productId: nextObjectId(),
    title: "봄맞이 청첩장",
    thumbnail: "https://example.com/thumbnail.jpg",
    // 기본값은 배송이 필요 없는 상품으로 둔다 — 배송 관련 테스트가 아닌
    // 대다수 기존 테스트가 shipping fixture 없이도 그대로 통과하게 하기 위함.
    productType: "digital",
    category: INVITATION_CATEGORY,
    pricing: { originalPrice: 9900, discountedPrice: 9900 },
    quantity: 1,
  },
  ...overrides,
});

export { buildOrderInput };
