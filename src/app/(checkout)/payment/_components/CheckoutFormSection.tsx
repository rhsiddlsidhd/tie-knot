"use client";

import { useActionState, useEffect, useState } from "react";

import { createOrderAction } from "@/server/actions/create-order-action";
import type { CheckoutItem } from "@/domain/checkout";
import { useCheckoutPayment } from "../_hooks/useCheckoutPayment";
import { useCheckoutForm } from "../_hooks/useCheckoutForm";
import { CheckoutForm } from "./CheckoutForm";

const CheckoutFormSection = ({ order }: { order: CheckoutItem }) => {
  const [state, action, pending] = useActionState(createOrderAction, null);
  const [agreed, setAgreed] = useState(false);
  const { paymentStatus, triggerPayment, errorMessage, setErrorMessage } =
    useCheckoutPayment();

  const { errors, shippingErrors, requiresShipping, handleSubmit } =
    useCheckoutForm({ order, action });

  const [prevActionState, setPrevActionState] = useState(state);
  if (state !== prevActionState) {
    setPrevActionState(state);
    setErrorMessage(
      state && state.success === false ? state.error.message : null,
    );
  }

  useEffect(() => {
    if (state && state.success !== false) {
      triggerPayment(state.data);
    }
  }, [state, triggerPayment]);

  // 결제 실패 후 재시도 시 기존 주문(merchantUid)으로 재결제 — DB 주문 중복 생성 방지
  const handleFormSubmit = (e: React.FormEvent) => {
    if (state?.success) {
      e.preventDefault();
      setErrorMessage(null);
      triggerPayment(state.data);
      return;
    }
    handleSubmit(e);
  };

  return (
    <CheckoutForm
      paymentStatus={paymentStatus}
      agreed={agreed}
      onAgreedChange={setAgreed}
      errorMessage={errorMessage}
      errors={errors}
      requiresShipping={requiresShipping}
      shippingErrors={shippingErrors}
      pending={pending}
      onSubmit={handleFormSubmit}
    />
  );
};

export { CheckoutFormSection };
