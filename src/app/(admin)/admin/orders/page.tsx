import { verifySession } from "@/server/data/auth";
import { ADMIN_PAGE_TITLE_BY_HREF } from "@/domain/navigation";
import { ROUTES } from "@/domain/route";
import { AdminPageHeader } from "../_components/AdminPageHeader";
import { listAdminOrders } from "@/server/data/order";
import { AdminDataTable } from "../_components/AdminDataTable";
import { ORDER_TABLE_COLUMNS } from "./_constants/tableColumns";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  type AdminOrderListItem,
  type AdminOrderSortKey,
} from "@/domain/order";

const ADMIN_ORDERS_ENDPOINT = "/api/admin/orders";

const Page = async () => {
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
  const orderList = await listAdminOrders({});

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.orders]}
        description="주문 목록과 상태를 확인합니다."
      />
      <AdminDataTable<AdminOrderListItem, AdminOrderSortKey>
        endpoint={ADMIN_ORDERS_ENDPOINT}
        initialPage={orderList}
        rowKey="merchantUid"
        columns={ORDER_TABLE_COLUMNS}
        emptyMessage="주문이 없습니다"
        filters={filters}
        search={{
          label: "주문번호 완전 일치 검색",
          placeholder: "주문번호 전체를 입력하세요.",
        }}
      />
    </div>
  );
};

export default Page;
