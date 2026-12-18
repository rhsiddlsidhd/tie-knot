import type { ApiRouteResponse } from "@/server/http/response";
import { routeSuccess, routeError } from "@/server/http/response";
import { getAuth } from "@/server/data/auth";
import type { AuthSessionResponse } from "@/domain/schemas/auth";

const GET = async (): Promise<ApiRouteResponse<AuthSessionResponse>> => {
  try {
    const session = await getAuth();
    return routeSuccess(session);
  } catch (e) {
    return routeError(e);
  }
};

export { GET };
