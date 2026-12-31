import { describe, expect, it } from "vitest";
import { INVITATION_CATEGORY } from "@/domain/product-category";
import type { ProductFormFields } from "./product-form";
import { productFormFieldsReducer } from "./product-form";

const fieldsWith = (
  overrides?: Partial<ProductFormFields>,
): ProductFormFields => ({
  category: INVITATION_CATEGORY,
  subCategory: "",
  theme: "default",
  isFeature: false,
  minQuantity: 1,
  isUnlimitedMax: true,
  ...overrides,
});

describe("productFormFieldsReducer", () => {
  it("카테고리를 바꾸면 서브 카테고리 선택을 비운다", () => {
    const fields = fieldsWith({ category: "favor", subCategory: "candle" });

    const next = productFormFieldsReducer(fields, {
      type: "CHANGE_CATEGORY",
      payload: INVITATION_CATEGORY,
    });

    expect(next.category).toBe(INVITATION_CATEGORY);
    expect(next.subCategory).toBe("");
  });

  it("나머지 속성은 해당 필드만 바꾼다", () => {
    const fields = fieldsWith();

    expect(
      productFormFieldsReducer(fields, {
        type: "CHANGE_SUB_CATEGORY",
        payload: "mobile-wedding-invitation",
      }).subCategory,
    ).toBe("mobile-wedding-invitation");
    expect(
      productFormFieldsReducer(fields, {
        type: "CHANGE_THEME",
        payload: "blossom",
      }).theme,
    ).toBe("blossom");
    expect(
      productFormFieldsReducer(fields, {
        type: "TOGGLE_FEATURED",
        payload: true,
      }).isFeature,
    ).toBe(true);
    expect(
      productFormFieldsReducer(fields, {
        type: "CHANGE_MIN_QUANTITY",
        payload: 5,
      }).minQuantity,
    ).toBe(5);
    expect(
      productFormFieldsReducer(fields, {
        type: "TOGGLE_UNLIMITED_MAX",
        payload: false,
      }).isUnlimitedMax,
    ).toBe(false);
  });

  it("화면 전용 상태를 함께 담은 상태를 넘겨도 그 값은 유지한다", () => {
    const state = { ...fieldsWith(), activeStep: "pricing" as const };

    const next = productFormFieldsReducer(state, {
      type: "TOGGLE_FEATURED",
      payload: true,
    });

    expect(next.activeStep).toBe("pricing");
  });

  it("상태를 직접 변경하지 않고 새 객체를 반환한다", () => {
    const fields = fieldsWith();

    const next = productFormFieldsReducer(fields, {
      type: "TOGGLE_FEATURED",
      payload: true,
    });

    expect(next).not.toBe(fields);
    expect(fields.isFeature).toBe(false);
  });
});
