import type { ApiRouteResponse } from "@/server/http/response";
import { routeSuccess, routeError } from "@/server/http/response";
import { getAllSubwayStationNames } from "@/server/data/subway";
import type { SubwayStationsResponse } from "@/domain/schemas/subway";

const GET = async (): Promise<ApiRouteResponse<SubwayStationsResponse>> => {
  try {
    const stationNames = (await getAllSubwayStationNames()).sort((a, b) =>
      a.localeCompare(b, "ko"),
    );

    const stations: SubwayStationsResponse = stationNames.map((name) => ({
      value: name,
      label: `${name}역`,
    }));

    return routeSuccess(stations);
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
