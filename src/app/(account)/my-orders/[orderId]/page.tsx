export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import { getOwnedOrderDetail } from "@/server/data/order";
import { verifySession } from "@/server/data/auth";
import { AppError } from "@/domain/error";
import { formatDateTime } from "./_utils/format-date-time";
import { Badge } from "@/ui/components/ui/badge";

import { LinkButton } from "@/ui/components/atoms/LinkButton";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/ui/components/ui/card";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { ChevronLeft } from "lucide-react";
import { ROUTES } from "@/domain/route";

import { resolveOrderStatusLabel } from "../_utils/orderStatusLabel";
import { OrderPaymentCard } from "./_components/OrderPaymentCard";

const Page = async ({ params }: { params: Promise<{ orderId: string }> }) => {
  const { orderId } = await params;
  const session = await verifySession();

  // 없는 주문과 남의 주문은 사용자 입장에서 같은 결과여야 한다(소유 여부를 404로도
  // 알려주지 않는다) — 그 외 예외는 에러 경계로 그대로 올린다.
  const detail = await getOwnedOrderDetail(orderId, session.userId).catch(
    (error) => {
      if (
        error instanceof AppError &&
        (error.category === "NOT_FOUND" || error.category === "FORBIDDEN")
      ) {
        notFound();
      }
      throw error;
    },
  );

  const { order, payment } = detail;
  const product = order.product;
  const optionsTotal = product.selectedFeatures.reduce(
    (sum, feature) => sum + feature.price,
    0,
  );

  // 실제로 도달한 이벤트만 넣는다 — 아직 안 일어난 단계는 아예 표시하지 않으므로
  // (미래 예정 단계를 회색 점으로 미리 보여주는 UI가 아니다), 여기 들어온 항목은
  // 전부 "완료됨" 취급해 점을 항상 primary로 채운다.
  const timelineEvents = [
    { label: "주문 생성", value: formatDateTime(order.createdAt) },
    order.confirmedAt && {
      label: "결제 완료",
      value: formatDateTime(order.confirmedAt),
    },
    order.mobileInvitationStatus === "published" && {
      label: "청첩장 발행",
      value: "완료",
    },
    order.cancelledAt && {
      label: "주문 취소",
      value: `${formatDateTime(order.cancelledAt)}${order.cancelReason ? ` · ${order.cancelReason}` : ""}`,
    },
  ].filter((event): event is { label: string; value: string } =>
    Boolean(event),
  );

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-2">
        <LinkButton
          variant="ghost"
          size="sm"
          className="-ml-2"
          href={ROUTES.myOrders.root}
        >
          <ChevronLeft className="mr-1 h-4 w-4" />
          주문 목록
        </LinkButton>
        <TypographyH1 className="text-left text-3xl font-bold">
          주문 상세
        </TypographyH1>
        <div className="flex items-center gap-3">
          <Badge>
            {resolveOrderStatusLabel(order.orderStatus, product.category)}
          </Badge>
          <TypographyMuted>{order.merchantUid}</TypographyMuted>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">구매 옵션 내역</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between">
            <span>
              {product.title} × {product.quantity}
            </span>
            <span>
              {(
                product.pricing.discountedPrice * product.quantity
              ).toLocaleString()}
              원
            </span>
          </div>
          {product.selectedFeatures.map((feature) => (
            <div
              key={feature.featureId}
              className="text-muted-foreground flex justify-between text-sm"
            >
              <span>{feature.label}</span>
              <span>{feature.price.toLocaleString()}원</span>
            </div>
          ))}
          {product.selectedFeatures.length > 0 && (
            <div className="text-muted-foreground flex justify-between text-sm">
              <span>옵션 합계</span>
              <span>{optionsTotal.toLocaleString()}원</span>
            </div>
          )}
          <div className="flex justify-between border-t pt-2 font-semibold">
            <span>최종 결제금액</span>
            <span>{order.finalPrice.toLocaleString()}원</span>
          </div>
        </CardContent>
      </Card>

      <OrderPaymentCard order={order} payment={payment} />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">구매자 정보</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between">
            <span>이름</span>
            <span>{order.buyerName}</span>
          </div>
          <div className="flex justify-between">
            <span>이메일</span>
            <span>{order.buyerEmail}</span>
          </div>
          <div className="flex justify-between">
            <span>연락처</span>
            <span>{order.buyerPhone}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">상태 이력</CardTitle>
        </CardHeader>
        <CardContent>
          {timelineEvents.map((event, index) => (
            <div key={event.label} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span className="bg-primary mt-1 h-2.5 w-2.5 shrink-0 rounded-full" />
                {index < timelineEvents.length - 1 && (
                  <span className="bg-border my-1 w-px flex-1" />
                )}
              </div>
              <div
                className={`flex flex-1 justify-between ${
                  index < timelineEvents.length - 1 ? "pb-4" : ""
                }`}
              >
                <span>{event.label}</span>
                <span className="text-muted-foreground text-sm">
                  {event.value}
                </span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

export default Page;
