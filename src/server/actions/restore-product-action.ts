"use server";

import "server-only";
import type { ApiResponse } from "@/domain/error";
import { restoreProductAsAdminService } from "@/server/data/product";
import { actionError } from "@/server/http/response";
import { ROUTES } from "@/domain/route";

import { revalidatePath } from "next/cache";

const restoreProductAction = async (
  productId: string,
): Promise<ApiResponse<{ message: string }>> => {
  try {
    await restoreProductAsAdminService(productId);

    revalidatePath(ROUTES.admin.products.root);
    revalidatePath(ROUTES.admin.deletedProducts);
    revalidatePath(ROUTES.products.root);
    // 가용 서브카테고리 집합이 바뀌면 홈의 카테고리 둘러보기와 헤더 nav가
    // 같이 틀어진다 — 홈은 ISR(600초)이라 재검증하지 않으면 그동안 죽은
    // 링크가 남는다.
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
