import { ORDER_STATUS_LABELS, ORDER_STATUSES } from "@/domain/order";
import type { DataTableFilter } from "@/ui/components/molecules/DataTableFilterGroup";

const ORDER_TABLE_FILTERS = [
  {
    param: "status",
    label: "주문 상태",
    options: ORDER_STATUSES.map((status) => ({
      value: status,
      label: ORDER_STATUS_LABELS[status],
    })),
  },
] as const satisfies readonly DataTableFilter[];

export { ORDER_TABLE_FILTERS };
