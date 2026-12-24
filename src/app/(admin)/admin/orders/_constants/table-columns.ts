import {
  ORDER_STATUS_BADGE_VARIANTS,
  ORDER_STATUS_LABELS,
  type AdminOrderListItem,
  type AdminOrderSortKey,
} from "@/domain/order";
import type { DataTableColumn } from "@/ui/components/organisms/DataTable";

const ORDER_TABLE_COLUMNS = [
  {
    key: "merchantUid",
    label: "주문번호",
    sort: null,
    width: 240,
    cell: { type: "text" },
  },
  {
    key: "productTitle",
    label: "상품명",
    sort: null,
    width: 240,
    cell: { type: "text" },
  },
  {
    key: "orderStatus",
    label: "주문 상태",
    sort: null,
    width: 112,
    cell: {
      type: "status",
      labels: ORDER_STATUS_LABELS,
      variants: ORDER_STATUS_BADGE_VARIANTS,
    },
  },
  {
    key: "finalPrice",
    label: "결제 금액",
    sort: "finalPrice",
    width: 120,
    cell: { type: "currency" },
  },
  {
    key: "createdAt",
    label: "주문일",
    sort: "createdAt",
    width: 104,
    cell: { type: "date" },
  },
] as const satisfies readonly DataTableColumn<
  AdminOrderSortKey,
  AdminOrderListItem
>[];

export { ORDER_TABLE_COLUMNS };
