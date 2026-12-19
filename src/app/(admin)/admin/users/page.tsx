export const dynamic = "force-dynamic";

import { verifySession } from "@/server/data/auth";
import { ADMIN_PAGE_TITLE_BY_HREF } from "@/domain/navigation";
import { ROUTES } from "@/domain/route";
import { ListPage } from "@/ui/components/templates/ListPage";
import { AdminUsersTable } from "./_components/AdminUsersTable";

const UsersPage = async () => {
  await verifySession("ADMIN");

  return (
    <ListPage title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.users]}>
      <AdminUsersTable />
    </ListPage>
  );
};

export default UsersPage;
