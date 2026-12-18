export const dynamic = "force-dynamic";

import { verifySession } from "@/services/auth";
import { NAVIGATION_LABEL_BY_HREF } from "@/core/domain/navigation";
import { ROUTES } from "@/core/domain/routes";
import { ListPage } from "@/ui/components/templates/ListPage";
import { AdminOrdersTable } from "./_components/AdminOrdersTable";

const OrdersPage = async () => {
  await verifySession("ADMIN");

  return (
    <ListPage
      title={NAVIGATION_LABEL_BY_HREF[ROUTES.admin.orders]}
      description="주문 상태를 확인하고 관리합니다."
    >
      <AdminOrdersTable />
    </ListPage>
  );
};

export default OrdersPage;
