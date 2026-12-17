"use client";

import { Badge } from "@/ui/components/ui/badge";
import { TableCell, TableRow } from "@/ui/components/ui/table";
import { FilterSelect } from "@/ui/components/molecules/FilterSelect";
import { DataTable } from "@/ui/components/organisms/DataTable";
import { useOffsetList } from "@/ui/hooks/useOffsetList";
import type { AdminUserListItem, AdminUserSortKey } from "@/core/domain/user";
import {
  ADMIN_USER_SORT_KEYS,
  ADMIN_USER_STATUS_FILTERS,
  USER_ROLES,
} from "@/core/domain/user";
import { formatKstDate } from "@/core/utils/date";
import {
  ROLE_FILTER_OPTIONS,
  STATUS_FILTER_OPTIONS,
} from "../_constants/filterOptions";
import { USER_ROLE_LABELS } from "../_constants/labels";
import { USER_TABLE_COLUMNS } from "../_constants/tableColumns";
import { UserActionsMenu } from "./UserActionsMenu";

const AdminUsersTable = () => {
  const table = useOffsetList<
    AdminUserListItem,
    AdminUserSortKey,
    { role: typeof USER_ROLES; status: typeof ADMIN_USER_STATUS_FILTERS }
  >({
    endpoint: "/api/admin/users",
    sortKeys: ADMIN_USER_SORT_KEYS,
    params: { role: USER_ROLES, status: ADMIN_USER_STATUS_FILTERS },
  });

  return (
    <DataTable
      list={table}
      columns={USER_TABLE_COLUMNS}
      filters={
        <>
          <FilterSelect
            ariaLabel="역할 필터"
            allOptionLabel="전체 역할"
            options={ROLE_FILTER_OPTIONS}
            value={table.params.role}
            onValueChange={(value) => table.setParam("role", value)}
          />
          <FilterSelect
            ariaLabel="상태 필터"
            allOptionLabel="전체 상태"
            options={STATUS_FILTER_OPTIONS}
            value={table.params.status}
            onValueChange={(value) => table.setParam("status", value)}
          />
        </>
      }
      search={{ label: "사용자 검색", placeholder: "이름, 이메일" }}
      emptyDescription="회원이 없습니다"
      isFiltered={table.params.role !== null || table.params.status !== null}
      renderRow={(user) => (
        <TableRow key={user.id}>
          <TableCell>{user.name}</TableCell>
          <TableCell>{user.email}</TableCell>
          <TableCell>{formatKstDate(user.createdAt)}</TableCell>
          <TableCell>{USER_ROLE_LABELS[user.role]}</TableCell>
          <TableCell>
            <Badge variant={user.deletedAt ? "secondary" : "default"}>
              {user.deletedAt ? "탈퇴" : "활동중"}
            </Badge>
          </TableCell>
          <TableCell className="text-center">
            <UserActionsMenu />
          </TableCell>
        </TableRow>
      )}
    />
  );
};

export { AdminUsersTable };
