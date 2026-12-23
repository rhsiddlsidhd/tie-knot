import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import type { AdminOrderListPage } from "@/domain/order";
import { routeError, routeSuccess } from "@/server/http/response";
import { AppError } from "@/domain/error";
import { parseAdminOrderListQuery } from "@/domain/schemas/admin-order-list";
import { requireAdmin } from "@/server/data/auth";
import { listAdminOrders } from "@/server/data/order";

const GET = async (
  request: NextRequest,
): Promise<ApiRouteResponse<AdminOrderListPage>> => {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const parsed = parseAdminOrderListQuery(searchParams);
    if (!parsed.success) {
      throw new AppError("VALIDATION", "요청 값을 확인해주세요.", parsed.error);
    }
    return routeSuccess(await listAdminOrders(parsed.data));
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
