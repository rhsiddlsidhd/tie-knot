"use server";

import "server-only";
import { AppError } from "@/domain/error";
import type { ApiResponse } from "@/domain/error";

import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { loginSchema } from "@/domain/schemas/login";
import { loginUser } from "@/server/data/auth";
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
    return actionError(
      new AppError("VALIDATION", "아이디와 비밀번호를 확인해주세요."),
    );
  }

  const parsed = validateAndFlatten(loginSchema, data);

  if (!parsed.success) {
    return actionError(
      new AppError("VALIDATION", "입력값을 확인해주세요.", {
        errors: parsed.error,
      }),
    );
  }

  try {
    return { success: true, data: await loginUser(parsed.data) };
  } catch (e) {
    return actionError(e);
  }
};

export { loginUserAction };
