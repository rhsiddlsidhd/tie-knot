"use server";

import "server-only";
import { clearUserEmailCookie } from "@/server/data/auth";
import { actionError } from "@/server/http/response";
import type { ApiResponse } from "@/domain/error";

const clearUserEmailCookieAction = async (): Promise<ApiResponse<null>> => {
  try {
    await clearUserEmailCookie();
    return { success: true, data: null };
  } catch (e) {
    return actionError(e);
  }
};

export { clearUserEmailCookieAction };
