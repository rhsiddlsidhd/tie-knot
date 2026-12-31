import type { NextRequest } from "next/server";
import type { ApiRouteResponse } from "@/server/http/response";
import { routeError, routeSuccess } from "@/server/http/response";
import { findProduct } from "@/server/data/product";
import { listProductReviews } from "@/server/data/review";
import { productReviewListQuerySchema } from "@/domain/schemas/product-review-list";
import { definedFields } from "@/lib/defined-fields";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { AppError } from "@/domain/error";
import type { ReviewListPage } from "@/domain/review";

// 누구에게나 같은 응답을 준다. 세션을 읽지 않으므로 isOwner는 항상 false다.
const GET = async (
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<ApiRouteResponse<ReviewListPage>> => {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const parsed = validateAndFlatten(productReviewListQuerySchema, {
      sort: searchParams.get("sort"),
      cursor: searchParams.get("cursor"),
    });

    if (!parsed.success) {
      throw new AppError("VALIDATION", "요청 값을 확인해주세요.", {
        errors: parsed.error,
      });
    }

    // 상세 화면처럼 삭제한 상품의 리뷰는 보여주지 않는다.
    if (!(await findProduct(id))) {
      throw new AppError("NOT_FOUND", "상품을 찾을 수 없습니다.");
    }

    const { sort, cursor } = parsed.data;

    return routeSuccess(
      await listProductReviews({
        productId: id,
        ...definedFields({ sort, cursor }),
      }),
    );
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
