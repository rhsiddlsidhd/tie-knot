import { redirect } from "next/navigation";
import { SWRConfig } from "swr";

import { verifySession } from "@/server/data/auth";
import { ADMIN_PAGE_TITLE_BY_HREF } from "@/domain/navigation";
import { ROUTES } from "@/domain/route";
import { safeParseAdminOrderListQuery } from "@/domain/schemas/admin-order-list";
import { resolveOffsetListRequest } from "@/lib/offset-list-query";
import { AdminPageHeader } from "../_components/AdminPageHeader";
import { listAdminOrders } from "@/server/data/order";
import { AdminDataTable } from "../_components/AdminDataTable";
import { ORDER_TABLE_COLUMNS } from "./_constants/table-columns";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  type AdminOrderListItem,
  type AdminOrderSortKey,
} from "@/domain/order";

const ADMIN_ORDERS_ENDPOINT = "/api/admin/orders";

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
  await verifySession("ADMIN");
  const filters = [
    {
      param: "status",
      label: "주문 상태",
      options: ORDER_STATUSES.map((status) => ({
        value: status,
        label: ORDER_STATUS_LABELS[status],
      })),
    },
  ];
  const { listKey, listSearchParams } = resolveOffsetListRequest(
    ADMIN_ORDERS_ENDPOINT,
    await searchParams,
    { columns: ORDER_TABLE_COLUMNS, filters },
  );
  const orderListQueryResult = safeParseAdminOrderListQuery(listSearchParams);
  if (!orderListQueryResult.success) redirect(ROUTES.admin.orders);
  const orderList = await listAdminOrders(orderListQueryResult.data);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.orders]}
        description="주문 목록과 상태를 확인합니다."
      />
      <SWRConfig value={{ fallback: { [listKey]: orderList } }}>
        <AdminDataTable<AdminOrderListItem, AdminOrderSortKey>
          endpoint={ADMIN_ORDERS_ENDPOINT}
          columns={ORDER_TABLE_COLUMNS}
          filters={filters}
          searchField={{
            label: "주문번호 완전 일치 검색",
            placeholder: "주문번호 전체를 입력하세요.",
          }}
        />
      </SWRConfig>
    </div>
  );
};

export default Page;
