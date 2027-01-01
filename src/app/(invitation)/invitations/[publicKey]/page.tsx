import { isMobileInvitationExpired } from "@/domain/mobile-invitation";
import { findPublishedMobileInvitationByPublicKey } from "@/server/data/mobile-invitation";
import { MobileInvitation } from "../../../_components/MobileInvitation";
import { MobileInvitationNotice } from "./_components/MobileInvitationNotice";

export const revalidate = 300;

// 빈 배열이라도 있어야 요청마다 렌더링하지 않고 첫 방문 때 만든 HTML을 재사용한다.
const generateStaticParams = () => [];

export default async function Page({
  params,
}: {
  params: Promise<{ publicKey: string }>;
}) {
  const { publicKey } = await params;
  const invitation = await findPublishedMobileInvitationByPublicKey(publicKey);

  if (!invitation || invitation.status === "draft") {
    return (
      <MobileInvitationNotice
        title="준비 중인 청첩장입니다"
        description="곧 소중한 소식을 전해드릴게요."
      />
    );
  }
  if (isMobileInvitationExpired(invitation.content.weddingDate)) {
    return (
      <MobileInvitationNotice
        title="종료된 청첩장입니다"
        description="tie-knot에서 새로운 시작을 위한 모바일 청첩장을 만나보세요."
      />
    );
  }
  // theme은 저장 시점 스냅샷(invitation.content.theme)을 쓴다 — 상품 theme을 매번
  // 라이브 조회하지 않는다, 관리자가 나중에 상품 theme을 바꿔도 이미 발행된
  // 청첩장은 조용히 안 바뀐다.
  return (
    <MobileInvitation
      content={invitation.content}
      publicKey={publicKey}
      canEditGuestbook
      theme={invitation.content.theme}
    />
  );
}

export { generateStaticParams };
