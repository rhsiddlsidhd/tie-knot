import type { ApiRouteResponse } from "@/server/http/response";
import { routeError, routeSuccess } from "@/server/http/response";
import type { MobileInvitationEditor } from "@/domain/mobile-invitation";
import { findOwnedMobileInvitationByOrder } from "@/server/data/mobile-invitation";
import { requireAuth } from "@/server/data/auth";

const GET = async (
  _request: Request,
  { params }: { params: Promise<{ orderId: string }> },
): Promise<ApiRouteResponse<MobileInvitationEditor | null>> => {
  try {
    const { orderId } = await params;
    const { userId } = await requireAuth();
    return routeSuccess(
      await findOwnedMobileInvitationByOrder(orderId, userId),
    );
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
