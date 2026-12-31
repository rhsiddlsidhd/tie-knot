"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { mutate } from "swr";
import { toast } from "sonner";

import { loginUserAction } from "@/server/actions/login-user-action";
import { getFieldError, hasFieldErrors } from "@/domain/error";
import { LoginForm } from "./LoginForm";
import { ROUTES } from "@/domain/route";

const LoginFormSection = () => {
  const router = useRouter();
  const [state, action, pending] = useActionState(loginUserAction, null);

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
      // 주소로 받은 값을 이동 경로로 그대로 쓰지 않고 결제 화면 경로를 직접
      // 만들어, 외부 주소로 보내는 링크로 악용되지 않게 한다.
      const [productId, ...extraProductIds] = new URLSearchParams(
        window.location.search,
      ).getAll("productId");
      return router.push(
        productId !== undefined && extraProductIds.length === 0
          ? ROUTES.payment.checkout(productId)
          : ROUTES.home,
      );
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
