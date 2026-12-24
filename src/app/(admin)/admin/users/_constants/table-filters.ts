import {
  USER_ROLE_LABELS,
  USER_ROLES,
  USER_STATUS_LABELS,
  USER_STATUSES,
} from "@/domain/user";
import type { DataTableFilter } from "@/ui/components/molecules/DataTableFilterGroup";

const USER_TABLE_FILTERS = [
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
] as const satisfies readonly DataTableFilter[];

export { USER_TABLE_FILTERS };
