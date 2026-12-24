"use server";

import "server-only";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { emailSchema } from "@/domain/schemas/email";
import { AppError } from "@/domain/error";
import type { ApiResponse } from "@/domain/error";
import { requestPasswordReset } from "@/server/data/user";
import { actionError } from "@/server/http/response";

const requestPasswordResetAction = async (
  _prev: unknown,
  formData: FormData,
): Promise<ApiResponse<{ message: string; email: string }>> => {
  // 이메일 비밀번호 재설정 링크 전송
  // nodeMailer 라이브러리 사용

  const data = {
    email: formData.get("email") as string,
  };

  const parsed = validateAndFlatten(emailSchema, data);

  if (!parsed.success) {
    return actionError(
      new AppError("VALIDATION", "입력값을 확인해주세요.", {
        errors: parsed.error,
      }),
    );
  }
  const { email } = parsed.data;

  try {
    await requestPasswordReset(email);

    return {
      success: true,
      data: { message: "이메일 발송에 성공하였습니다.", email },
    };
  } catch (e) {
    return actionError(e);
  }
};

export { requestPasswordResetAction };
