import { expect, it } from "vitest";
import { getProductCardData } from "./get-product-card-data";

const product = {
  _id: "one",
  title: "봄",
  category: "mobile-invitation" as const,
  subCategory: "wedding" as const,
  isPremium: false,
  isFeatured: false,
  thumbnail: "/image.jpg",
  likes: ["one", "two"],
  price: 10000,
};

it.each([
  ["rate", 0, "10,000원", null, null],
  ["rate", 0.3, "7,000원", "10,000원", "30% OFF"],
  ["amount", 3000, "7,000원", "10,000원", "3,000원 할인"],
  ["amount", 10000, "무료", "10,000원", "10,000원 할인"],
] as const)(
  "%s 할인값이 %s이면 판매가와 할인 표시를 계산한다",
  (discountType, value, priceLabel, originalPriceLabel, discountLabel) => {
    expect(
      getProductCardData({ ...product, discount: { discountType, value } }),
    ).toMatchObject({
      priceLabel,
      originalPriceLabel,
      discountLabel,
    });
  },
);

it("하위 분류와 좋아요를 카드 표시 값으로 바꾼다", () => {
  expect(
    getProductCardData({
      ...product,
      discount: { discountType: "rate", value: 0 },
    }),
  ).toMatchObject({ subCategoryLabel: "청첩장", likeCount: 2 });
});
