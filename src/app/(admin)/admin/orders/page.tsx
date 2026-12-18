export const dynamic = "force-dynamic";

import { verifySession } from "@/services/auth";
import { AdminOrdersTable } from "./_components/AdminOrdersTable";

const OrdersPage = async () => {
  await verifySession("ADMIN");

  return <AdminOrdersTable />;
};

export default OrdersPage;
