"use client";

import { useMobileInvitationForm } from "../_hooks/useMobileInvitationForm";
import { MobileInvitationFormView } from "./MobileInvitationFormView";

const MobileInvitationForm = () => {
  const formState = useMobileInvitationForm();
  return (
    <MobileInvitationFormView
      type={formState.data ? "edit" : "create"}
      {...formState}
    />
  );
};

export { MobileInvitationForm };
