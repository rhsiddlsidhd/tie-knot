import type { OrderStatus } from "@/domain/order";
import type { ProductType } from "@/domain/product-type";

const ORDER_STATUS_LABELS_BY_PRODUCT_TYPE: Record<
  ProductType,
  Record<OrderStatus, string>
> = {
  physical: {
    PENDING: "주문대기",
    CONFIRMED: "배송준비중",
    COMPLETED: "배송완료",
    CANCELLED: "취소",
  },
  digital: {
    PENDING: "주문대기",
    CONFIRMED: "정보입력 대기",
    COMPLETED: "발행완료",
    CANCELLED: "취소",
  },
};

const resolveOrderStatusLabel = (
  status: OrderStatus,
  productType: ProductType,
): string => ORDER_STATUS_LABELS_BY_PRODUCT_TYPE[productType][status];

export { resolveOrderStatusLabel };
