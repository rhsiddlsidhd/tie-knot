import type { ApiRouteResponse } from "@/server/http/response";
import { routeSuccess, routeError } from "@/server/http/response";
import { resolveAddress } from "@/server/data/address";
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

    return routeSuccess(await resolveAddress(address));
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
