"use server";

import "server-only";
import { updateTag } from "next/cache";
import type { ApiResponse } from "@/domain/error";
import { actionError } from "@/server/http/response";
import {
  mobileInvitationCacheTag,
  setMobileInvitationStatusForCurrentUser,
} from "@/server/data/mobile-invitation";

const setMobileInvitationStatusAction = async (
  orderId: string,
  status: "draft" | "published",
): Promise<
  ApiResponse<{ publicKey: string; status: "draft" | "published" }>
> => {
  try {
    const result = await setMobileInvitationStatusForCurrentUser(
      orderId,
      status,
    );
    updateTag(mobileInvitationCacheTag(result.publicKey));
    return { success: true, data: result };
  } catch (error) {
    return actionError(error);
  }
};

export { setMobileInvitationStatusAction };
