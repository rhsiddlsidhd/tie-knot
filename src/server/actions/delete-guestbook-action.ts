"use server";

import "server-only";
import { AppError } from "@/domain/error";
import type { ApiResponse } from "@/domain/error";
import { safeParseDeleteGuestbookFormData } from "@/domain/schemas/guestbook";
import { deleteGuestbookEntry } from "@/server/data/guestbook";
import { actionError } from "@/server/http/response";
import { ROUTES } from "@/domain/route";
import { revalidatePath } from "next/cache";

const deleteGuestbookAction = async (
  _prev: unknown,
  formData: FormData,
): Promise<ApiResponse<{ message: string }>> => {
  const parsed = safeParseDeleteGuestbookFormData(formData);

  if (!parsed.success) {
    return actionError(
      new AppError("VALIDATION", "입력값을 확인해주세요.", {
        errors: parsed.error,
      }),
    );
  }

  try {
    await deleteGuestbookEntry(parsed.data);

    revalidatePath(ROUTES.invitation.detail(parsed.data.publicKey));

    return {
      success: true,
      data: { message: "게시글이 성공적으로 삭제되었습니다." },
    };
  } catch (e) {
    return actionError(e);
  }
};

export { deleteGuestbookAction };
