import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import { routeSuccess, routeError } from "@/server/http/response";
import { searchProducts } from "@/server/data/product";
import type { ProductResponse } from "@/domain/schemas/product";
import { productSearchQuerySchema } from "@/domain/schemas/product-search";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { AppError } from "@/domain/error";

const GET = async (
  request: NextRequest,
): Promise<ApiRouteResponse<ProductResponse[]>> => {
  try {
    const { searchParams } = new URL(request.url);

    const parsed = validateAndFlatten(productSearchQuerySchema, {
      q: searchParams.get("q") ?? undefined,
    });

    if (!parsed.success) {
      throw new AppError("VALIDATION", "검색어를 확인해주세요.", {
        errors: parsed.error,
      });
    }

    const products = await searchProducts(parsed.data.q);

    return routeSuccess(products);
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
