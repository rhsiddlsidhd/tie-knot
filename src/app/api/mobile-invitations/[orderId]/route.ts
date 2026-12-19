import type { ApiRouteResponse } from "@/server/http/response";
import { routeError, routeSuccess } from "@/server/http/response";
import type { MobileInvitationEditor } from "@/domain/mobile-invitation";
import { getOwnedMobileInvitationByOrder } from "@/server/data/mobile-invitation";
import { requireAuth } from "@/server/data/auth";

const GET = async (
  _request: Request,
  { params }: { params: Promise<{ orderId: string }> },
): Promise<ApiRouteResponse<MobileInvitationEditor | null>> => {
  try {
    const { orderId } = await params;
    const { userId } = await requireAuth();
    const invitation = await getOwnedMobileInvitationByOrder(orderId, userId);
    if (!invitation) return routeSuccess(null);
    return routeSuccess({
      publicKey: invitation.publicKey,
      status: invitation.status,
      groom: invitation.groom,
      bride: invitation.bride,
      weddingDate: invitation.weddingDate,
      venue: invitation.venue,
      address: invitation.address,
      addressDetail: invitation.addressDetail,
      ...(invitation.subwayStation !== undefined
        ? { subwayStation: invitation.subwayStation }
        : {}),
      guestbookEnabled: invitation.guestbookEnabled,
      thumbnailImages: invitation.thumbnailImages,
      galleryImages: invitation.galleryImages,
      theme: invitation.theme,
    });
  } catch (error) {
    return routeError(error);
  }
};

export { GET };
