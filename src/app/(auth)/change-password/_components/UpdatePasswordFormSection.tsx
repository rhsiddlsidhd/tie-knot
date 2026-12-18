"use client";

import { useActionState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { updateUserPasswordAction } from "@/server/actions/update-user-password-action";
import { clearUserEmailCookieAction } from "@/server/actions/clear-user-email-cookie-action";
import { hasFieldErrors } from "@/domain/error";
import type { ApiResponse } from "@/domain/error";
import { UpdatePasswordForm } from "./UpdatePasswordForm";
import { ROUTES } from "@/domain/route";

const UpdatePasswordFormSection = () => {
  const router = useRouter();
  const token = useSearchParams().get("t") ?? "";
  const [state, action, pending] = useActionState<
    ApiResponse<{ message: string }>,
    FormData
  >(updateUserPasswordAction, null);

  useEffect(() => {
    if (!state) return;
    if (state.success === true) {
      toast.message(state.data.message);
      return router.push(ROUTES.login);
    } else {
      if (!hasFieldErrors(state.error)) {
        toast.error(state.error.message);
        router.push(ROUTES.login);
      }
    }
  }, [state, router]);

  useEffect(() => {
    return () => {
      clearUserEmailCookieAction().catch((error) => {
        console.debug("Cookie deletion failed during cleanup:", error);
      });
    };
  }, []);

  return (
    <UpdatePasswordForm
      action={action}
      pending={pending}
      state={state}
      token={token}
    />
  );
};

export { UpdatePasswordFormSection };
