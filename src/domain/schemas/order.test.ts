import { expect, it } from "vitest";

import { createOrderSchema } from "./order";

it("주문 수량과 추가 기능, 할인 정보를 생략하면 기본값을 채운다", () => {
  const order = createOrderSchema.parse({
    buyerName: "홍길동",
    buyerEmail: "user@example.org",
    buyerPhone: "010-1234-5678",
    payMethod: "CARD",
    product: {
      productId: "p1",
      title: "청첩장",
      thumbnail: "https://example.org/image",
      productType: "digital",
      category: "mobile-invitation",
      pricing: { originalPrice: 1000, discountedPrice: 1000 },
    },
  });
  expect(order).toMatchObject({
    product: { quantity: 1, selectedFeatures: [] },
    discountRate: 0,
    discountAmount: 0,
  });
});
