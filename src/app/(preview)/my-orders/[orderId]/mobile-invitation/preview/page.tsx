export const dynamic = "force-dynamic";

import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { ROUTES } from "@/domain/route";
import { findOwnedMobileInvitationPreviewByOrder } from "@/server/data/mobile-invitation";
import { findProduct } from "@/server/data/product";
import { verifySession } from "@/server/data/auth";
import { LinkButton } from "@/ui/components/atoms/LinkButton";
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
    <>
      {/* 테마 색과 무관하게 읽히도록 색을 고정하고, 첫 장면을 밀지 않도록 흐름 밖에 띄운다. 포인터 효과(z-40)보다 위, 대화상자(z-50)보다 아래다. */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-45 mx-auto max-w-lg p-4">
        <LinkButton
          href={ROUTES.myOrders.mobileInvitation(orderId)}
          size="sm"
          className="pointer-events-auto rounded-full bg-black/70 text-white hover:bg-black/85"
        >
          <ArrowLeft />
          편집으로 돌아가기
        </LinkButton>
      </div>
      <MobileInvitation
        content={content}
        publicKey={publicKey}
        canEditGuestbook={false}
        features={features}
        theme={product?.theme ?? "default"}
      />
    </>
  );
}
