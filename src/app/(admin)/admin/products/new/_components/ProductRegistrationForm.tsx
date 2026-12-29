"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { createProductAction } from "@/server/actions/create-product-action";
import type { PremiumFeature } from "@/domain/premium-feature";
import { ProductRegistrationFormView } from "./ProductRegistrationFormView";
import { ROUTES } from "@/domain/route";
import { clearListCache } from "../../../_utils/clear-list-cache";
import { ADMIN_PRODUCTS_ENDPOINT } from "../../_constants/admin-products-endpoint";

const ProductRegistrationForm = ({
  premiumFeatures,
}: {
  premiumFeatures: PremiumFeature[];
}) => {
  const router = useRouter();
  const [state, action, pending] = useActionState(createProductAction, null);

  // "등록 후 계속 작성" 버튼으로 제출됐는지 기록한다 — true면 성공해도 목록으로
  // 이동하지 않고 폼에 남는다(초기화는 순수 컴포넌트가 스스로 처리한다).
  const continueRegistrationRef = useRef(false);

  useEffect(() => {
    if (!state) return;
    if (state.success) {
      toast.success(state.data.message);
      clearListCache(ADMIN_PRODUCTS_ENDPOINT);
      if (!continueRegistrationRef.current) {
        router.push(ROUTES.admin.products.root);
      }
    }
  }, [state, router]);

  return (
    <ProductRegistrationFormView
      premiumFeatures={premiumFeatures}
      action={action}
      pending={pending}
      state={state}
      onCancel={() => router.push(ROUTES.admin.products.root)}
      onSubmitIntentChange={(continueRegistration) => {
        continueRegistrationRef.current = continueRegistration;
      }}
    />
  );
};

export { ProductRegistrationForm };
