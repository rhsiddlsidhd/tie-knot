"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { updateUserPasswordAction } from "@/server/actions/update-user-password-action";
import { clearUserEmailCookieAction } from "@/server/actions/clear-user-email-cookie-action";
import { hasFieldErrors } from "@/domain/error";
import { UpdatePasswordForm } from "./UpdatePasswordForm";
import { ROUTES } from "@/domain/route";

const UpdatePasswordFormSection = () => {
  const router = useRouter();
  const [state, action, pending] = useActionState(
    (previousState: unknown, formData: FormData) => {
      // 주소를 렌더링할 때 읽으면 폼이 정적 HTML에서 빠지므로 제출할 때 읽는다.
      const token = new URLSearchParams(window.location.search).get("t") ?? "";
      formData.set("token", token);
      return updateUserPasswordAction(previousState, formData);
    },
    null,
  );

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

  return <UpdatePasswordForm action={action} pending={pending} state={state} />;
};

export { UpdatePasswordFormSection };
