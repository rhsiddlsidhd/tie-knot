"use server";

import "server-only";
import type { ApiResponse } from "@/domain/error";
import { safeParseDeleteGuestbookFormData } from "@/domain/schemas/guestbook";
import { deleteGuestbookWithPasswordService } from "@/server/data/guestbook";
import { actionError } from "@/server/http/response";
import { ROUTES } from "@/domain/route";
import { revalidatePath } from "next/cache";

const deleteGuestbookAction = async (
  _prev: unknown,
  formData: FormData,
): Promise<ApiResponse<{ message: string }>> => {
  const parsed = safeParseDeleteGuestbookFormData(formData);

  if (!parsed.success) {
    return {
      success: false,
      error: {
        category: "VALIDATION",
        message: "비밀번호 또는 게시글 ID 형식이 올바르지 않습니다.",
        fieldErrors: parsed.error,
      },
    };
  }

  try {
    await deleteGuestbookWithPasswordService(parsed.data);

    revalidatePath(ROUTES.preview.detail(parsed.data.publicKey));

    return {
      success: true,
      data: { message: "게시글이 성공적으로 삭제되었습니다." },
    };
  } catch (e) {
    return actionError(e);
  }
};

export { deleteGuestbookAction };
