"use server";

import "server-only";
import type { ApiResponse } from "@/domain/error";

import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { loginSchema } from "@/domain/schemas/login";
import { loginUserService } from "@/server/data/auth";
import type { UserRole } from "@/domain/user";
import { actionError } from "@/server/http/response";

const loginUserAction = async (
  _prev: unknown,
  formData: FormData,
): Promise<ApiResponse<{ role: UserRole; email: string; userId: string }>> => {
  const data = {
    email: formData.get("email") as string,
    password: formData.get("password") as string,
    remember: formData.get("remember") ? true : false,
  };

  if (!data.email || !data.password) {
    return {
      success: false,
      error: {
        category: "VALIDATION",
        message: "아이디와 비밀번호를 확인해주세요.",
      },
    };
  }

  const parsed = validateAndFlatten(loginSchema, data);

  if (!parsed.success) {
    return {
      success: false,
      error: {
        category: "VALIDATION",
        message: "입력하신 정보의 형식이 올바르지 않습니다.",
        fieldErrors: parsed.error,
      },
    };
  }

  try {
    return { success: true, data: await loginUserService(parsed.data) };
  } catch (e) {
    return actionError(e);
  }
};

export { loginUserAction };
