import type { ApiRouteResponse } from "@/server/http/response";
import { routeError, routeSuccess } from "@/server/http/response";
import { getProductLike } from "@/server/data/product";
import type { ProductLike } from "@/domain/product";

const GET = async (
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<ApiRouteResponse<ProductLike>> => {
  try {
    const { id } = await params;
    return routeSuccess(await getProductLike(id));
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
