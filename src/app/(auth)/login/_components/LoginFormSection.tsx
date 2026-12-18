"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { mutate } from "swr";
import { toast } from "sonner";

import { loginUserAction } from "@/server/actions/login-user-action";
import type { ApiResponse } from "@/domain/error";
import type { UserRole } from "@/domain/user";
import { getFieldError, hasFieldErrors } from "@/domain/error";
import { LoginForm } from "./LoginForm";
import { ROUTES } from "@/domain/route";
const LoginFormSection = () => {
  const router = useRouter();
  const [state, action, pending] = useActionState<
    ApiResponse<{ role: UserRole; email: string; userId: string }>,
    FormData
  >(loginUserAction, null);

  useEffect(() => {
    if (!state) return;
    if (state.success === true) {
      mutate(
        "/api/auth/me",
        {
          role: state.data.role,
          email: state.data.email,
          userId: state.data.userId,
        },
        false,
      );
      return router.push(ROUTES.home);
    } else {
      if (!hasFieldErrors(state.error)) {
        toast.error(state.error.message);
      }
    }
  }, [state, router]);

  const emailError = getFieldError(state, "email");
  const passwordError = getFieldError(state, "password");

  return (
    <LoginForm
      action={action}
      pending={pending}
      emailError={emailError}
      passwordError={passwordError}
    />
  );
};

export { LoginFormSection };
