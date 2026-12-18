"use server";

import "server-only";
import { logoutService } from "@/server/data/auth";
import { actionError } from "@/server/http/response";
import type { ApiResponse } from "@/domain/error";

const logoutUserAction = async (): Promise<ApiResponse<null>> => {
  try {
    await logoutService();
    return { success: true, data: null };
  } catch (e) {
    return actionError(e);
  }
};

export { logoutUserAction };
