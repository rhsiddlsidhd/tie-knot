"use server";

import "server-only";
import type { ApiResponse } from "@/domain/error";
import { premiumFeatureSchema } from "@/domain/schemas/premium-feature";
import { createPremiumFeatureAsAdminService } from "@/server/data/premium-feature";
import { actionError } from "@/server/http/response";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { ROUTES } from "@/domain/route";
import { revalidatePath } from "next/cache";

const createPremiumFeatureAction = async (
  _prev: unknown,
  formData: FormData,
): Promise<ApiResponse<{ message: string }>> => {
  const data = {
    code: formData.get("code"),
    label: formData.get("label"),
    description: formData.get("description"),
    additionalPrice: Number(formData.get("additionalPrice")),
    isActive: formData.get("isActive") === "on",
  };

  const parsed = validateAndFlatten(premiumFeatureSchema, data);
  if (!parsed.success) {
    return {
      success: false,
      error: {
        category: "VALIDATION",
        message: "입력 값을 확인해주세요",
        fieldErrors: parsed.error,
      },
    };
  }

  try {
    await createPremiumFeatureAsAdminService(parsed.data);
    revalidatePath(ROUTES.admin.premiumFeatures.root);
    return {
      success: true,
      data: { message: "프리미엄 기능을 등록하였습니다." },
    };
  } catch (e) {
    return actionError(e);
  }
};

export { createPremiumFeatureAction };
