export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import { findOwnedMobileInvitationPreviewByOrder } from "@/server/data/mobile-invitation";
import { findProduct } from "@/server/data/product";
import { verifySession } from "@/server/data/auth";
import { MobileInvitation } from "../../../../../_components/MobileInvitation";

export default async function Page({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const session = await verifySession();
  const preview = await findOwnedMobileInvitationPreviewByOrder(
    orderId,
    session.userId,
  );
  if (!preview) notFound();
  const { content, publicKey, productId, features } = preview;
  const product = await findProduct(productId);
  return (
    <MobileInvitation
      content={content}
      publicKey={publicKey}
      features={features}
      theme={product?.theme ?? "default"}
    />
  );
}
