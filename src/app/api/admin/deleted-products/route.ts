import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import type { AdminProductList } from "@/domain/product";
import { routeError, routeSuccess } from "@/server/http/response";
import { AppError } from "@/domain/error";
import { safeParseAdminDeletedProductListQuery } from "@/domain/schemas/admin-deleted-product-list";
import { requireAdmin } from "@/server/data/auth";
import { listAdminDeletedProducts } from "@/server/data/product";

const GET = async (
  request: NextRequest,
): Promise<ApiRouteResponse<AdminProductList>> => {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const deletedProductListQueryResult =
      safeParseAdminDeletedProductListQuery(searchParams);
    if (!deletedProductListQueryResult.success) {
      throw new AppError(
        "VALIDATION",
        "요청 값을 확인해주세요.",
        deletedProductListQueryResult.error,
      );
    }
    const deletedProductListQuery = deletedProductListQueryResult.data;
    return routeSuccess(
      await listAdminDeletedProducts(deletedProductListQuery),
    );
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
