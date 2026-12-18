"use server";

import "server-only";
import type { ApiResponse } from "@/domain/error";
import { deleteReviewForCurrentUserService } from "@/server/data/review";
import { actionError } from "@/server/http/response";
import { ROUTES } from "@/domain/route";
import { revalidatePath } from "next/cache";

const deleteReviewAction = async (
  reviewId: string,
): Promise<ApiResponse<{ message: string }>> => {
  try {
    await deleteReviewForCurrentUserService(reviewId);

    revalidatePath(ROUTES.myOrders.root);

    return { success: true, data: { message: "리뷰가 삭제되었습니다." } };
  } catch (e) {
    return actionError(e);
  }
};

export { deleteReviewAction };
