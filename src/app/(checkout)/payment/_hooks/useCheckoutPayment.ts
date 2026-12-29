"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useOrderStore } from "@/client/stores/useOrderStore";
import { ROUTES } from "@/domain/route";
import { usePortOnePayment, type PaymentContext } from "./usePortOnePayment";

// 새 주문의 결제와 미결제 주문의 재결제가 함께 쓰는 결제 실행, 오류, 성공 후 이동이다.
const useCheckoutPayment = () => {
  const router = useRouter();
  const clearOrder = useOrderStore((state) => state.clearOrder);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handlePaymentSuccess = useCallback(
    (merchantUid: string, { isOnScreen, isOrderUnchanged }: PaymentContext) => {
      if (isOrderUnchanged) clearOrder();
      toast.success("결제가 완료되었습니다!");

      // 화면을 떠났으면 이동하지 않는다. 같은 주문의 결제 화면으로 돌아왔을 때만 다시
      // 결제하지 않도록 완료 화면으로 보낸다.
      const isOnSameCheckout =
        isOrderUnchanged && location.pathname === ROUTES.payment.root;
      if (isOnScreen || isOnSameCheckout) {
        router.push(`${ROUTES.payment.success}?orderId=${merchantUid}`);
      }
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
