import { MOBILE_WEDDING_INVITATION_SUB_CATEGORY } from "@/domain/product-category";
import {
  isProductTypeAllowed,
  PRODUCT_TYPE_COMBINATION_MESSAGE,
} from "@/domain/product-type";
import type {
  ProductFormStep,
  StepValidationInput,
} from "../_types/productForm";

/**
 * 스텝별 비즈니스 규칙만 판정한다 — required·type 같은 브라우저 제약은
 * checkValidity()가 담당하므로 여기서 다시 검사하지 않는다.
 */
const getStepErrorMessage = (
  step: ProductFormStep,
  input: StepValidationInput,
): string | undefined => {
  if (step === "basic") {
    if (!input.subCategory) return "서브 카테고리를 선택해주세요.";
    if (!input.productType) return "상품 종류를 선택해주세요.";
    if (!isProductTypeAllowed(input.subCategory, input.productType)) {
      return PRODUCT_TYPE_COMBINATION_MESSAGE;
    }
  }

  if (step === "pricing") {
    if (input.priceError) return input.priceError;
    if (input.isPremium && input.featureIds.length === 0) {
      return "옵션을 선택해주세요.";
    }
  }

  if (step === "thumbnail" && input.thumbnailCount === 0) {
    return "썸네일 이미지를 등록해주세요.";
  }

  if (
    step === "images" &&
    input.subCategory !== MOBILE_WEDDING_INVITATION_SUB_CATEGORY &&
    input.imageCount === 0
  ) {
    return "상세 이미지를 1장 이상 등록해주세요.";
  }

  return undefined;
};

export { getStepErrorMessage };
