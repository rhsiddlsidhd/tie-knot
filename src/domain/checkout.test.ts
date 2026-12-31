import { describe, expect, it } from "vitest";

import { resolveCheckoutItem } from "./checkout";
import type { Product } from "./product";

const buildProduct = (overrides?: Partial<Product>): Product => ({
  id: "product-1",
  title: "답례품 캔들",
  description: "손님께 드리는 감사 선물입니다.",
  thumbnail: "https://example.com/candle.jpg",
  price: 10000,
  productType: "physical",
  category: "favor",
  subCategory: "candle",
  isPremium: false,
  featureIds: [],
  isFeatured: false,
  priority: 0,
  likesCount: 0,
  views: 0,
  salesCount: 0,
  discount: { discountType: "amount", value: 1000 },
  status: "active",
  images: [],
  minQuantity: 2,
  maxQuantity: 5,
  ratingAverage: 0,
  ratingCount: 0,
  isLiked: false,
  discountedPrice: 9000,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  deletedAt: null,
  ...overrides,
});

describe("resolveCheckoutItem", () => {
  it("가격과 상품 정보는 조회한 상품에서, 수량은 저장된 선택에서 정한다", () => {
    const item = resolveCheckoutItem(buildProduct(), {
      productId: "product-1",
      quantity: 3,
    });

    expect(item).toEqual({
      productId: "product-1",
      productType: "physical",
      category: "favor",
      subCategory: "candle",
      title: "답례품 캔들",
      thumbnail: "https://example.com/candle.jpg",
      originalPrice: 10000,
      discountedPrice: 9000,
      discountAmount: 1000,
      finalPrice: 27000,
      quantity: 3,
    });
  });

  it("저장된 선택이 없으면 null을 돌려준다", () => {
    expect(resolveCheckoutItem(buildProduct(), null)).toBeNull();
  });

  it("저장된 선택이 다른 상품의 것이면 null을 돌려준다", () => {
    const selection = { productId: "product-2", quantity: 2 };

    expect(resolveCheckoutItem(buildProduct(), selection)).toBeNull();
  });

  it.each([1, 6, 2.5, Number.NaN])(
    "수량 %s이 주문할 수 있는 범위를 벗어나면 고쳐 쓰지 않고 null을 돌려준다",
    (quantity) => {
      const selection = { productId: "product-1", quantity };

      expect(resolveCheckoutItem(buildProduct(), selection)).toBeNull();
    },
  );

  it.each([2, 5])("수량이 범위의 경계값 %s이면 주문할 수 있다", (quantity) => {
    const selection = { productId: "product-1", quantity };

    expect(resolveCheckoutItem(buildProduct(), selection)).toMatchObject({
      quantity,
    });
  });

  it("최대 수량이 0이면 상한 없이 주문할 수 있다", () => {
    const selection = {
      productId: "product-1",
      quantity: 500,
    };

    expect(
      resolveCheckoutItem(buildProduct({ maxQuantity: 0 }), selection),
    ).toMatchObject({ quantity: 500, finalPrice: 4500000 });
  });
});
