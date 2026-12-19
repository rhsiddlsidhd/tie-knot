import { definedFields } from "@/lib/defined-fields";
import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import type { AdminReviewListPage } from "@/domain/review";
import { routeError, routeSuccess } from "@/server/http/response";
import { AppError } from "@/domain/error";
import { adminReviewListRequestSchema } from "@/domain/schemas/admin-review-list";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { requireAdmin } from "@/server/data/auth";
import { getAdminReviewsPageService } from "@/server/data/review";

const GET = async (
  request: NextRequest,
): Promise<ApiRouteResponse<AdminReviewListPage>> => {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const parsed = validateAndFlatten(adminReviewListRequestSchema, {
      page: searchParams.get("page"),
      limit: searchParams.get("limit"),
      q: searchParams.get("q"),
      sort: searchParams.get("sort"),
      direction: searchParams.get("direction"),
      rating: searchParams.get("rating"),
    });
    if (!parsed.success) {
      throw new AppError("VALIDATION", "요청 값을 확인해주세요.", parsed.error);
    }
    return routeSuccess(
      await getAdminReviewsPageService(definedFields(parsed.data)),
    );
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
