"use server";

import "server-only";
import type { ApiResponse } from "@/domain/error";
import { updateProductStatusAsAdminService } from "@/server/data/product";
import { actionError } from "@/server/http/response";
import { ROUTES } from "@/domain/route";
import { editableProductStatusSchema } from "@/domain/schemas/product";

import { revalidatePath } from "next/cache";

const updateProductStatusAction = async (
  productId: string,
  status: string,
): Promise<ApiResponse<{ message: string }>> => {
  const parsedStatus = editableProductStatusSchema.safeParse(status);
  if (!parsedStatus.success) {
    return {
      success: false,
      error: {
        category: "VALIDATION",
        message: "변경할 수 없는 상품 상태입니다.",
      },
    };
  }

  try {
    const updated = await updateProductStatusAsAdminService(
      productId,
      parsedStatus.data,
    );

    revalidatePath(ROUTES.admin.products.root);
    revalidatePath(ROUTES.products.root);
    revalidatePath(ROUTES.products.detail(updated.category, productId));
    // 가용 서브카테고리 집합이 바뀌면 홈의 카테고리 둘러보기와 헤더 nav가
    // 같이 틀어진다 — 홈은 ISR(600초)이라 재검증하지 않으면 그동안 죽은
    // 링크가 남는다.
    revalidatePath(ROUTES.home);

    return {
      success: true,
      data: { message: "상품 상태가 변경되었습니다." },
    };
  } catch (e) {
    return actionError(e);
  }
};

export { updateProductStatusAction };
