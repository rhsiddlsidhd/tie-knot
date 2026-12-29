"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { completePaymentAction } from "@/server/actions/complete-payment-action";
import { ROUTES } from "@/domain/route";
import { useAppStoreApi } from "@/client/stores/useAppStoreApi";
import { PaymentVerificationStatus } from "./PaymentVerificationStatus";

interface PaymentResultProps {
  paymentId?: string;
}

const PaymentResult = ({ paymentId }: PaymentResultProps) => {
  const router = useRouter();
  const storeApi = useAppStoreApi();
  const started = useRef(false);
  const isOnScreen = useRef(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    paymentId ? null : "결제 정보가 올바르지 않습니다.",
  );

  // 개발 모드는 effect를 두 번 실행한다. 아래 effect는 두 번째 실행을 바로 끝내므로, 그
  // 정리 함수에서 끄면 다시 켜지지 않아 정상 결제도 완료 화면으로 가지 못한다.
  useEffect(() => {
    isOnScreen.current = true;
    return () => {
      isOnScreen.current = false;
    };
  }, []);

  useEffect(() => {
    if (!paymentId || started.current) return;
    started.current = true;

    const { order, resumePayment } = storeApi.getState();

    const showFailure = (message: string) => {
      if (isOnScreen.current) {
        setErrorMessage(message);
        return;
      }
      toast.error("결제를 확인하지 못했습니다. 주문 목록에서 확인해 주세요.");
    };

    // transition으로 실행하지 않는다. React는 비동기 transition이 끝날 때까지 다른
    // transition인 화면 이동을 반영하지 않는다.
    const confirmPayment = async () => {
      try {
        const result = await completePaymentAction(paymentId);

        if (result.success === false) {
          showFailure(result.error.message);
          return;
        }

        if (result.data.status !== "PAID") {
          showFailure("결제 검증에 실패했습니다. 고객센터에 문의해주세요.");
          return;
        }

        // 확인하는 동안 다른 상품을 골랐으면 그 주문을 건드리지 않는다.
        const store = storeApi.getState();
        const isOrderUnchanged =
          store.order === order && store.resumePayment === resumePayment;
        if (isOrderUnchanged) {
          store.setPaymentStatus("PAID");
          store.clearOrder();
        }

        // 완료 화면을 불러오는 동안 다른 화면으로 갈 수 있어 항상 알린다.
        toast.success("결제가 완료되었습니다!");

        // 같은 주문의 결제 화면에 있으면 다시 결제하지 않도록 완료 화면으로 보낸다.
        const isOnSameCheckout =
          isOrderUnchanged && location.pathname === ROUTES.payment.root;
        if (isOnScreen.current || isOnSameCheckout) {
          router.replace(
            `${ROUTES.payment.success}?orderId=${encodeURIComponent(paymentId)}`,
          );
        }
      } catch (error) {
        console.error("Payment completion error:", error);
        showFailure("결제 처리 중 오류가 발생했습니다.");
      }
    };

    void confirmPayment();
  }, [paymentId, router, storeApi]);

  return <PaymentVerificationStatus errorMessage={errorMessage} />;
};

export { PaymentResult };
