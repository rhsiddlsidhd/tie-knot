import { EDITABLE_PRODUCT_STATUS_OPTIONS } from "@/domain/product";
import type { DataTableFilter } from "@/ui/components/molecules/DataTableFilterGroup";

const PRODUCT_TABLE_FILTERS = [
  { param: "status", label: "상태", options: EDITABLE_PRODUCT_STATUS_OPTIONS },
] as const satisfies readonly DataTableFilter[];

export { PRODUCT_TABLE_FILTERS };
