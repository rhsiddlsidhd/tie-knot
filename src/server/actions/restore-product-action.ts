"use server";

import "server-only";
import type { ApiResponse } from "@/domain/error";
import { restoreProduct } from "@/server/data/product";
import { actionError } from "@/server/http/response";
import { ROUTES } from "@/domain/route";

import { revalidatePath } from "next/cache";

const restoreProductAction = async (
  productId: string,
): Promise<ApiResponse<{ message: string }>> => {
  try {
    await restoreProduct(productId);

    revalidatePath(ROUTES.admin.products.root);
    revalidatePath(ROUTES.admin.deletedProducts);
    // 라우트 그룹 (public)을 빼면 오류 없이 아무것도 재검증되지 않는다.
    revalidatePath("/(public)/products", "layout");
    // 홈의 인기 상품과 신상품은 ISR(600초)로 만든다. 재검증하지 않으면 그동안
    // 바뀌기 전 상품이 보인다.
    revalidatePath(ROUTES.home);

    return {
      success: true,
      data: { message: "상품이 성공적으로 복구되었습니다." },
    };
  } catch (e) {
    return actionError(e);
  }
};

export { restoreProductAction };
