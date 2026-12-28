import * as z from "zod";
import { MOBILE_INVITATION_THEMES } from "@/domain/theme";
import {
  MOBILE_WEDDING_INVITATION_SUB_CATEGORY,
  SUB_CATEGORY_MAP,
  PRODUCT_CATEGORIES,
} from "@/domain/product-category";
import {
  isProductTypeAllowed,
  PRODUCT_TYPE_COMBINATION_MESSAGE,
  PRODUCT_TYPES,
} from "@/domain/product-type";
import {
  DISCOUNT_TYPE,
  EDITABLE_PRODUCT_STATUSES,
  DISCOUNT_TYPES,
  PRODUCT_STATUSES,
} from "@/domain/product";

const editableProductStatusSchema = z.enum(EDITABLE_PRODUCT_STATUSES);

const productSchema = z
  .object({
    title: z.string().min(1, "상품명을 입력해주세요."),
    description: z.string().min(10, "상품 설명은 최소 10자 이상이어야 합니다."),
    category: z.enum(PRODUCT_CATEGORIES),
    subCategory: z.string().min(1, "서브 카테고리를 선택해주세요."),
    theme: z.enum(MOBILE_INVITATION_THEMES).optional(),
    price: z
      .number()
      .int("가격은 원 단위 정수로 입력해주세요.")
      .min(0, "가격은 0 이상이어야 합니다."),
    isPremium: z.boolean(),
    featureIds: z.array(z.string()).optional(),
    isFeatured: z.boolean(),
    priority: z.number(),
    discount: z
      .discriminatedUnion("discountType", [
        z.object({
          discountType: z.literal(DISCOUNT_TYPE.RATE),
          value: z.number().min(0).max(1, "할인율은 100% 이하여야 합니다."),
        }),
        z.object({
          discountType: z.literal(DISCOUNT_TYPE.AMOUNT),
          value: z.number().int("할인액은 원 단위 정수로 입력해주세요.").min(0),
        }),
      ])
      .optional(),
    status: editableProductStatusSchema.optional(),
    thumbnail: z.string().url("유효한 썸네일 URL이어야 합니다."),

    // ── 신규 (REQ-2 / REQ-3) ─────────────────────────────
    images: z.array(z.string().url("유효한 URL이어야 합니다.")).default([]),
    minQuantity: z
      .number()
      .int("최소 구매 수량은 정수여야 합니다.")
      .min(1, "최소 구매 수량은 1 이상이어야 합니다.")
      .default(1),
    maxQuantity: z
      .number()
      .int("최대 구매 수량은 정수여야 합니다.")
      .min(0, "최대 구매 수량은 0 이상이어야 합니다.") // 0 = 무제한
      .default(0),
  })
  .refine(
    (data) => {
      if (
        data.isPremium &&
        (!data.featureIds || data.featureIds.length === 0)
      ) {
        return false;
      }
      return true;
    },
    {
      message: "옵션을 선택해주세요.",
      path: ["featureIds"],
    },
  )
  .refine(
    (data) => {
      // 카테고리가 5종으로 늘면서 SUB_CATEGORY_MAP 인덱싱 결과가 카테고리별로 다른
      // 리터럴 배열 타입의 union이 된다 — 명시적으로 readonly string[]로 넓혀야
      // .includes()가 "Argument of type X is not assignable to parameter of type
      // 'never'"로 막히지 않는다(TS가 union 전체에 공통되는 오버로드를 못 찾음).
      const allowed: readonly string[] | undefined =
        SUB_CATEGORY_MAP[data.category];
      return allowed?.includes(data.subCategory) ?? false;
    },
    {
      message: "해당 카테고리에서 허용되지 않는 서브 카테고리입니다.",
      path: ["subCategory"],
    },
  )
  // 모바일 청첩장은 previewUrl이 상세 확인을 대신하므로 images 없이도 판매 성립.
  // 그 밖의 상품은 상품 종류와 관계없이 최소 1장 필요.
  .refine(
    (data) =>
      data.subCategory === MOBILE_WEDDING_INVITATION_SUB_CATEGORY ||
      data.images.length > 0,
    {
      message: "상세 이미지를 1장 이상 등록해주세요.",
      path: ["images"],
    },
  )
  // maxQuantity 0(무제한)은 하한 비교 대상이 아니다.
  .refine(
    (data) => data.maxQuantity === 0 || data.maxQuantity >= data.minQuantity,
    {
      message: "최대 구매 수량은 최소 구매 수량보다 크거나 같아야 합니다.",
      path: ["maxQuantity"],
    },
  );

type ProductInput = z.infer<typeof productSchema>;

// 상품 종류는 등록할 때만 받는다. 수정 입력(productSchema)에는 없다.
const createProductSchema = productSchema
  .safeExtend({
    productType: z.enum(PRODUCT_TYPES, "상품 종류를 선택해주세요."),
  })
  .refine((data) => isProductTypeAllowed(data.subCategory, data.productType), {
    message: PRODUCT_TYPE_COMBINATION_MESSAGE,
    path: ["productType"],
  });

type CreateProductInput = z.infer<typeof createProductSchema>;

const isoDateStringSchema = z.string().refine((v) => !isNaN(Date.parse(v)), {
  message: "ISO date string이 아님",
});

const productResponseSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  thumbnail: z.string(),
  previewUrl: z.string().optional(),
  theme: z.enum(MOBILE_INVITATION_THEMES).optional(),
  price: z.number(),
  productType: z.enum(PRODUCT_TYPES),
  category: z.enum(PRODUCT_CATEGORIES),
  subCategory: z.string(),
  isPremium: z.boolean(),
  featureIds: z.array(z.string()),
  isFeatured: z.boolean(),
  priority: z.number(),
  likesCount: z.number(),
  views: z.number(),
  salesCount: z.number(),
  discount: z.object({
    discountType: z.enum(DISCOUNT_TYPES),
    value: z.number(),
  }),
  status: z.enum(PRODUCT_STATUSES),
  isLiked: z.boolean(),
  discountedPrice: z.number(),
  createdAt: isoDateStringSchema,
  updatedAt: isoDateStringSchema,
  deletedAt: isoDateStringSchema.nullable(),

  // ── 신규 (REQ-2) — 셋 다 non-optional. transformProduct 정규화가 보장한다. ──
  images: z.array(z.string()),
  minQuantity: z.number(),
  maxQuantity: z.number(),
});

const productsResponseSchema = z.array(productResponseSchema);

type ProductResponse = z.infer<typeof productResponseSchema>;

export {
  editableProductStatusSchema,
  productSchema,
  type ProductInput,
  createProductSchema,
  type CreateProductInput,
  productResponseSchema,
  productsResponseSchema,
  type ProductResponse,
};
