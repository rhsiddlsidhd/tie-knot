import { ORDER_STATUS_LABELS } from "@/domain/order";
import type { OrderJson, OrderStatus } from "@/domain/order";
import { MOBILE_WEDDING_INVITATION_SUB_CATEGORY } from "@/domain/product-category";

const PHYSICAL_ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "주문대기",
  CONFIRMED: "배송준비중",
  COMPLETED: "배송완료",
  CANCELLED: "취소",
};

const MOBILE_INVITATION_ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "주문대기",
  CONFIRMED: "정보입력 대기",
  COMPLETED: "발행완료",
  CANCELLED: "취소",
};

const resolveOrderStatusLabel = (
  status: OrderStatus,
  {
    productType,
    subCategory,
  }: Pick<OrderJson["product"], "productType" | "subCategory">,
): string => {
  if (subCategory === MOBILE_WEDDING_INVITATION_SUB_CATEGORY) {
    return MOBILE_INVITATION_ORDER_STATUS_LABELS[status];
  }
  if (productType === "physical") return PHYSICAL_ORDER_STATUS_LABELS[status];
  return ORDER_STATUS_LABELS[status];
};

export { resolveOrderStatusLabel };
