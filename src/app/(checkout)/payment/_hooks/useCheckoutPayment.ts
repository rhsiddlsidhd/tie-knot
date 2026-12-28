"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useOrderStore } from "@/client/stores/useOrderStore";
import { ROUTES } from "@/domain/route";
import { usePortOnePayment } from "./usePortOnePayment";

// 새 주문의 결제와 미결제 주문의 재결제가 함께 쓰는 결제 실행, 오류, 성공 후 이동이다.
const useCheckoutPayment = () => {
  const router = useRouter();
  const clearOrder = useOrderStore((state) => state.clearOrder);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handlePaymentSuccess = useCallback(
    (merchantUid: string) => {
      clearOrder();
      toast.success("결제가 완료되었습니다!");
      router.push(`${ROUTES.payment.success}?orderId=${merchantUid}`);
    },
    [clearOrder, router],
  );

  const { paymentStatus, triggerPayment } = usePortOnePayment({
    onSuccess: handlePaymentSuccess,
    onError: setErrorMessage,
  });

  return { paymentStatus, triggerPayment, errorMessage, setErrorMessage };
};

export { useCheckoutPayment };
