import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import type { AdminReviewList } from "@/domain/review";
import { routeError, routeSuccess } from "@/server/http/response";
import { AppError } from "@/domain/error";
import { safeParseAdminReviewListQuery } from "@/domain/schemas/admin-review-list";
import { requireAdmin } from "@/server/data/auth";
import { listAdminReviews } from "@/server/data/review";

const GET = async (
  request: NextRequest,
): Promise<ApiRouteResponse<AdminReviewList>> => {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const parsed = safeParseAdminReviewListQuery(searchParams);
    if (!parsed.success) {
      throw new AppError("VALIDATION", "요청 값을 확인해주세요.", parsed.error);
    }
    return routeSuccess(await listAdminReviews(parsed.data));
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
