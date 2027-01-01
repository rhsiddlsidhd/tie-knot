"use server";

import "server-only";
import { AppError } from "@/domain/error";
import type { ApiResponse } from "@/domain/error";
import { createReviewSchema } from "@/domain/schemas/review";
import { createReview } from "@/server/data/review";
import { actionError } from "@/server/http/response";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { ROUTES } from "@/domain/route";
import { revalidatePath } from "next/cache";

const createReviewAction = async (
  _prev: unknown,
  formData: FormData,
): Promise<ApiResponse<{ message: string }>> => {
  const data = {
    orderId: formData.get("orderId") as string,
    rating: Number(formData.get("rating")),
    content: formData.get("content") as string,
    images: formData.getAll("images") as string[],
  };

  const parsed = validateAndFlatten(createReviewSchema, data);
  if (!parsed.success) {
    return actionError(
      new AppError("VALIDATION", "입력값을 확인해주세요.", {
        errors: parsed.error,
      }),
    );
  }

  try {
    await createReview(parsed.data);

    revalidatePath(ROUTES.myOrders.root);
    // 라우트 그룹 (public)을 빼면 오류 없이 아무것도 재검증되지 않는다.
    revalidatePath("/(public)/products/[category]/[id]", "page");

    return { success: true, data: { message: "리뷰가 등록되었습니다." } };
  } catch (e) {
    return actionError(e);
  }
};

export { createReviewAction };
