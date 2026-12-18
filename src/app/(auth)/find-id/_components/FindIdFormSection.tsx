"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";

import { findUserEmailAction } from "@/server/actions/find-user-email-action";
import { hasFieldErrors } from "@/domain/error";
import type { ApiResponse } from "@/domain/error";
import { FindIdForm } from "./FindIdForm";
const FindIdFormSection = () => {
  const [state, action, pending] = useActionState<
    ApiResponse<{ email: string }>,
    FormData
  >(findUserEmailAction, null);

  useEffect(() => {
    if (!state) return;
    if (state.success === false) {
      if (!hasFieldErrors(state.error)) {
        toast.error(state.error.message);
      }
    }
  }, [state]);

  return <FindIdForm action={action} pending={pending} state={state} />;
};

export { FindIdFormSection };
