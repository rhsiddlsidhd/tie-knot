import { formatDateTime } from "../_utils/format-date-time";
import { Button } from "@/ui/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/ui/components/ui/card";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import type { OrderDetail } from "@/domain/order";
import type { PayStatus } from "@/domain/payment";
import { PAY_METHOD_LABEL } from "../../_constants/labels";

const PAY_STATUS_LABELS = {
  PENDING: "입금대기",
  PAID: "결제완료",
  FAILED: "결제실패",
  CANCELLED: "결제취소",
  PARTIAL_CANCELLED: "부분취소",
  REFUNDED: "환불완료",
} satisfies Record<PayStatus, string>;

const OrderPaymentCard = ({ order, payment }: OrderDetail) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">결제 내역</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex justify-between">
          <span>결제 수단</span>
          <span>{PAY_METHOD_LABEL[order.payMethod]}</span>
        </div>
        {payment ? (
          <>
            <div className="flex justify-between">
              <span>결제 상태</span>
              <span>{PAY_STATUS_LABELS[payment.status]}</span>
            </div>
            <div className="flex justify-between">
              <span>결제 요청금액</span>
              <span>{payment.requestAmount.toLocaleString()}원</span>
            </div>
            {payment.paidAmount !== undefined && (
              <div className="flex justify-between">
                <span>결제 금액</span>
                <span>{payment.paidAmount.toLocaleString()}원</span>
              </div>
            )}
            {payment.paidAt && (
              <div className="flex justify-between">
                <span>결제 일시</span>
                <span>{formatDateTime(payment.paidAt)}</span>
              </div>
            )}
            {payment.virtualAccount && (
              <div className="flex justify-between">
                <span>입금 계좌</span>
                <span>
                  {payment.virtualAccount.bank ?? ""}{" "}
                  {payment.virtualAccount.accountNumber}
                </span>
              </div>
            )}
            {payment.cancelledAt && (
              <div className="flex justify-between">
                <span>결제 취소</span>
                <span>
                  {formatDateTime(payment.cancelledAt)}
                  {payment.cancelAmount !== undefined &&
                    ` · ${payment.cancelAmount.toLocaleString()}원`}
                </span>
              </div>
            )}
            {payment.failReason && (
              <div className="flex justify-between">
                <span>실패 사유</span>
                <span>{payment.failReason}</span>
              </div>
            )}
            {payment.receiptUrl && (
              <Button variant="outline" size="sm" asChild>
                <a href={payment.receiptUrl} target="_blank" rel="noreferrer">
                  영수증 보기
                </a>
              </Button>
            )}
          </>
        ) : (
          <TypographyMuted>
            아직 결제가 진행되지 않은 주문입니다.
          </TypographyMuted>
        )}
      </CardContent>
    </Card>
  );
};

export { OrderPaymentCard };
