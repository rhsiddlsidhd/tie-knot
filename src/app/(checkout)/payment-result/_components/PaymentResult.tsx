"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { completePaymentAction } from "@/server/actions/complete-payment-action";
import { ROUTES } from "@/domain/route";
import { useOrderStore } from "@/client/stores/useOrderStore";
import { PaymentVerificationStatus } from "./PaymentVerificationStatus";

interface PaymentResultProps {
  paymentId?: string;
}

const PaymentResult = ({ paymentId }: PaymentResultProps) => {
  const router = useRouter();
  const clearOrder = useOrderStore((state) => state.clearOrder);
  const setPaymentStatus = useOrderStore((state) => state.setPaymentStatus);
  const started = useRef(false);
  const [, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(
    paymentId ? null : "결제 정보가 올바르지 않습니다.",
  );

  useEffect(() => {
    if (!paymentId || started.current) return;
    started.current = true;

    startTransition(async () => {
      try {
        const result = await completePaymentAction(paymentId);

        if (result.success === false) {
          setErrorMessage(result.error.message);
          return;
        }

        if (result.data.status !== "PAID") {
          setErrorMessage("결제 검증에 실패했습니다. 고객센터에 문의해주세요.");
          return;
        }

        setPaymentStatus("PAID");
        clearOrder();
        router.replace(
          `${ROUTES.payment.success}?orderId=${encodeURIComponent(paymentId)}`,
        );
      } catch (error) {
        console.error("Payment completion error:", error);
        setErrorMessage("결제 처리 중 오류가 발생했습니다.");
      }
    });
  }, [clearOrder, paymentId, router, setPaymentStatus]);

  return <PaymentVerificationStatus errorMessage={errorMessage} />;
};

export { PaymentResult };
