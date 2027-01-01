"use client";

import type { MobileInvitationEditor } from "@/domain/mobile-invitation";
import { useMobileInvitationForm } from "../_hooks/useMobileInvitationForm";
import { MobileInvitationFormView } from "./MobileInvitationFormView";

const MobileInvitationForm = ({
  invitation,
}: {
  invitation: MobileInvitationEditor | null;
}) => {
  const formState = useMobileInvitationForm(invitation);
  return <MobileInvitationFormView {...formState} />;
};

export { MobileInvitationForm };
