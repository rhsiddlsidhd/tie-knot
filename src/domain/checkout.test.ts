import { describe, expect, it } from "vitest";

import { resolveCheckoutItem } from "./checkout";
import type { PremiumFeature } from "./premium-feature";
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

const giftWrap: PremiumFeature = {
  id: "feature-1",
  code: "GIFT_WRAP",
  label: "선물 포장",
  description: "",
  additionalPrice: 500,
  isActive: true,
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("resolveCheckoutItem", () => {
  it("가격과 상품 정보는 조회한 상품에서, 수량과 옵션은 저장된 선택에서 정한다", () => {
    const item = resolveCheckoutItem(buildProduct(), [giftWrap], {
      productId: "product-1",
      quantity: 3,
      featureIds: ["feature-1"],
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
      optionsTotalPrice: 500,
      finalPrice: 27500,
      quantity: 3,
      selectedFeatures: [
        {
          featureId: "feature-1",
          code: "GIFT_WRAP",
          label: "선물 포장",
          price: 500,
        },
      ],
    });
  });

  it("저장된 선택이 없으면 null을 돌려준다", () => {
    expect(resolveCheckoutItem(buildProduct(), [], null)).toBeNull();
  });

  it("저장된 선택이 다른 상품의 것이면 null을 돌려준다", () => {
    const selection = { productId: "product-2", quantity: 2, featureIds: [] };

    expect(resolveCheckoutItem(buildProduct(), [], selection)).toBeNull();
  });

  it.each([1, 6, 2.5, Number.NaN])(
    "수량 %s이 주문할 수 있는 범위를 벗어나면 고쳐 쓰지 않고 null을 돌려준다",
    (quantity) => {
      const selection = { productId: "product-1", quantity, featureIds: [] };

      expect(resolveCheckoutItem(buildProduct(), [], selection)).toBeNull();
    },
  );

  it.each([2, 5])("수량이 범위의 경계값 %s이면 주문할 수 있다", (quantity) => {
    const selection = { productId: "product-1", quantity, featureIds: [] };

    expect(resolveCheckoutItem(buildProduct(), [], selection)).toMatchObject({
      quantity,
    });
  });

  it("최대 수량이 0이면 상한 없이 주문할 수 있다", () => {
    const selection = {
      productId: "product-1",
      quantity: 500,
      featureIds: [],
    };

    expect(
      resolveCheckoutItem(buildProduct({ maxQuantity: 0 }), [], selection),
    ).toMatchObject({ quantity: 500, finalPrice: 4500000 });
  });

  it.each([
    { label: "지금은 없는 옵션", featureIds: ["feature-1", "deleted"] },
    { label: "중복된 옵션", featureIds: ["feature-1", "feature-1"] },
  ])("$label이 섞여 있으면 빼지 않고 null을 돌려준다", ({ featureIds }) => {
    const selection = { productId: "product-1", quantity: 2, featureIds };

    expect(
      resolveCheckoutItem(buildProduct(), [giftWrap], selection),
    ).toBeNull();
  });

  it("저장된 값에 옵션 목록이 없으면 null을 돌려준다", () => {
    const brokenSelection = { productId: "product-1", quantity: 2 } as never;

    expect(resolveCheckoutItem(buildProduct(), [], brokenSelection)).toBeNull();
  });
});
