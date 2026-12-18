"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";

import type { PremiumFeature } from "@/domain/premium-feature";
import { updatePremiumFeature } from "@/server/actions/update-premium-feature";
import type { ApiResponse } from "@/domain/error";
import { hasFieldErrors } from "@/domain/error";
import { PremiumFeatureDialog } from "./PremiumFeatureDialog";
const PremiumFeatureDialogSection = ({
  premiumFeature,
  onRefreshed,
}: {
  premiumFeature: PremiumFeature;
  onRefreshed: () => void;
}) => {
  const [state, action, pending] = useActionState<
    ApiResponse<{ message: string }>,
    FormData
  >(updatePremiumFeature, null);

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
    <PremiumFeatureDialog
      premiumFeature={premiumFeature}
      action={action}
      pending={pending}
      state={state}
    />
  );
};

export { PremiumFeatureDialogSection };
