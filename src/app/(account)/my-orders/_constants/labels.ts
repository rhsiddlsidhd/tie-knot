import type { OrderStatus } from "@/domain/order";
import type { PayMethod } from "@/domain/payment";

// 상태 탭 라벨 — 한 카테고리에도 여러 종류의 상품이 섞일 수 있어 항상 중립어를 쓴다.
const ORDER_STATUS_TAB_LABELS: Record<OrderStatus, string> = {
  PENDING: "주문대기",
  CONFIRMED: "결제완료",
  COMPLETED: "완료",
  CANCELLED: "취소",
};

const PAY_METHOD_LABEL: Record<PayMethod, string> = {
  CARD: "신용카드",
  TRANSFER: "실시간 계좌이체",
  VIRTUAL_ACCOUNT: "가상계좌",
  MOBILE: "휴대폰 소액결제",
  GIFT_CERTIFICATE: "상품권",
  EASY_PAY: "간편결제",
};

export { ORDER_STATUS_TAB_LABELS, PAY_METHOD_LABEL };
