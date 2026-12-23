import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import type { AdminProductListPage } from "@/domain/product";
import { routeError, routeSuccess } from "@/server/http/response";
import { AppError } from "@/domain/error";
import { parseAdminTrashProductListQuery } from "@/domain/schemas/admin-trash-product-list";
import { requireAdmin } from "@/server/data/auth";
import { listAdminTrashProducts } from "@/server/data/product";

const GET = async (
  request: NextRequest,
): Promise<ApiRouteResponse<AdminProductListPage>> => {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const parsed = parseAdminTrashProductListQuery(searchParams);
    if (!parsed.success) {
      throw new AppError("VALIDATION", "요청 값을 확인해주세요.", parsed.error);
    }
    return routeSuccess(await listAdminTrashProducts(parsed.data));
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
