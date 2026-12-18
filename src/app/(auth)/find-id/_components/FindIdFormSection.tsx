"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";

import { findUserEmail } from "@/server/actions/find-user-email";
import { hasFieldErrors } from "@/domain/error";
import type { ApiResponse } from "@/domain/error";
import { FindIdForm } from "./FindIdForm";
const FindIdFormSection = () => {
  const [state, action, pending] = useActionState<
    ApiResponse<{ email: string }>,
    FormData
  >(findUserEmail, null);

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
