import { notFound } from "next/navigation";
import { ROUTES } from "@/domain/route";
import { MOBILE_INVITATION_THEMES } from "@/domain/theme";
import { MobileInvitation } from "../../../../_components/MobileInvitation";
import {
  SAMPLE_FEATURES,
  sampleInvitation,
} from "../_constants/sampleInvitation";
import { isMobileInvitationTheme } from "./_utils/isMobileInvitationTheme";

const generateStaticParams = () => {
  return MOBILE_INVITATION_THEMES.map((theme) => ({ theme }));
};

export default async function Page({
  params,
}: {
  params: Promise<{ theme: string }>;
}) {
  const { theme } = await params;
  if (!isMobileInvitationTheme(theme)) notFound();

  return (
    <MobileInvitation
      content={sampleInvitation}
      publicKey={ROUTES.preview.samplePublicKey}
      canEditGuestbook
      features={[...SAMPLE_FEATURES]}
      theme={theme}
    />
  );
}

export { generateStaticParams };
