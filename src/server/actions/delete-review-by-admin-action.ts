"use server";

import "server-only";
import type { ApiResponse } from "@/domain/error";
import { deleteReviewByAdminService } from "@/server/data/review";
import { actionError } from "@/server/http/response";
import { ROUTES } from "@/domain/route";
import { revalidatePath } from "next/cache";

const deleteReviewByAdminAction = async (
  reviewId: string,
): Promise<ApiResponse<{ message: string }>> => {
  try {
    await deleteReviewByAdminService(reviewId);

    revalidatePath(ROUTES.admin.reviews);

    return { success: true, data: { message: "리뷰가 삭제되었습니다." } };
  } catch (e) {
    return actionError(e);
  }
};

export { deleteReviewByAdminAction };
