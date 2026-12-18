"use server";

import "server-only";
import { incrementProductViewsService } from "@/server/data/product";
import { actionError } from "@/server/http/response";
import type { ApiResponse } from "@/domain/error";

const incrementProductViews = async (
  productId: string,
): Promise<ApiResponse<{ success: boolean }>> => {
  try {
    const success = await incrementProductViewsService(productId);
    return { success: true, data: { success } };
  } catch (e) {
    return actionError(e);
  }
};

export { incrementProductViews };
