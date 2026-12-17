export const dynamic = "force-dynamic";

import { verifySession } from "@/services/auth";
import { AdminProductsTable } from "./_components/AdminProductsTable";

const ProductsPage = async () => {
  await verifySession("ADMIN");

  return <AdminProductsTable />;
};

export default ProductsPage;
