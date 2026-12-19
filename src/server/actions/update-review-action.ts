"use server";

import "server-only";
import { definedFields } from "@/lib/defined-fields";
import type { ApiResponse } from "@/domain/error";
import { updateReviewSchema } from "@/domain/schemas/review";
import { updateReviewForCurrentUserService } from "@/server/data/review";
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
    return {
      success: false,
      error: {
        category: "VALIDATION",
        message: "입력값을 확인해주세요",
        fieldErrors: parsed.error,
      },
    };
  }

  try {
    const { reviewId, ...changes } = parsed.data;
    await updateReviewForCurrentUserService({
      reviewId,
      ...definedFields(changes),
    });

    revalidatePath(ROUTES.myOrders.root);

    return { success: true, data: { message: "리뷰가 수정되었습니다." } };
  } catch (e) {
    return actionError(e);
  }
};

export { updateReviewAction };
