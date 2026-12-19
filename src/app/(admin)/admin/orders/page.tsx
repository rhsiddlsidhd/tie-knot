export const dynamic = "force-dynamic";

import { verifySession } from "@/server/data/auth";
import { ADMIN_PAGE_TITLE_BY_HREF } from "@/domain/navigation";
import { ROUTES } from "@/domain/route";
import { ListPage } from "@/ui/components/templates/ListPage";
import { AdminOrdersTable } from "./_components/AdminOrdersTable";

const OrdersPage = async () => {
  await verifySession("ADMIN");

  return (
    <ListPage
      title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.orders]}
      description="주문 상태를 확인하고 관리합니다."
    >
      <AdminOrdersTable />
    </ListPage>
  );
};

export default OrdersPage;
