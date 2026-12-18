"use client";

import { Badge } from "@/ui/components/ui/badge";
import { TableCell, TableRow } from "@/ui/components/ui/table";
import { FilterSelect } from "@/ui/components/molecules/FilterSelect";
import { DataTable } from "@/ui/components/organisms/DataTable";
import { useOffsetList } from "@/ui/hooks/useOffsetList";
import type {
  AdminOrderListItem,
  AdminOrderSortKey,
} from "@/core/domain/order";
import {
  ADMIN_ORDER_SORT_KEYS,
  ORDER_STATUS_BADGE_VARIANTS,
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
} from "@/core/domain/order";
import { formatKstDate } from "@/core/utils/date";
import { STATUS_FILTER_OPTIONS } from "../_constants/filterOptions";
import { ORDER_TABLE_COLUMNS } from "../_constants/tableColumns";

const AdminOrdersTable = () => {
  const table = useOffsetList<
    AdminOrderListItem,
    AdminOrderSortKey,
    { status: typeof ORDER_STATUSES }
  >({
    endpoint: "/api/admin/orders",
    sortKeys: ADMIN_ORDER_SORT_KEYS,
    params: { status: ORDER_STATUSES },
  });

  return (
    <DataTable
      list={table}
      columns={ORDER_TABLE_COLUMNS}
      filters={
        <FilterSelect
          ariaLabel="주문 상태 필터"
          allOptionLabel="전체 상태"
          options={STATUS_FILTER_OPTIONS}
          value={table.params.status}
          onValueChange={(value) => table.setParam("status", value)}
        />
      }
      search={{
        label: "주문 검색",
        placeholder: "주문번호, 고객명, 이메일, 전화번호",
      }}
      emptyDescription="주문이 없습니다"
      isFiltered={table.params.status !== null}
      renderRow={(order) => (
        <TableRow key={order.id}>
          <TableCell>{order.merchantUid}</TableCell>
          <TableCell>{order.buyerName}</TableCell>
          <TableCell>{order.productTitle}</TableCell>
          <TableCell>
            <Badge variant={ORDER_STATUS_BADGE_VARIANTS[order.orderStatus]}>
              {ORDER_STATUS_LABELS[order.orderStatus]}
            </Badge>
          </TableCell>
          <TableCell className="font-semibold">
            {order.finalPrice.toLocaleString()}원
          </TableCell>
          <TableCell>{formatKstDate(order.createdAt)}</TableCell>
        </TableRow>
      )}
    />
  );
};

export { AdminOrdersTable };
