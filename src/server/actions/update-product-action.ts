"use server";

import "server-only";
import type { ApiResponse } from "@/domain/error";
import { updateProductWorkflow } from "@/server/data/product";
import { actionError } from "@/server/http/response";
import { validateAndFlatten } from "@/lib/validate-and-flatten";

import { productSchema } from "@/domain/schemas/product";
import { ROUTES } from "@/domain/route";

import { revalidatePath } from "next/cache";

// 빈 문자열/null이면 undefined를 넘겨 zod .default()가 동작하게 한다 —
// Number(null)===0 / Number("")===0으로 파싱되면 min(1) 검증에 걸린다.
const parseOptionalNumber = (
  raw: FormDataEntryValue | null,
): number | undefined => (raw ? Number(raw) : undefined);

const updateProductAction = async (
  productId: string,
  _prev: unknown,
  formData: FormData,
): Promise<ApiResponse<{ message: string }>> => {
  const data = {
    title: formData.get("title"),
    category: formData.get("category"),
    subCategory: formData.get("subCategory"),
    theme: (formData.get("theme") as string) || undefined,
    status: formData.get("status"),
    description: formData.get("description"),
    isFeatured: formData.get("isFeatured") === "true",
    price: Number(formData.get("price")),
    isPremium: formData.get("isPremium") === "true",
    featureIds: formData.getAll("featureIds") as string[],
    priority: Number(formData.get("priority")),
    discount: {
      discountType: formData.get("discount.discountType") as string,
      value: Number(formData.get("discount.value")),
    },
    thumbnail: formData.get("thumbnail"),
    images: formData.getAll("images"),
    minQuantity: parseOptionalNumber(formData.get("minQuantity")),
    maxQuantity: parseOptionalNumber(formData.get("maxQuantity")),
  };

  const parsed = validateAndFlatten(productSchema, data);

  if (!parsed.success) {
    return {
      success: false,
      error: {
        category: "VALIDATION",
        message: "입력값을 확인해주세요",
        fieldErrors: parsed.error,
      },
    };
  }

  try {
    const currentPreviewUrl = formData.get("currentPreviewUrl");
    await updateProductWorkflow(productId, {
      ...parsed.data,
      ...(typeof currentPreviewUrl === "string" ? { currentPreviewUrl } : {}),
    });

    revalidatePath(ROUTES.admin.products.root);
    revalidatePath(ROUTES.products.root);
    revalidatePath(ROUTES.products.detail(parsed.data.category, productId));
    // 가용 서브카테고리 집합이 바뀌면 홈의 카테고리 둘러보기와 헤더 nav가
    // 같이 틀어진다 — 홈은 ISR(600초)이라 재검증하지 않으면 그동안 죽은
    // 링크가 남는다.
    revalidatePath(ROUTES.home);

    return {
      success: true,
      data: { message: "상품이 성공적으로 수정되었습니다." },
    };
  } catch (e) {
    return actionError(e);
  }
};

export { updateProductAction };
