"use server";

import "server-only";
import { definedFields } from "@/lib/defined-fields";
import { AppError } from "@/domain/error";
import type { ApiResponse } from "@/domain/error";
import { updateReviewSchema } from "@/domain/schemas/review";
import { updateReview } from "@/server/data/review";
import { actionError } from "@/server/http/response";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { ROUTES } from "@/domain/route";
import { revalidatePath } from "next/cache";

const updateReviewAction = async (
  _prev: unknown,
  formData: FormData,
): Promise<ApiResponse<{ message: string }>> => {
  const ratingRaw = formData.get("rating");
  const contentRaw = formData.get("content");
  const imagesRaw = formData.getAll("images");

  const data = {
    reviewId: formData.get("reviewId") as string,
    rating: ratingRaw ? Number(ratingRaw) : undefined,
    content: contentRaw ? (contentRaw as string) : undefined,
    images: imagesRaw.length > 0 ? (imagesRaw as string[]) : undefined,
  };

  const parsed = validateAndFlatten(updateReviewSchema, data);
  if (!parsed.success) {
    return actionError(
      new AppError("VALIDATION", "입력값을 확인해주세요.", {
        errors: parsed.error,
      }),
    );
  }

  try {
    const { reviewId, ...changes } = parsed.data;
    await updateReview({
      reviewId,
      ...definedFields(changes),
    });

    revalidatePath(ROUTES.myOrders.root);
    // 라우트 그룹 (public)을 빼면 오류 없이 아무것도 재검증되지 않는다.
    revalidatePath("/(public)/products/[category]/[id]", "page");

    return { success: true, data: { message: "리뷰가 수정되었습니다." } };
  } catch (e) {
    return actionError(e);
  }
};

export { updateReviewAction };
