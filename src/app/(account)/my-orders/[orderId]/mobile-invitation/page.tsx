export const dynamic = "force-dynamic";

import { findOwnedMobileInvitationByOrder } from "@/server/data/mobile-invitation";
import { verifySession } from "@/server/data/auth";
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
    <main>
      <MobileInvitationStatusControls
        orderId={orderId}
        {...(invitation ? { status: invitation.status } : {})}
      />
      <MobileInvitationForm />
    </main>
  );
}
