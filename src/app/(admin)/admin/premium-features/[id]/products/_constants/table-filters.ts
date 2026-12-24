import {
  FEATURE_PRODUCT_BINDING_STATUS_FILTER_LABELS,
  FEATURE_PRODUCT_BINDING_STATUS_FILTERS,
} from "@/domain/premium-feature";
import type { DataTableFilter } from "@/ui/components/molecules/DataTableFilterGroup";

const FEATURE_PRODUCT_BINDING_TABLE_FILTERS = [
  {
    param: "attached",
    label: "연결 여부",
    options: FEATURE_PRODUCT_BINDING_STATUS_FILTERS.map((value) => ({
      value,
      label: FEATURE_PRODUCT_BINDING_STATUS_FILTER_LABELS[value],
    })),
  },
] as const satisfies readonly DataTableFilter[];

export { FEATURE_PRODUCT_BINDING_TABLE_FILTERS };
