import type { ApiRouteResponse } from "@/boundary";
import { routeSuccess, routeError } from "@/boundary";
import { geocodeAddress } from "@/adapters/server/kakao/geocode";
import { AppError } from "@/domain/error";
import type { KakaoMapResponse } from "@/domain/schemas/kakao-map";
import type { NextRequest } from "next/server";

const GET = async (
  req: NextRequest,
): Promise<ApiRouteResponse<KakaoMapResponse>> => {
  try {
    const { searchParams } = new URL(req.url);
    const address = searchParams.get("address")?.trim();

    if (!address) {
      throw new AppError("VALIDATION", "주소를 입력해주세요.");
    }

    return routeSuccess(await geocodeAddress(address));
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
