import { ROUTES } from "@/domain/route";
import { DemoGuestbookSection } from "./DemoGuestbookSection";
import { LiveGuestbookSection } from "./LiveGuestbookSection";

const GuestbookSection = ({
  publicKey,
  canEditGuestbook,
}: {
  publicKey: string;
  canEditGuestbook: boolean;
}) => {
  if (publicKey === ROUTES.preview.samplePublicKey) {
    return <DemoGuestbookSection />;
  }
  return (
    <LiveGuestbookSection
      publicKey={publicKey}
      canEditGuestbook={canEditGuestbook}
    />
  );
};

export { GuestbookSection };
