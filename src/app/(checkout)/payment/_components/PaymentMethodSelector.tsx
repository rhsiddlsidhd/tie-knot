import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/ui/components/ui/card";
import type { PayMethod } from "@/domain/payment";
import {
  ArrowRightLeft,
  CreditCard,
  Landmark,
  Phone,
  Gift,
  Wallet,
} from "lucide-react";
import React from "react";
import { FieldError } from "@/ui/components/ui/field";
import type { RadioFieldOption } from "@/ui/components/molecules/RadioField";
import { RadioField } from "@/ui/components/molecules/RadioField";

const PAYMENT_METHODS: RadioFieldOption<PayMethod>[] = [
  {
    id: "card",
    value: "CARD",
    title: "신용/체크카드",
    icon: CreditCard,
    description: "모든 카드 사용 가능",
  },
  {
    id: "virtualAccount",
    value: "VIRTUAL_ACCOUNT",
    title: "가상계좌",
    icon: Landmark,
    description: "입금 전용 계좌 발급",
  },
  {
    id: "transfer",
    value: "TRANSFER",
    title: "실시간 계좌이체",
    icon: ArrowRightLeft,
    description: "은행 계좌 바로 이체",
  },
  {
    id: "mobile",
    value: "MOBILE",
    title: "휴대폰",
    icon: Phone,
    description: "휴대폰 소액결제",
  },
  {
    id: "easyPay",
    value: "EASY_PAY",
    title: "간편결제",
    icon: Wallet,
    description: "카카오페이·네이버페이 등",
  },
  {
    id: "giftCertificate",
    value: "GIFT_CERTIFICATE",
    title: "상품권",
    icon: Gift,
    description: "문화상품권 등 모바일 상품권",
  },
];

const PaymentMethodSelector = ({
  step,
  error,
}: {
  step: number;
  // 폼에서 해당 필드의 검증 오류가 없으면 undefined를 전달한다.
  error?: string | undefined;
}) => {
  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span className="bg-primary/10 text-primary flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold">
            {step}
          </span>
          결제 수단
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <RadioField
          options={PAYMENT_METHODS}
          id="PaymentMethod"
          name="payMethod"
          defaultValue="CARD"
        />
        {/* 제목이 아니라 선택지에 딸린 오류라 CardTitle 밖, 목록 아래에 둔다. */}
        <FieldError>{error}</FieldError>
      </CardContent>
    </Card>
  );
};

export { PaymentMethodSelector };
