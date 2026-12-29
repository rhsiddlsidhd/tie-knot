import { MobileInvitationLayout } from "@/ui/components/templates/MobileInvitationLayout";
import type { MobileInvitationContent } from "@/domain/mobile-invitation";
import { AppImage } from "@/ui/components/atoms/AppImage";
import { mapCoupleInfoToAccountProps } from "@/domain/invitation-account";
import { mapCoupleInfoToMobileInvitationProps } from "@/domain/invitation-contact";
import { AccountSection } from "./AccountSection";
import { InvitationFooter } from "@/ui/components/organisms/InvitationFooter";
import { WeddingGallerySection } from "@/ui/components/organisms/WeddingGallerySection";
import { GuestbookSection } from "./GuestbookSection";
import { InvitationHero } from "@/ui/components/organisms/InvitationHero";
import { MobileInvitationMessage } from "./MobileInvitationMessage";
import { LocationSection } from "./LocationSection";
import { WeddingMonthCalendar } from "./WeddingMonthCalendar";

interface MobileInvitationProps {
  content: MobileInvitationContent;
  publicKey: string;
  /**
   * 방명록 쓰기와 삭제를 허용한다. 빠뜨렸을 때 실제 초대장에 글이 저장되지
   * 않도록 기본값 없이 필수로 받는다.
   */
  canEditGuestbook: boolean;
  features: string[];
  theme: string;
}

const MobileInvitation = ({
  content,
  publicKey,
  canEditGuestbook,
  features,
  theme,
}: MobileInvitationProps) => {
  const [cover = "", divider = "", footer = ""] = content.thumbnailImages;
  return (
    <MobileInvitationLayout
      theme={theme}
      hero={
        <InvitationHero
          groomName={content.groom.name}
          brideName={content.bride.name}
          weddingDate={content.weddingDate}
          venueName={content.venue}
          address={content.address}
          addressDetail={content.addressDetail}
          thumbnailImage={cover}
        />
      }
      message={
        <MobileInvitationMessage
          {...mapCoupleInfoToMobileInvitationProps(content)}
        />
      }
      calendar={<WeddingMonthCalendar date={content.weddingDate} />}
      gallery={
        <WeddingGallerySection
          images={content.galleryImages}
          lightboxEnabled={features.includes("GALLERY_LIGHTBOX")}
        />
      }
      location={
        <LocationSection
          venueName={content.venue}
          address={content.address}
          addressDetail={content.addressDetail}
          {...(content.subwayStation !== undefined
            ? { subwayStation: content.subwayStation }
            : {})}
        />
      }
      divider={
        <AppImage src={divider} sizes="(max-width: 512px) 100vw, 512px" />
      }
      guestbook={
        content.guestbookEnabled && (
          <GuestbookSection
            publicKey={publicKey}
            canEditGuestbook={canEditGuestbook}
          />
        )
      }
      accounts={<AccountSection {...mapCoupleInfoToAccountProps(content)} />}
      footer={
        <InvitationFooter>
          <AppImage src={footer} sizes="(max-width: 512px) 100vw, 512px" />
        </InvitationFooter>
      }
    />
  );
};

export { MobileInvitation };
