"use server";

import "server-only";
import { revalidatePath } from "next/cache";
import type { ApiResponse } from "@/domain/error";
import { toggleProductLikeForCurrentUserService } from "@/server/data/product";
import { actionError } from "@/server/http/response";
import { ROUTES } from "@/domain/route";

const toggleProductLikeAction = async (
  productId: string,
): Promise<ApiResponse<{ message: string }>> => {
  try {
    await toggleProductLikeForCurrentUserService(productId);

    revalidatePath(ROUTES.products.root);

    return {
      success: true,
      data: { message: "좋아요 업데이트에 성공하였습니다." },
    };
  } catch (e) {
    return actionError(e);
  }
};

export { toggleProductLikeAction };
