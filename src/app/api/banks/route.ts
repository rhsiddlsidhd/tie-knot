import type { ApiRouteResponse } from "@/server/http/response";
import { routeSuccess, routeError } from "@/server/http/response";
import { listBanks } from "@/server/data/bank";
import type { BanksResponse } from "@/domain/schemas/bank";

const GET = async (): Promise<ApiRouteResponse<BanksResponse>> => {
  try {
    return routeSuccess(await listBanks());
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
