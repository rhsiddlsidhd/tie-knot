"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useOrderStore } from "@/client/stores/useOrderStore";
import type { ResumePayment } from "@/domain/checkout";
import { ROUTES } from "@/domain/route";
import { Spinner } from "@/ui/components/ui/spinner";
import { useCheckoutPayment } from "../_hooks/useCheckoutPayment";
import { CheckoutGrid } from "./CheckoutGrid";
import { OrderSummary } from "./OrderSummary";
import { RetryPaymentCard } from "./RetryPaymentCard";

// PaymentButton이 PG 조회 결과 진짜 미결제로 판정한 기존 주문 — 새 주문(createOrderAction)
// 대신 같은 merchantUid로 재결제한다(GH #78). 이미 저장된 주문이라 상품 ID 없이 열리고
// 수량과 옵션을 다시 확인하지 않는다.
const RetryCheckout = () => {
  const router = useRouter();
  const hasHydrated = useOrderStore((state) => state._hasHydrated);
  const storedPayment = useOrderStore((state) => state.resumePayment);
  const { paymentStatus, triggerPayment, errorMessage } = useCheckoutPayment();

  // ProductCheckout과 같은 이유로 화면을 열 때 읽은 주문을 계속 쓴다.
  const [initialPayment, setInitialPayment] = useState<ResumePayment | null>(
    null,
  );
  const resumePayment = initialPayment ?? (hasHydrated ? storedPayment : null);
  if (resumePayment !== initialPayment) setInitialPayment(resumePayment);

  const isPaymentMissing = hasHydrated && !resumePayment;

  useEffect(() => {
    if (!isPaymentMissing) return;
    toast.error("주문 정보가 없습니다. 홈으로 이동합니다.");
    router.replace(ROUTES.home);
  }, [isPaymentMissing, router]);

  if (!resumePayment) {
    return (
      <div className="flex min-h-100 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <CheckoutGrid summary={<OrderSummary order={resumePayment} />}>
      <RetryPaymentCard
        order={resumePayment}
        paymentStatus={paymentStatus}
        errorMessage={errorMessage}
        onConfirm={() => triggerPayment(resumePayment)}
      />
    </CheckoutGrid>
  );
};

export { RetryCheckout };
