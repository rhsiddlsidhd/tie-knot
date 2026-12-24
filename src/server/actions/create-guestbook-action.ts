"use server";

import "server-only";
import type { ApiResponse } from "@/domain/error";
import { safeParseGuestbookFormData } from "@/domain/schemas/guestbook";
import { createGuestbookWithPasswordService } from "@/server/data/guestbook";
import { actionError } from "@/server/http/response";
import { ROUTES } from "@/domain/route";
import { revalidatePath } from "next/cache";

const createGuestbookAction = async (
  _prev: unknown,
  formData: FormData,
): Promise<ApiResponse<{ message: string }>> => {
  const parsed = safeParseGuestbookFormData(formData);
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
    await createGuestbookWithPasswordService(parsed.data);

    revalidatePath(ROUTES.preview.detail(parsed.data.publicKey));

    return {
      success: true,
      data: { message: "방명록 작성이 완료되었습니다." },
    };
  } catch (e) {
    return actionError(e);
  }
};

export { createGuestbookAction };
