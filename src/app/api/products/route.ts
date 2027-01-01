import { definedFields } from "@/lib/defined-fields";
import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import { routeSuccess, routeError } from "@/server/http/response";
import { listPublicProducts } from "@/server/data/product";
import { productListQuerySchema } from "@/domain/schemas/product-list";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { AppError } from "@/domain/error";
import type { PublicProductList } from "@/domain/product";

/**
 * 상품 목록의 검색, 정렬, 가격대와 "더보기" 조회.
 */
const GET = async (
  request: NextRequest,
): Promise<ApiRouteResponse<PublicProductList>> => {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = validateAndFlatten(productListQuerySchema, {
      category: searchParams.get("category"),
      subCategory: searchParams.get("subCategory"),
      q: searchParams.get("q"),
      sort: searchParams.get("sort"),
      price: searchParams.get("price"),
      cursor: searchParams.get("cursor"),
    });

    if (!parsed.success) {
      throw new AppError("VALIDATION", "요청 값을 확인해주세요.", {
        errors: parsed.error,
      });
    }

    const productList = await listPublicProducts(definedFields(parsed.data));

    return routeSuccess(productList);
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
