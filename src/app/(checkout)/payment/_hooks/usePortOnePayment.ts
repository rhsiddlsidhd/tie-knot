"use client";

import {
  getPortOneStoreId,
  getPortOneChannelKey,
} from "@/client/integrations/portone/public-config";
import { useCallback, useEffect, useRef } from "react";
import { requestPayment } from "@/client/integrations/portone/request-payment";
import { ROUTES } from "@/domain/route";
import { type PayStatus } from "@/domain/payment";
import type { CreateOrderResult } from "@/domain/checkout";
import { completePaymentAction } from "@/server/actions/complete-payment-action";
import { useAppStoreApi } from "@/client/stores/useAppStoreApi";
import { useOrderStore } from "@/client/stores/useOrderStore";
import { toast } from "sonner";

// 결제 확인이 끝난 시점의 상황이다.
interface PaymentContext {
  // 결제를 시작한 화면에 남아 있는지
  isOnScreen: boolean;
  // 결제를 시작할 때의 주문이 스토어에 그대로 있는지
  isOrderUnchanged: boolean;
}

interface UsePortOnePaymentOptions {
  onSuccess: (merchantUid: string, context: PaymentContext) => void;
  onError?: (message: string) => void;
}

const usePortOnePayment = ({
  onSuccess,
  onError,
}: UsePortOnePaymentOptions) => {
  // 결제가 끝나기 전에 화면을 벗어났다 돌아와도 진행 상태가 이어지도록 로컬 state가
  // 아니라 주문 스토어에 둔다.
  const paymentStatus = useOrderStore((state) => state.paymentStatus);
  const setPaymentStatus = useOrderStore((state) => state.setPaymentStatus);

  const storeApi = useAppStoreApi();
  const isOnScreen = useRef(false);

  useEffect(() => {
    isOnScreen.current = true;
    return () => {
      isOnScreen.current = false;
    };
  }, []);

  const triggerPayment = useCallback(
    async (orderData: CreateOrderResult) => {
      const { order, resumePayment } = storeApi.getState();
      let isConfirming = false;

      const checkOrderUnchanged = () => {
        const store = storeApi.getState();
        return store.order === order && store.resumePayment === resumePayment;
      };

      const fail = (message: string, status: PayStatus = "FAILED") => {
        // 결제창이 끝난 뒤에는 승인됐을 수 있어, 화면을 떠난 사용자에게 확인할 곳을 알린다.
        const notice =
          isConfirming && !isOnScreen.current
            ? "결제를 확인하지 못했습니다. 주문 목록에서 확인해 주세요."
            : message;
        // 확인하는 동안 다른 상품을 골랐으면 그 주문의 결제 상태를 바꾸지 않는다.
        if (checkOrderUnchanged()) setPaymentStatus(status);
        toast.error(notice);
        onError?.(notice);
      };

      const storeId = getPortOneStoreId();
      const channelKey = getPortOneChannelKey();
      if (!storeId || !channelKey) {
        fail("결제 설정이 올바르지 않습니다.");
        return;
      }

      const {
        merchantUid,
        finalPrice,
        payMethod,
        buyerName,
        buyerEmail,
        buyerPhone,
        title,
        productType,
        userId,
        productId,
      } = orderData;

      setPaymentStatus("PENDING");

      try {
        const payment = await requestPayment({
          storeId,
          channelKey,
          paymentId: merchantUid,
          redirectUrl: `${location.origin}${ROUTES.payment.result}`,
          orderName: title,
          totalAmount: finalPrice,
          currency: "CURRENCY_KRW",
          payMethod,
          productType: productType === "digital" ? "DIGITAL" : "REAL",
          virtualAccount:
            payMethod === "VIRTUAL_ACCOUNT"
              ? { accountExpiry: { validHours: 24 } }
              : undefined,
          easyPay:
            payMethod === "EASY_PAY"
              ? { easyPayProvider: "KAKAOPAY" }
              : undefined,
          customer: {
            customerId: userId,
            fullName: buyerName,
            phoneNumber: buyerPhone,
            email: buyerEmail,
          },
          customData: { productId },
        });

        if (payment?.code !== undefined) {
          fail(`결제에 실패했습니다: ${payment.message}`);
          return;
        }

        if (!payment?.paymentId) {
          fail("결제 정보가 올바르지 않습니다.");
          return;
        }

        isConfirming = true;
        const result = await completePaymentAction(payment.paymentId);

        if (result.success === false) {
          fail(result.error.message);
          return;
        }

        if (result.data.status !== "PAID") {
          fail(
            "결제 검증에 실패했습니다. 고객센터에 문의해주세요.",
            result.data.status,
          );
          return;
        }

        const isOrderUnchanged = checkOrderUnchanged();
        if (isOrderUnchanged) setPaymentStatus("PAID");
        onSuccess(merchantUid, {
          isOnScreen: isOnScreen.current,
          isOrderUnchanged,
        });
      } catch (error) {
        console.error("Payment error:", error);
        fail("결제 중 오류가 발생했습니다.");
      }
    },
    [onSuccess, onError, setPaymentStatus, storeApi],
  );

  return { paymentStatus, triggerPayment };
};

export { usePortOnePayment, type PaymentContext };
