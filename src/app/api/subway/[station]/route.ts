import type { ApiRouteResponse } from "@/server/http/response";
import { routeSuccess, routeError } from "@/server/http/response";
import { getSubwayStationLines } from "@/server/data/subway";
import type { SubwayStationLineInfoResponse } from "@/domain/schemas/subway";
import type { NextRequest } from "next/server";

const GET = async (
  _req: NextRequest,
  { params }: { params: Promise<{ station: string }> },
): Promise<ApiRouteResponse<SubwayStationLineInfoResponse>> => {
  try {
    const { station } = await params;

    return routeSuccess(await getSubwayStationLines(station));
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
