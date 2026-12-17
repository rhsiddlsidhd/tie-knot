export const dynamic = "force-dynamic";

import { verifySession } from "@/services/auth";
import { ListPage } from "@/ui/components/templates/ListPage";
import { AdminUsersTable } from "./_components/AdminUsersTable";

const UsersPage = async () => {
  await verifySession("ADMIN");

  return (
    <ListPage title="사용자 관리">
      <AdminUsersTable />
    </ListPage>
  );
};

export default UsersPage;
