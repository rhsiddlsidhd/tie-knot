import { definedFields } from "@/lib/defined-fields";
import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import { routeSuccess, routeError } from "@/server/http/response";
import { listOrdersForUser } from "@/server/data/order";
import { requireAuth } from "@/server/data/auth";
import { orderListQuerySchema } from "@/domain/schemas/order-list";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import type { OrderListPage } from "@/domain/order";
import { AppError } from "@/domain/error";

/**
 * my-orders 목록의 "더보기" 전용.
 *
 * 자동취소 lazy-check(cancelExpired*)는 여기서 호출하지 않는다 — PortOne 환불 API를
 * 실제로 부르므로 필터 전환·더보기마다 도는 것을 막아야 한다(첫 진입 RSC에서만 1회).
 */
const GET = async (
  request: NextRequest,
): Promise<ApiRouteResponse<OrderListPage>> => {
  try {
    const { userId } = await requireAuth();

    const { searchParams } = new URL(request.url);
    const parsed = validateAndFlatten(orderListQuerySchema, {
      status: searchParams.get("status"),
      category: searchParams.get("category"),
      cursor: searchParams.get("cursor"),
    });

    if (!parsed.success) {
      throw new AppError("VALIDATION", "요청 값을 확인해주세요.", {
        errors: parsed.error,
      });
    }

    const page = await listOrdersForUser({
      userId,
      ...definedFields(parsed.data),
    });

    return routeSuccess(page);
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
