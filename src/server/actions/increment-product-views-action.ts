"use server";

import "server-only";
import { incrementProductViews } from "@/server/data/product";
import { actionError } from "@/server/http/response";
import type { ApiResponse } from "@/domain/error";

const incrementProductViewsAction = async (
  productId: string,
): Promise<ApiResponse<null>> => {
  try {
    await incrementProductViews(productId);
    return { success: true, data: null };
  } catch (e) {
    return actionError(e);
  }
};

export { incrementProductViewsAction };
