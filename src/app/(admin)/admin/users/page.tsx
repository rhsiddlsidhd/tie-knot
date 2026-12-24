import { verifySession } from "@/server/data/auth";
import { ADMIN_PAGE_TITLE_BY_HREF } from "@/domain/navigation";
import { ROUTES } from "@/domain/route";
import { AdminPageHeader } from "../_components/AdminPageHeader";
import { listAdminUsers } from "@/server/data/user";
import { AdminDataTable } from "../_components/AdminDataTable";
import { USER_TABLE_COLUMNS } from "./_constants/tableColumns";
import {
  USER_ROLE_LABELS,
  USER_ROLES,
  USER_STATUS_LABELS,
  USER_STATUSES,
  type AdminUserListItem,
  type AdminUserSortKey,
} from "@/domain/user";

const ADMIN_USERS_ENDPOINT = "/api/admin/users";

const Page = async () => {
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
  const userList = await listAdminUsers({});

  return (
    <div className="space-y-6">
      <AdminPageHeader title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.users]} />
      <AdminDataTable<AdminUserListItem, AdminUserSortKey>
        endpoint={ADMIN_USERS_ENDPOINT}
        initialPage={userList}
        rowKey="id"
        columns={USER_TABLE_COLUMNS}
        emptyMessage="가입한 회원이 없습니다"
        filters={filters}
        search={{
          label: "이름 또는 이메일 검색",
          placeholder: "이름 또는 이메일을 입력하세요.",
        }}
      />
    </div>
  );
};

export default Page;
