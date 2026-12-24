"use server";

import "server-only";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { passwordConfirmationSchema } from "@/domain/schemas/password-confirmation";
import { AppError } from "@/domain/error";
import type { ApiResponse } from "@/domain/error";
import { resetUserPassword } from "@/server/data/user";
import { actionError } from "@/server/http/response";

// 유저가 비밀번호를 기억하지 못할 때 로그인하지 않은 상태에서 이메일로 비밀번호 변경
const updateUserPasswordAction = async (
  _prev: unknown,
  formData: FormData,
): Promise<ApiResponse<{ message: string }>> => {
  const data = {
    token: formData.get("token") as string,
    password: formData.get("password") as string,
    confirmPassword: formData.get("confirmPassword") as string,
  };

  const parsed = validateAndFlatten(passwordConfirmationSchema, data);

  if (!parsed.success) {
    return actionError(
      new AppError("VALIDATION", "입력값을 확인해주세요.", {
        errors: parsed.error,
      }),
    );
  }

  try {
    await resetUserPassword(parsed.data);
    return {
      success: true,
      data: { message: "비밀번호가 성공적으로 변경되었습니다." },
    };
  } catch (e) {
    return actionError(e);
  }
};

export { updateUserPasswordAction };
