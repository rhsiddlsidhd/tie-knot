"use server";

import "server-only";
import type { ApiResponse } from "@/domain/error";
import { createReviewSchema } from "@/domain/schemas/review";
import { createReviewForCurrentUserService } from "@/server/data/review";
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
    await createReviewForCurrentUserService(parsed.data);

    revalidatePath(ROUTES.myOrders.root);

    return { success: true, data: { message: "리뷰가 등록되었습니다." } };
  } catch (e) {
    return actionError(e);
  }
};

export { createReviewAction };
