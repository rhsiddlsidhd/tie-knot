"use server";

import "server-only";
import type { ApiResponse } from "@/domain/error";
import { deleteAdminReview } from "@/server/data/review";
import { actionError } from "@/server/http/response";
import { ROUTES } from "@/domain/route";
import { revalidatePath } from "next/cache";

const deleteReviewByAdminAction = async (
  reviewId: string,
): Promise<ApiResponse<{ message: string }>> => {
  try {
    await deleteAdminReview(reviewId);

    revalidatePath(ROUTES.admin.reviews);
    // 라우트 그룹 (public)을 빼면 오류 없이 아무것도 재검증되지 않는다.
    revalidatePath("/(public)/products/[category]/[id]", "page");

    return { success: true, data: { message: "리뷰가 삭제되었습니다." } };
  } catch (e) {
    return actionError(e);
  }
};

export { deleteReviewByAdminAction };
