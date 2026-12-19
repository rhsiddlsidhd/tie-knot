"use server";

import "server-only";
import type { ApiResponse } from "@/domain/error";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { premiumFeatureSchema } from "@/domain/schemas/premium-feature";
import { updatePremiumFeatureAsAdminService } from "@/server/data/premium-feature";
import { actionError } from "@/server/http/response";
import { ROUTES } from "@/domain/route";
import { revalidatePath } from "next/cache";

const updatePremiumFeatureAction = async (
  _prev: unknown,
  formData: FormData,
): Promise<ApiResponse<{ message: string }>> => {
  const featureId = formData.get("featureId") as string;

  if (!featureId) {
    return {
      success: false,
      error: { category: "VALIDATION", message: "기능 ID가 필요합니다." },
    };
  }

  const data = {
    code: formData.get("code") as string,
    label: formData.get("label") as string,
    description: formData.get("description") as string,
    additionalPrice: Number(formData.get("additionalPrice")),
    isActive: formData.get("isActive") === "on",
  };

  const parsed = validateAndFlatten(premiumFeatureSchema, data);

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
    await updatePremiumFeatureAsAdminService(featureId, parsed.data);

    revalidatePath(ROUTES.admin.premiumFeatures.root);

    return {
      success: true,
      data: { message: "프리미엄 기능이 수정되었습니다." },
    };
  } catch (e) {
    return actionError(e);
  }
};

export { updatePremiumFeatureAction };
