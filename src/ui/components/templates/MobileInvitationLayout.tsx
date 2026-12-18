import type { ReactNode } from "react";
import { InteractionOverlay } from "@/ui/components/molecules/InteractionOverlay";
import { ThemeAmbience } from "@/ui/components/molecules/ThemeAmbience";
import { ThemeSync } from "@/ui/components/atoms/ThemeSync";

interface MobileInvitationLayoutProps {
  theme: string;
  hero: ReactNode;
  message: ReactNode;
  calendar: ReactNode;
  gallery: ReactNode;
  location: ReactNode;
  divider: ReactNode;
  guestbook: ReactNode;
  accounts: ReactNode;
  footer: ReactNode;
}

const MobileInvitationLayout = ({
  theme,
  hero,
  message,
  calendar,
  gallery,
  location,
  divider,
  guestbook,
  accounts,
  footer,
}: MobileInvitationLayoutProps) => (
  <div className="relative" data-theme={theme}>
    <ThemeSync theme={theme} />
    {/* 배경과 본문을 한 셀에 겹쳐 sticky 배경이 카드 너비를 유지하고 본문 높이에 영향을 주지 않게 한다. */}
    <div className="grid">
      <ThemeAmbience theme={theme} />
      <div className="relative [grid-area:1/1]">
        <InteractionOverlay theme={theme} />

        {hero}
        {message}
        {calendar}
        {gallery}
        {location}
        <div className="relative h-[50vh] w-full">{divider}</div>
        {guestbook}
        {accounts}
        {footer}
      </div>
    </div>
  </div>
);

export { MobileInvitationLayout };
