import type { Product } from "@/domain/product";
import { productFormFieldsReducer } from "@/domain/product-form";
import type {
  ProductEditFormAction,
  ProductEditFormState,
} from "../_types/product-edit-form";

/** 수정 폼은 등록 폼과 달리 초기값이 기존 상품에서 온다. */
const createProductEditFormState = (
  product: Product,
): ProductEditFormState => ({
  category: product.category,
  subCategory: product.subCategory,
  theme: product.theme ?? "default",
  isPremium: product.isPremium,
  isFeature: product.isFeatured,
  featureIds: product.featureIds || [],
  minQuantity: product.minQuantity,
  isUnlimitedMax: product.maxQuantity === 0,
  status: product.status,
  maxQuantityDefault: product.maxQuantity > 0 ? product.maxQuantity : 1,
});

const productEditFormReducer = (
  state: ProductEditFormState,
  action: ProductEditFormAction,
): ProductEditFormState => {
  switch (action.type) {
    case "CHANGE_STATUS":
      return { ...state, status: action.payload };

    // 무제한을 해제할 때만 최대 수량 defaultValue를 최소 수량 기반 제안값으로 갱신한다.
    case "TOGGLE_UNLIMITED_MAX": {
      const next = productFormFieldsReducer(state, action);
      if (action.payload) return next;

      return {
        ...next,
        maxQuantityDefault: Number.isNaN(state.minQuantity)
          ? 1
          : Math.max(1, state.minQuantity),
      };
    }

    case "CHANGE_CATEGORY":
    case "CHANGE_SUB_CATEGORY":
    case "CHANGE_THEME":
    case "TOGGLE_PREMIUM":
    case "TOGGLE_FEATURED":
    case "TOGGLE_PREMIUM_FEATURE":
    case "CHANGE_MIN_QUANTITY":
    default:
      return productFormFieldsReducer(state, action);
  }
};

export { createProductEditFormState, productEditFormReducer };
