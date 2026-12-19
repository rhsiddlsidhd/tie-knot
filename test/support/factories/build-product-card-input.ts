import type { ProductCardData } from "@/domain/get-product-card-data";

const buildProductCardInput = (
  overrides?: Partial<ProductCardData>,
): ProductCardData => ({
  _id: "product-1",
  title: "봄맞이 청첩장",
  thumbnail: "https://example.com/thumb.jpg",
  category: "mobile-invitation",
  subCategoryLabel: "청첩장",
  isPremium: false,
  isFeatured: false,
  likeCount: 0,
  originalPriceLabel: null,
  priceLabel: "10,000원",
  discountLabel: null,
  ...overrides,
});

export { buildProductCardInput };
