"use server";

import "server-only";
import { AppError } from "@/domain/error";
import type { ApiResponse } from "@/domain/error";

import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { registerSchema } from "@/domain/schemas/register";
import { signupUser } from "@/server/data/user";
import { actionError } from "@/server/http/response";
const signupUserAction = async (
  _prev: unknown,
  formData: FormData,
): Promise<ApiResponse<{ message: string }>> => {
  const data = {
    email: formData.get("email") as string,
    name: formData.get("name") as string,
    phone: formData.get("phone") as string,
    password: formData.get("password") as string,
    confirmPassword: formData.get("confirmPassword") as string,
  };

  const parsed = validateAndFlatten(registerSchema, data);

  if (!parsed.success) {
    return actionError(
      new AppError("VALIDATION", "입력값을 확인해주세요.", {
        errors: parsed.error,
      }),
    );
  }

  try {
    await signupUser(parsed.data);

    return {
      success: true,
      data: { message: `${data.email}님 회원가입을 축하드립니다.` },
    };
  } catch (e) {
    return actionError(e);
  }
};

export { signupUserAction };
