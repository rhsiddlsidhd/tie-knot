export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import { getOwnedMobileInvitationPreviewByOrder } from "@/server/data/mobile-invitation";
import { getProductService } from "@/server/data/product";
import { verifySession } from "@/server/data/auth";
import { MobileInvitation } from "../../../../../_components/MobileInvitation";

export default async function Page({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const session = await verifySession();
  const preview = await getOwnedMobileInvitationPreviewByOrder(
    orderId,
    session.userId,
  );
  if (!preview) notFound();
  const { invitation, features } = preview;
  const product = await getProductService(invitation.productId.toString());
  return (
    <MobileInvitation
      content={invitation}
      publicKey={invitation.publicKey}
      features={features}
      theme={product?.theme ?? "default"}
    />
  );
}
