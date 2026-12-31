export const dynamic = "force-dynamic";

import { ChevronLeft } from "lucide-react";
import { ROUTES } from "@/domain/route";
import { findOwnedMobileInvitationByOrder } from "@/server/data/mobile-invitation";
import { verifySession } from "@/server/data/auth";
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import { MobileInvitationStatusControls } from "./_components/MobileInvitationStatusControls";
import { MobileInvitationForm } from "./_components/MobileInvitationForm";

export default async function Page({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const session = await verifySession();
  const invitation = await findOwnedMobileInvitationByOrder(
    orderId,
    session.userId,
  );
  return (
    <div>
      <LinkButton
        variant="ghost"
        size="sm"
        className="mb-4 -ml-2"
        href={ROUTES.myOrders.root}
      >
        <ChevronLeft className="mr-1 h-4 w-4" />
        주문 목록으로
      </LinkButton>
      <MobileInvitationStatusControls
        orderId={orderId}
        {...(invitation ? { status: invitation.status } : {})}
      />
      <MobileInvitationForm invitation={invitation} />
    </div>
  );
}
