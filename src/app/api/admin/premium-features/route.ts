import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import type { AdminPremiumFeatureList } from "@/domain/premium-feature";
import { routeError, routeSuccess } from "@/server/http/response";
import { AppError } from "@/domain/error";
import { safeParseAdminPremiumFeatureListQuery } from "@/domain/schemas/admin-premium-feature-list";
import { requireAdmin } from "@/server/data/auth";
import { listAdminPremiumFeatures } from "@/server/data/premium-feature";

const GET = async (
  request: NextRequest,
): Promise<ApiRouteResponse<AdminPremiumFeatureList>> => {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const premiumFeatureListQueryResult =
      safeParseAdminPremiumFeatureListQuery(searchParams);
    if (!premiumFeatureListQueryResult.success) {
      throw new AppError(
        "VALIDATION",
        "요청 값을 확인해주세요.",
        premiumFeatureListQueryResult.error,
      );
    }
    const premiumFeatureListQuery = premiumFeatureListQueryResult.data;
    return routeSuccess(
      await listAdminPremiumFeatures(premiumFeatureListQuery),
    );
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
