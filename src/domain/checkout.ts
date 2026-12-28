import type { PayMethod } from "./payment";
import type { SelectedFeatureInput } from "@/domain/schemas/order";
import type { ProductCategory } from "./product-category";
import type { ProductType } from "./product-type";

interface CheckoutItem {
  productId: string;
  productType: ProductType;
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

interface CreateOrderResult {
  merchantUid: string;
  finalPrice: number;
  payMethod: PayMethod;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  title: string;
  productType: ProductType;
  userId: string;
  productId: string;
  message: string;
}

export { type CheckoutItem, type CreateOrderResult };
