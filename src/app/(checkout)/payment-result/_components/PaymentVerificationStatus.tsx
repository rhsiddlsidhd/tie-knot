import { X } from "lucide-react";
import { ROUTES } from "@/domain/route";
import { LinkButton } from "@/ui/components/atoms/LinkButton";

import { Spinner } from "@/ui/components/ui/spinner";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";

interface PaymentVerificationStatusProps {
  errorMessage: string | null;
}

const PaymentVerificationStatus = ({
  errorMessage,
}: PaymentVerificationStatusProps) => {
  return errorMessage ? (
    <>
      <div className="bg-destructive flex h-16 w-16 items-center justify-center rounded-full">
        <X className="text-destructive-foreground h-8 w-8" strokeWidth={3} />
      </div>
      <TypographyH1 className="text-2xl">결제 확인에 실패했습니다</TypographyH1>
      <TypographyMuted>{errorMessage}</TypographyMuted>
      {/* PG 승인이 끝났을 수 있어 중복 결제를 막기 위해 주문 내역으로만 안내한다. */}
      <LinkButton href={ROUTES.myOrders.root}>주문 내역 확인</LinkButton>
    </>
  ) : (
    <>
      <Spinner />
      <TypographyH1 className="text-2xl">결제를 확인하고 있습니다</TypographyH1>
      <TypographyMuted>
        페이지를 닫지 말고 잠시만 기다려 주세요.
      </TypographyMuted>
    </>
  );
};

export { PaymentVerificationStatus };
