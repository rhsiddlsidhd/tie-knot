"use client";

import { useActionState, useEffect } from "react";

import { createPremiumFeatureAction } from "@/server/actions/create-premium-feature-action";
import type { ApiResponse } from "@/domain/error";
import { PremiumFeatureRegistrationForm } from "./PremiumFeatureRegistrationForm";
const PremiumFeatureRegistrationFormSection = () => {
  const [state, action, pending] = useActionState<
    ApiResponse<{ message: string }>,
    FormData
  >(createPremiumFeatureAction, null);

  useEffect(() => {
    if (state && state.success && state.data) alert(state.data.message);
  }, [state]);

  return (
    <PremiumFeatureRegistrationForm
      action={action}
      pending={pending}
      state={state}
    />
  );
};

export { PremiumFeatureRegistrationFormSection };
