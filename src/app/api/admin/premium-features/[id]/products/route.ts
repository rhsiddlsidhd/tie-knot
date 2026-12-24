import mongoose from "mongoose";
import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import type { FeatureProductBindingList } from "@/domain/premium-feature";
import { routeError, routeSuccess } from "@/server/http/response";
import { AppError } from "@/domain/error";
import { safeParseFeatureProductBindingListQuery } from "@/domain/schemas/feature-product-binding-list";
import { requireAdmin } from "@/server/data/auth";
import { getPremiumFeatureService } from "@/server/data/premium-feature";
import { listAdminFeatureProductBindings } from "@/server/data/product";

const GET = async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<ApiRouteResponse<FeatureProductBindingList>> => {
  try {
    await requireAdmin();
    const { id } = await params;
    if (!mongoose.isObjectIdOrHexString(id)) {
      throw new AppError("VALIDATION", "기능 ID 형식이 올바르지 않습니다.");
    }

    const [feature] = await getPremiumFeatureService([id]);
    if (!feature) {
      throw new AppError("NOT_FOUND", "프리미엄 기능을 찾을 수 없습니다.");
    }

    const { searchParams } = new URL(request.url);
    const featureProductBindingListQueryResult =
      safeParseFeatureProductBindingListQuery(searchParams);
    if (!featureProductBindingListQueryResult.success) {
      throw new AppError(
        "VALIDATION",
        "요청 값을 확인해주세요.",
        featureProductBindingListQueryResult.error,
      );
    }

    const featureProductBindingListQuery =
      featureProductBindingListQueryResult.data;
    return routeSuccess(
      await listAdminFeatureProductBindings(id, featureProductBindingListQuery),
    );
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
