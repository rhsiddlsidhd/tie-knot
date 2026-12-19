import { definedFields } from "@/lib/defined-fields";
import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import { routeSuccess, routeError } from "@/server/http/response";
import { getPublicProductsPageService } from "@/server/data/product";
import { productListRequestSchema } from "@/domain/schemas/product-list";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { AppError } from "@/domain/error";
import type { PublicProductListPage } from "@/domain/product";

/**
 * 상품 목록의 "더보기" 전용.
 */
const GET = async (
  request: NextRequest,
): Promise<ApiRouteResponse<PublicProductListPage>> => {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = validateAndFlatten(productListRequestSchema, {
      category: searchParams.get("category"),
      subCategory: searchParams.get("subCategory"),
      cursor: searchParams.get("cursor"),
    });

    if (!parsed.success) {
      throw new AppError("VALIDATION", "요청 값을 확인해주세요.", parsed.error);
    }

    const page = await getPublicProductsPageService(definedFields(parsed.data));

    return routeSuccess(page);
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
