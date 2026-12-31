"use client";

import { memo, type Dispatch } from "react";
import type { ApiResponse } from "@/domain/error";
import { getFieldError } from "@/domain/error";
import { DiscountField } from "@/ui/components/molecules/DiscountField";
import { InputField } from "@/ui/components/molecules/InputField";
import type { ProductFormAction } from "../_types/productForm";
import { ProductFormSlideCard } from "./ProductFormSlideCard";

interface PricingSlideProps {
  state: ApiResponse<{ message: string }> | null;
  priceInputError: string | null;
  dispatch: Dispatch<ProductFormAction>;
  onPrevious: () => void;
  onNext: () => void;
}

const PricingSlide = memo(
  ({
    state,
    priceInputError,
    dispatch,
    onPrevious,
    onNext,
  }: PricingSlideProps) => {
    return (
      <ProductFormSlideCard
        step="pricing"
        title="가격 정보"
        description="상품의 가격과 할인을 설정합니다."
        required
        previousLabel="기본 정보"
        nextLabel="노출 설정"
        onPrevious={onPrevious}
        onNext={onNext}
      >
        <InputField
          id="price"
          name="price"
          label="기본 가격"
          type="number"
          placeholder="0"
          min={0}
          step={1}
          suffix="원"
          required
          error={priceInputError || getFieldError(state, "price")}
          onChange={(event) => {
            const value = event.target.value;
            dispatch({ type: "CLEAR_STEP_ERROR", payload: "pricing" });
            dispatch({
              type: "SET_PRICE_ERROR",
              payload:
                value !== "" && !Number.isInteger(Number(value))
                  ? "가격은 원 단위 정수로 입력해주세요."
                  : null,
            });
          }}
        />

        <DiscountField
          idPrefix="product-discount"
          defaultType="rate"
          defaultValue={0}
          error={getFieldError(state, "discount")}
        />
      </ProductFormSlideCard>
    );
  },
);

PricingSlide.displayName = "PricingSlide";

export { PricingSlide };
