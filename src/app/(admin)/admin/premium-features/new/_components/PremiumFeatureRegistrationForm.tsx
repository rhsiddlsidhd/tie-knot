"use client";

import { useActionState, useEffect } from "react";

import { createPremiumFeatureAction } from "@/server/actions/create-premium-feature-action";
import { clearListCache } from "../../../_utils/clear-list-cache";
import { ADMIN_PREMIUM_FEATURES_ENDPOINT } from "../../_constants/admin-premium-features-endpoint";
import { PremiumFeatureRegistrationFormView } from "./PremiumFeatureRegistrationFormView";

const PremiumFeatureRegistrationForm = () => {
  const [state, action, pending] = useActionState(
    createPremiumFeatureAction,
    null,
  );

  useEffect(() => {
    if (state && state.success && state.data) {
      clearListCache(ADMIN_PREMIUM_FEATURES_ENDPOINT);
      alert(state.data.message);
    }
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
