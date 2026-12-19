import { definedFields } from "@/lib/defined-fields";
import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import type { AdminPremiumFeatureListPage } from "@/domain/premium-feature";
import { routeError, routeSuccess } from "@/server/http/response";
import { AppError } from "@/domain/error";
import { adminPremiumFeatureListRequestSchema } from "@/domain/schemas/admin-premium-feature-list";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { requireAdmin } from "@/server/data/auth";
import { getAdminPremiumFeaturesPageService } from "@/server/data/premium-feature";

const GET = async (
  request: NextRequest,
): Promise<ApiRouteResponse<AdminPremiumFeatureListPage>> => {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const parsed = validateAndFlatten(adminPremiumFeatureListRequestSchema, {
      page: searchParams.get("page"),
      limit: searchParams.get("limit"),
      q: searchParams.get("q"),
      sort: searchParams.get("sort"),
      direction: searchParams.get("direction"),
      status: searchParams.get("status"),
    });
    if (!parsed.success) {
      throw new AppError("VALIDATION", "요청 값을 확인해주세요.", parsed.error);
    }
    return routeSuccess(
      await getAdminPremiumFeaturesPageService(definedFields(parsed.data)),
    );
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
