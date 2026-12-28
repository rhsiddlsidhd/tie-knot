import type { PayMethod } from "./payment";
import type { SelectedFeatureInput } from "@/domain/schemas/order";
import type { PremiumFeature } from "./premium-feature";
import type { Product } from "./product";
import type { ProductCategory, SubCategory } from "./product-category";
import type { ProductType } from "./product-type";

// 상품 상세에서 고른 값이다. 브라우저에는 이것만 저장하고, 가격과 상품 정보는 결제
// 화면이 서버에서 다시 조회한다.
interface CheckoutSelection {
  productId: string;
  quantity: number;
  featureIds: string[];
}

interface CheckoutSummary {
  productType: ProductType;
  // 서브카테고리를 저장하기 전에 만든 실물 주문에는 값이 없다.
  subCategory?: SubCategory | undefined;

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

interface CheckoutItem extends CheckoutSummary {
  productId: string;
  category: ProductCategory;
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

// 미결제 주문을 다시 결제할 때는 상품을 조회하지 않고 주문에 저장된 값을 보여 준다.
type ResumePayment = CreateOrderResult & CheckoutSummary;

/**
 * 저장된 선택을 서버가 조회한 상품과 옵션에 맞춰 주문 내용으로 바꾼다. 저장된 값은
 * 사용자가 바꿀 수 있고 상품 정보도 그사이 달라질 수 있다. 하나라도 맞지 않으면 고르지
 * 않은 수량이나 옵션으로 바꾸지 않고 null을 돌려준다.
 */
const resolveCheckoutItem = (
  product: Product,
  options: PremiumFeature[],
  selection: CheckoutSelection | null,
): CheckoutItem | null => {
  if (selection?.productId !== product.id) return null;

  const { quantity, featureIds } = selection;
  const { minQuantity, maxQuantity } = product;
  // createOrder가 주문을 저장하기 전에 확인하는 범위와 같다. 0은 상한이 없다는 뜻이다.
  if (!Number.isInteger(quantity) || quantity < minQuantity) return null;
  if (maxQuantity !== 0 && quantity > maxQuantity) return null;

  if (!Array.isArray(featureIds)) return null;
  const selectedFeatures = options
    .filter((option) => featureIds.includes(option.id))
    .map((option) => ({
      featureId: option.id,
      code: option.code,
      label: option.label,
      price: option.additionalPrice,
    }));
  if (selectedFeatures.length !== featureIds.length) return null;

  const optionsTotalPrice = selectedFeatures.reduce(
    (total, feature) => total + feature.price,
    0,
  );

  return {
    productId: product.id,
    productType: product.productType,
    category: product.category,
    subCategory: product.subCategory,
    title: product.title,
    thumbnail: product.thumbnail,
    originalPrice: product.price,
    discountedPrice: product.discountedPrice,
    discountAmount: product.price - product.discountedPrice,
    optionsTotalPrice,
    finalPrice: product.discountedPrice * quantity + optionsTotalPrice,
    quantity,
    selectedFeatures,
  };
};

export {
  resolveCheckoutItem,
  type CheckoutSelection,
  type CheckoutSummary,
  type CheckoutItem,
  type CreateOrderResult,
  type ResumePayment,
};
