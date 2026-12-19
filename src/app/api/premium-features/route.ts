import type { ApiRouteResponse } from "@/server/http/response";
import { routeSuccess, routeError } from "@/server/http/response";
import { getAllPremiumFeatureService } from "@/server/data/premium-feature";
import type { PremiumFeaturesResponse } from "@/domain/schemas/premium-feature";

const GET = async (): Promise<ApiRouteResponse<PremiumFeaturesResponse>> => {
  try {
    const features = await getAllPremiumFeatureService();

    return routeSuccess({ features: features ?? [] });
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
