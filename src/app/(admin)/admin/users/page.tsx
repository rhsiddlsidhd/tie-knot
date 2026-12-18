export const dynamic = "force-dynamic";

import { verifySession } from "@/services/auth";
import { AdminUsersTable } from "./_components/AdminUsersTable";

const UsersPage = async () => {
  await verifySession("ADMIN");

  return <AdminUsersTable />;
};

export default UsersPage;
