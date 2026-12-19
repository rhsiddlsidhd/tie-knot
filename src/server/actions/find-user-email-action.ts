"use server";

import "server-only";
/**
 * Data - 네임 && 전화번호를 바탕으로
 * DB에서 아이디 가져오기
 */

import type { ApiResponse } from "@/domain/error";

import { userEmailSchema } from "@/domain/schemas/user-email";

import { getUserEmail } from "@/server/data/user";
import { actionError } from "@/server/http/response";
import { validateAndFlatten } from "@/lib/validate-and-flatten";

const findUserEmailAction = async (
  _prev: unknown,
  formData: FormData,
): Promise<ApiResponse<{ email: string }>> => {
  const data = {
    name: formData.get("name"),
    phone: formData.get("phone"),
  };

  const parsed = validateAndFlatten(userEmailSchema, data);
  if (!parsed.success) {
    return {
      success: false,
      error: {
        category: "VALIDATION",
        message: "입력 값을 확인해주세요.",
        fieldErrors: parsed.error,
      },
    };
  }
  const { name, phone } = parsed.data;

  try {
    const email = await getUserEmail({ name, phone });
    return { success: true, data: { email } };
  } catch (e) {
    return actionError(e);
  }
};

export { findUserEmailAction };
