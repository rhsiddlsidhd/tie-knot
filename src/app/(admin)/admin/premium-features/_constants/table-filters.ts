import {
  PREMIUM_FEATURE_STATUS_LABELS,
  PREMIUM_FEATURE_STATUSES,
} from "@/domain/premium-feature";
import type { DataTableFilter } from "@/ui/components/molecules/DataTableFilterGroup";

const PREMIUM_FEATURE_TABLE_FILTERS = [
  {
    param: "status",
    label: "상태",
    options: PREMIUM_FEATURE_STATUSES.map((status) => ({
      value: status,
      label: PREMIUM_FEATURE_STATUS_LABELS[status],
    })),
  },
] as const satisfies readonly DataTableFilter[];

export { PREMIUM_FEATURE_TABLE_FILTERS };
