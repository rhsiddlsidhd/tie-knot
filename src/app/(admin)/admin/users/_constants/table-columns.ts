import {
  USER_ROLE_LABELS,
  USER_STATUS_LABELS,
  type AdminUserListItem,
  type AdminUserSortKey,
} from "@/domain/user";
import type { DataTableColumn } from "@/ui/components/organisms/DataTable";

const USER_TABLE_COLUMNS = [
  {
    key: "name",
    label: "이름",
    sort: "name",
    width: 140,
    cell: { type: "text" },
  },
  {
    key: "email",
    label: "이메일",
    sort: null,
    width: 260,
    cell: { type: "text" },
  },
  {
    key: "createdAt",
    label: "가입일",
    sort: "createdAt",
    width: 104,
    cell: { type: "date" },
  },
  {
    key: "role",
    label: "역할",
    sort: null,
    width: 104,
    cell: { type: "status", labels: USER_ROLE_LABELS },
  },
  {
    key: "status",
    label: "상태",
    sort: null,
    width: 104,
    cell: {
      type: "status",
      labels: USER_STATUS_LABELS,
      variants: { active: "default", withdrawn: "secondary" },
    },
  },
] as const satisfies readonly DataTableColumn<
  AdminUserSortKey,
  AdminUserListItem
>[];

export { USER_TABLE_COLUMNS };
