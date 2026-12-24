import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import type { AdminOrderList } from "@/domain/order";
import { routeError, routeSuccess } from "@/server/http/response";
import { AppError } from "@/domain/error";
import { safeParseAdminOrderListQuery } from "@/domain/schemas/admin-order-list";
import { requireAdmin } from "@/server/data/auth";
import { listAdminOrders } from "@/server/data/order";

const GET = async (
  request: NextRequest,
): Promise<ApiRouteResponse<AdminOrderList>> => {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const orderListQueryResult = safeParseAdminOrderListQuery(searchParams);
    if (!orderListQueryResult.success) {
      throw new AppError(
        "VALIDATION",
        "요청 값을 확인해주세요.",
        orderListQueryResult.error,
      );
    }
    const orderListQuery = orderListQueryResult.data;
    return routeSuccess(await listAdminOrders(orderListQuery));
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
