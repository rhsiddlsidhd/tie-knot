import type { SelectedFeatureInput } from "@/domain/schemas/order";
import type { ProductCategory } from "./product-category";

interface CheckoutItem {
  productId: string;
  category: ProductCategory;

  title: string;
  thumbnail: string;

  originalPrice: number;
  discountedPrice: number;
  discountAmount: number;
  optionsTotalPrice: number;
  finalPrice: number;

  quantity: number;
  selectedFeatures: SelectedFeatureInput[];
}

export { type CheckoutItem };
