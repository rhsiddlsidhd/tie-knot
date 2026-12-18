"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { signupUserAction } from "@/server/actions/signup-user-action";
import { hasFieldErrors } from "@/domain/error";
import type { ApiResponse } from "@/domain/error";
import { SignupForm } from "./SignupForm";
import { ROUTES } from "@/domain/route";
const SignupFormSection = () => {
  const router = useRouter();
  const [state, action, pending] = useActionState<
    ApiResponse<{ message: string }>,
    FormData
  >(signupUserAction, null);

  useEffect(() => {
    if (!state) return;
    if (state.success === true) {
      alert(state.data.message);
      router.push(ROUTES.login);
    } else {
      if (!hasFieldErrors(state.error)) {
        toast.error(state.error.message);
      }
    }
  }, [state, router]);

  return <SignupForm action={action} pending={pending} state={state} />;
};

export { SignupFormSection };
