"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";

import type { PremiumFeature } from "@/domain/premium-feature";
import { updatePremiumFeatureAction } from "@/server/actions/update-premium-feature-action";
import type { ApiResponse } from "@/domain/error";
import { hasFieldErrors } from "@/domain/error";
import { PremiumFeatureEditForm } from "./PremiumFeatureEditForm";

const PremiumFeatureEditDialog = ({
  premiumFeature,
  onRefreshed,
}: {
  premiumFeature: PremiumFeature;
  onRefreshed: () => void;
}) => {
  const [state, action, pending] = useActionState<
    ApiResponse<{ message: string }>,
    FormData
  >(updatePremiumFeatureAction, null);

  useEffect(() => {
    if (!state) return;
    if (state.success === true) {
      toast.success(state.data.message);
      onRefreshed();
    } else {
      if (!hasFieldErrors(state.error)) {
        toast.error(state.error.message);
      }
    }
  }, [state, onRefreshed]);

  return (
    <PremiumFeatureEditForm
      premiumFeature={premiumFeature}
      action={action}
      pending={pending}
      state={state}
    />
  );
};

export { PremiumFeatureEditDialog };
