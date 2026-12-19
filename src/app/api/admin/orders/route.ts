import { definedFields } from "@/lib/defined-fields";
import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import type { AdminOrderListPage } from "@/domain/order";
import { routeError, routeSuccess } from "@/server/http/response";
import { AppError } from "@/domain/error";
import { adminOrderListRequestSchema } from "@/domain/schemas/admin-order-list";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { requireAdmin } from "@/server/data/auth";
import { getAdminOrdersPageService } from "@/server/data/order";

const GET = async (
  request: NextRequest,
): Promise<ApiRouteResponse<AdminOrderListPage>> => {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const parsed = validateAndFlatten(adminOrderListRequestSchema, {
      page: searchParams.get("page"),
      limit: searchParams.get("limit"),
      q: searchParams.get("q"),
      status: searchParams.get("status"),
      sort: searchParams.get("sort"),
      direction: searchParams.get("direction"),
    });
    if (!parsed.success) {
      throw new AppError("VALIDATION", "요청 값을 확인해주세요.", parsed.error);
    }
    return routeSuccess(
      await getAdminOrdersPageService(definedFields(parsed.data)),
    );
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
