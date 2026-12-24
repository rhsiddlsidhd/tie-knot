"use server";

import "server-only";
import type { ApiResponse } from "@/domain/error";
import { deletePremiumFeature } from "@/server/data/premium-feature";
import { actionError } from "@/server/http/response";
import { ROUTES } from "@/domain/route";

import { revalidatePath } from "next/cache";

const deletePremiumFeatureAction = async (
  featureId: string,
): Promise<ApiResponse<{ message: string }>> => {
  try {
    await deletePremiumFeature(featureId);

    revalidatePath(ROUTES.admin.premiumFeatures.root);

    return {
      success: true,
      data: { message: "프리미엄 기능이 삭제되었습니다." },
    };
  } catch (e) {
    return actionError(e);
  }
};

export { deletePremiumFeatureAction };
