export const dynamic = "force-dynamic";

import { CheckoutFormSection } from "./_components/CheckoutFormSection";
import { OrderSummary } from "./_components/OrderSummary";
import { verifySession } from "@/server/data/auth";
import React from "react";

const page = async () => {
  await verifySession();

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      {/* 모바일: 요약이 맨 위(order-first) → 폼이 이어짐. 데스크톱(lg): 순서 원복해서
          DOM 순서 그대로(폼 왼쪽, 요약 오른쪽 사이드바) 2열 배치 — 결제 화면 구조 확정
          (feat/brand-design-tokens plan) 참고. */}
      <div className="lg:col-span-2">
        <CheckoutFormSection />
      </div>

      <div className="order-first lg:order-none lg:col-span-1">
        <OrderSummary />
      </div>
    </div>
  );
};

export default page;
