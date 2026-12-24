import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import type { AdminProductList } from "@/domain/product";
import { routeError, routeSuccess } from "@/server/http/response";
import { AppError } from "@/domain/error";
import { safeParseAdminProductListQuery } from "@/domain/schemas/admin-product-list";
import { requireAdmin } from "@/server/data/auth";
import { listAdminProducts } from "@/server/data/product";

const GET = async (
  request: NextRequest,
): Promise<ApiRouteResponse<AdminProductList>> => {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const productListQueryResult = safeParseAdminProductListQuery(searchParams);
    if (!productListQueryResult.success) {
      throw new AppError(
        "VALIDATION",
        "요청 값을 확인해주세요.",
        productListQueryResult.error,
      );
    }
    const productListQuery = productListQueryResult.data;
    return routeSuccess(await listAdminProducts(productListQuery));
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
