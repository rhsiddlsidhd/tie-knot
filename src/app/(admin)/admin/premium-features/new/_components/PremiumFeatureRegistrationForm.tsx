"use client";

import { useActionState, useEffect } from "react";

import { createPremiumFeatureAction } from "@/server/actions/create-premium-feature-action";
import { PremiumFeatureRegistrationFormView } from "./PremiumFeatureRegistrationFormView";

const PremiumFeatureRegistrationForm = () => {
  const [state, action, pending] = useActionState(
    createPremiumFeatureAction,
    null,
  );

  useEffect(() => {
    if (state && state.success && state.data) alert(state.data.message);
  }, [state]);

  return (
    <PremiumFeatureRegistrationFormView
      action={action}
      pending={pending}
      state={state}
    />
  );
};

export { PremiumFeatureRegistrationForm };
