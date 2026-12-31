import { ROUTES } from "@/domain/route";
import { MobileInvitation } from "../../../_components/MobileInvitation";
import { SAMPLE_THEME, sampleInvitation } from "./_constants/sampleInvitation";

export default function Page() {
  return (
    <MobileInvitation
      content={sampleInvitation}
      publicKey={ROUTES.preview.samplePublicKey}
      canEditGuestbook
      theme={SAMPLE_THEME}
    />
  );
}
