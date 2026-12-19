"use server";

import "server-only";
import type { ApiResponse } from "@/domain/error";

import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { registerSchema } from "@/domain/schemas/register";
import { signupUserService } from "@/server/data/user";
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
    await signupUserService(parsed.data);

    return {
      success: true,
      data: { message: `${data.email}님 회원가입을 축하드립니다.` },
    };
  } catch (e) {
    return actionError(e);
  }
};

export { signupUserAction };
