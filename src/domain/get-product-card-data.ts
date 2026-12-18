import { calculatePrice, formatDiscountLabel } from "./price";
import type { Product } from "./product";
import { SUB_CATEGORY_LABELS } from "./product-category";

type CardSource = Pick<
  Product,
  | "_id"
  | "title"
  | "thumbnail"
  | "category"
  | "subCategory"
  | "isPremium"
  | "isFeatured"
  | "price"
  | "discount"
  | "likes"
>;

const getProductCardData = (product: CardSource) => {
  const { price, discount } = product;
  const hasDiscount = discount?.value > 0;
  const finalPrice = hasDiscount ? calculatePrice(price, discount) : price;

  return {
    _id: product._id,
    title: product.title,
    thumbnail: product.thumbnail,
    category: product.category,
    isPremium: product.isPremium,
    isFeatured: product.isFeatured,
    subCategoryLabel:
      SUB_CATEGORY_LABELS[product.subCategory] ?? product.subCategory,
    likeCount: product.likes?.length ?? 0,
    originalPriceLabel: hasDiscount ? `${price.toLocaleString()}원` : null,
    priceLabel: finalPrice === 0 ? "무료" : `${finalPrice.toLocaleString()}원`,
    discountLabel: hasDiscount
      ? formatDiscountLabel(discount, { rateSuffix: " OFF" })
      : null,
  };
};

type ProductCardData = ReturnType<typeof getProductCardData>;

export { getProductCardData, type ProductCardData };
