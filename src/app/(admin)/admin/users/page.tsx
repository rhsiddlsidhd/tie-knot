import { redirect } from "next/navigation";
import { SWRConfig } from "swr";

import { verifySession } from "@/server/data/auth";
import { ADMIN_PAGE_TITLE_BY_HREF } from "@/domain/navigation";
import { ROUTES } from "@/domain/route";
import { safeParseAdminUserListQuery } from "@/domain/schemas/admin-user-list";
import { resolveOffsetListRequest } from "@/lib/offset-list-query";
import { AdminPageHeader } from "../_components/AdminPageHeader";
import { listAdminUsers } from "@/server/data/user";
import { AdminDataTable } from "../_components/AdminDataTable";
import { USER_TABLE_COLUMNS } from "./_constants/table-columns";
import {
  USER_ROLE_LABELS,
  USER_ROLES,
  USER_STATUS_LABELS,
  USER_STATUSES,
  type AdminUserListItem,
  type AdminUserSortKey,
} from "@/domain/user";

const ADMIN_USERS_ENDPOINT = "/api/admin/users";

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
  await verifySession("ADMIN");
  const filters = [
    {
      param: "role",
      label: "역할",
      options: USER_ROLES.map((role) => ({
        value: role,
        label: USER_ROLE_LABELS[role],
      })),
    },
    {
      param: "status",
      label: "상태",
      options: USER_STATUSES.map((status) => ({
        value: status,
        label: USER_STATUS_LABELS[status],
      })),
    },
  ];
  const { listKey, listSearchParams } = resolveOffsetListRequest(
    ADMIN_USERS_ENDPOINT,
    await searchParams,
    { columns: USER_TABLE_COLUMNS, filters },
  );
  const userListQueryResult = safeParseAdminUserListQuery(listSearchParams);
  if (!userListQueryResult.success) redirect(ROUTES.admin.users);
  const userList = await listAdminUsers(userListQueryResult.data);

  return (
    <div className="space-y-6">
      <AdminPageHeader title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.users]} />
      <SWRConfig value={{ fallback: { [listKey]: userList } }}>
        <AdminDataTable<AdminUserListItem, AdminUserSortKey>
          endpoint={ADMIN_USERS_ENDPOINT}
          columns={USER_TABLE_COLUMNS}
          filters={filters}
          searchField={{
            label: "이름 또는 이메일 검색",
            placeholder: "이름 또는 이메일을 입력하세요.",
          }}
        />
      </SWRConfig>
    </div>
  );
};

export default Page;
