"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";

import { requestPasswordResetAction } from "@/server/actions/request-password-reset-action";
import { hasFieldErrors } from "@/domain/error";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
const ForgotPasswordFormSection = () => {
  const [state, action, pending] = useActionState(
    requestPasswordResetAction,
    null,
  );

  useEffect(() => {
    if (!state || state.success === true) return;

    if (!hasFieldErrors(state.error)) {
      toast.error(state.error.message);
    }
  }, [state]);

  return <ForgotPasswordForm action={action} pending={pending} state={state} />;
};

export { ForgotPasswordFormSection };
