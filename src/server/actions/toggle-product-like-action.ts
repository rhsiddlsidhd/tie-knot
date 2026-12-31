"use server";

import "server-only";
import type { ApiResponse } from "@/domain/error";
import { toggleProductLike } from "@/server/data/product";
import { actionError } from "@/server/http/response";

const toggleProductLikeAction = async (
  productId: string,
): Promise<ApiResponse<{ message: string }>> => {
  try {
    await toggleProductLike(productId);

    return {
      success: true,
      data: { message: "좋아요 업데이트에 성공하였습니다." },
    };
  } catch (e) {
    return actionError(e);
  }
};

export { toggleProductLikeAction };
