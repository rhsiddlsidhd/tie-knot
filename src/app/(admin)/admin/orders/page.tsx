import { verifySession } from "@/server/data/auth";
import { ADMIN_PAGE_TITLE_BY_HREF } from "@/domain/navigation";
import { ROUTES } from "@/domain/route";
import { safeParseAdminOrderListQuery } from "@/domain/schemas/admin-order-list";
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
import { resolveOffsetListRequest } from "@/lib/offset-list-query";
import { SWRConfig, type SWRConfigValue } from "swr";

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
  const { initialKey, listSearchParams } = resolveOffsetListRequest(
    ADMIN_ORDERS_ENDPOINT,
    await searchParams,
    { columns: ORDER_TABLE_COLUMNS, filters },
  );
  const listInput = safeParseAdminOrderListQuery(listSearchParams);
  // 검증에 실패한 쿼리는 cacheData 없이 넘겨 클라이언트 조회의 인라인 오류로 보여준다.
  // 목록 조회 실패는 그대로 던져 error.tsx가 처리한다.
  const swrConfig: SWRConfigValue = listInput.success
    ? { cacheData: { [initialKey]: await listAdminOrders(listInput.data) } }
    : {};

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.orders]}
        description="주문 목록과 상태를 확인합니다."
      />
      <SWRConfig value={swrConfig}>
        <AdminDataTable<AdminOrderListItem, AdminOrderSortKey>
          endpoint={ADMIN_ORDERS_ENDPOINT}
          rowKey="merchantUid"
          columns={ORDER_TABLE_COLUMNS}
          emptyMessage="주문이 없습니다"
          filters={filters}
          search={{
            label: "주문번호 완전 일치 검색",
            placeholder: "주문번호 전체를 입력하세요.",
          }}
        />
      </SWRConfig>
    </div>
  );
};

export default Page;
