"use client";

import { memo, type Dispatch } from "react";
import {
  getCategoryOptions,
  getSubCategoryOptions,
} from "@/domain/product-category";
import { getFieldError } from "@/domain/error";
import type { ApiResponse } from "@/domain/error";
import type { ProductCategory } from "@/domain/product-category";
import {
  PRODUCT_TYPE_LABELS,
  PRODUCT_TYPES,
  type ProductType,
} from "@/domain/product-type";
import { getMobileInvitationThemeOptions } from "@/domain/theme";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { InputField } from "@/ui/components/molecules/InputField";
import { SelectField } from "@/ui/components/molecules/SelectField";
import { TextareaField } from "@/ui/components/molecules/TextareaField";
import type { ProductFormAction } from "../_types/productForm";
import { ProductFormSlideCard } from "./ProductFormSlideCard";

interface BasicInfoSlideProps {
  state: ApiResponse<{ message: string }> | null;
  category: ProductCategory;
  subCategory: string;
  productType: ProductType | "";
  theme: string;
  isMobileInvitation: boolean;
  // 폼에서 현재 단계의 오류가 없으면 undefined를 전달한다.
  stepError?: string | undefined;
  dispatch: Dispatch<ProductFormAction>;
  onNext: () => void;
}

const BasicInfoSlide = memo(
  ({
    state,
    category,
    subCategory,
    productType,
    theme,
    isMobileInvitation,
    stepError,
    dispatch,
    onNext,
  }: BasicInfoSlideProps) => {
    return (
      <ProductFormSlideCard
        step="basic"
        title="기본 정보"
        description="상품의 이름, 설명, 분류 정보를 입력합니다."
        required
        nextLabel="가격 정보"
        onNext={onNext}
      >
        <InputField
          id="title"
          name="title"
          label="상품명"
          placeholder="예: 엘레강트 로즈 청첩장"
          required
          error={getFieldError(state, "title")}
        />

        <TextareaField
          id="description"
          name="description"
          label="상품 설명"
          placeholder="상품에 대한 자세한 설명을 입력하세요."
          rows={4}
          required
          error={getFieldError(state, "description")}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          <SelectField
            id="category"
            name="category"
            defaultValue={category}
            onValueChange={(value) => {
              dispatch({
                type: "CHANGE_CATEGORY",
                payload: value as ProductCategory,
              });
            }}
            placeholder="카테고리를 선택하세요"
            data={getCategoryOptions()}
            error={getFieldError(state, "category")}
            required
          >
            카테고리(대분류)
          </SelectField>

          <SelectField
            id="subCategory"
            name="subCategory"
            defaultValue={subCategory}
            onValueChange={(value) => {
              dispatch({ type: "CHANGE_SUB_CATEGORY", payload: value });
            }}
            placeholder="서브 카테고리를 선택하세요"
            data={getSubCategoryOptions(category)}
            error={
              getFieldError(state, "subCategory") ||
              (subCategory ? undefined : stepError)
            }
            required
          >
            서브 카테고리
          </SelectField>

          <SelectField
            id="productType"
            name="productType"
            defaultValue={productType}
            onValueChange={(value) =>
              dispatch({
                type: "CHANGE_PRODUCT_TYPE",
                payload: value as ProductType,
              })
            }
            placeholder="상품 종류를 선택하세요"
            data={PRODUCT_TYPES.map((value) => ({
              value,
              label: PRODUCT_TYPE_LABELS[value],
            }))}
            // 서브 카테고리를 고른 뒤의 단계 오류는 상품 종류에 관한 것이다.
            error={
              getFieldError(state, "productType") ||
              (subCategory ? stepError : undefined)
            }
            required
          >
            상품 종류
          </SelectField>

          {isMobileInvitation && (
            <SelectField
              id="theme"
              name="theme"
              defaultValue={theme}
              onValueChange={(value) =>
                dispatch({ type: "CHANGE_THEME", payload: value })
              }
              placeholder="테마를 선택하세요"
              data={getMobileInvitationThemeOptions()}
              error={getFieldError(state, "theme")}
            >
              테마
            </SelectField>
          )}
        </div>
        <TypographyMuted>
          상품 종류는 등록한 뒤에는 바꿀 수 없습니다.
        </TypographyMuted>
      </ProductFormSlideCard>
    );
  },
);

BasicInfoSlide.displayName = "BasicInfoSlide";

export { BasicInfoSlide };
