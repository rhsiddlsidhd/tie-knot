export const dynamic = "force-dynamic";

import { verifySession } from "@/services/auth";
import { ListPage } from "@/ui/components/templates/ListPage";
import { AdminOrdersTable } from "./_components/AdminOrdersTable";

const OrdersPage = async () => {
  await verifySession("ADMIN");

  return (
    <ListPage title="주문 관리">
      <AdminOrdersTable />
    </ListPage>
  );
};

export default OrdersPage;
