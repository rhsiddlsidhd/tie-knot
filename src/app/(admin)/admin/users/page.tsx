import { verifySession } from "@/server/data/auth";
import { ADMIN_PAGE_TITLE_BY_HREF } from "@/domain/navigation";
import { ROUTES } from "@/domain/route";
import { parseAdminUserListQuery } from "@/domain/schemas/admin-user-list";
import { ListPage } from "@/ui/components/templates/ListPage";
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
import {
  buildOffsetListKey,
  buildOffsetListSearchParams,
  getSortKeys,
  parseOffsetListQuery,
} from "@/lib/offset-list-query";
import { SWRConfig, type SWRConfigValue } from "swr";

const ADMIN_USERS_ENDPOINT = "/api/admin/users";

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
  await verifySession("ADMIN");
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(await searchParams)) {
    const firstValue = Array.isArray(value) ? value[0] : value;
    if (firstValue !== undefined) params.set(name, firstValue);
  }
  const query = parseOffsetListQuery(params, {
    sortKeys: getSortKeys(USER_TABLE_COLUMNS),
    params: { role: USER_ROLES, status: USER_STATUSES },
  });
  const initialKey = buildOffsetListKey(ADMIN_USERS_ENDPOINT, query);
  const listInput = parseAdminUserListQuery(
    buildOffsetListSearchParams(ADMIN_USERS_ENDPOINT, query),
  );
  // 검증에 실패한 쿼리는 cacheData 없이 넘겨 클라이언트 조회의 인라인 오류로 보여준다.
  // 목록 조회 실패는 그대로 던져 error.tsx가 처리한다.
  const swrConfig: SWRConfigValue = listInput.success
    ? { cacheData: { [initialKey]: await listAdminUsers(listInput.data) } }
    : {};

  return (
    <ListPage title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.users]}>
      <SWRConfig value={swrConfig}>
        <AdminDataTable<AdminUserListItem, AdminUserSortKey>
          endpoint={ADMIN_USERS_ENDPOINT}
          rowKey="id"
          columns={USER_TABLE_COLUMNS}
          emptyMessage="가입한 회원이 없습니다"
          filters={[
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
          ]}
          search={{
            label: "이름 또는 이메일 검색",
            placeholder: "이름 또는 이메일을 입력하세요.",
          }}
        />
      </SWRConfig>
    </ListPage>
  );
};

export default Page;
