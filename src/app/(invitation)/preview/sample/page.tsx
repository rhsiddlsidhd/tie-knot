import { ROUTES } from "@/domain/route";
import { MobileInvitation } from "../../../_components/MobileInvitation";
import {
  SAMPLE_FEATURES,
  SAMPLE_THEME,
  sampleInvitation,
} from "./_constants/sampleInvitation";

export default function Page() {
  return (
    <MobileInvitation
      content={sampleInvitation}
      publicKey={ROUTES.preview.samplePublicKey}
      canEditGuestbook
      features={[...SAMPLE_FEATURES]}
      theme={SAMPLE_THEME}
    />
  );
}
