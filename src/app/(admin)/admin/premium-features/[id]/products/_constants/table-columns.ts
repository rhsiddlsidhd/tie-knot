import type {
  FeatureProductBinding,
  FeatureProductBindingSortKey,
} from "@/domain/premium-feature";
import { PRODUCT_STATUS_LABELS } from "@/domain/product";
import type { DataTableColumn } from "@/ui/components/organisms/DataTable";

// 연결 열은 기능 id를 묶은 Action이 필요해 페이지가 앞에 붙인다.
// createdAt은 열 없이 기본 정렬로만 쓴다.
const FEATURE_PRODUCT_BINDING_TABLE_COLUMNS = [
  {
    key: "title",
    label: "상품명",
    sort: "title",
    width: 280,
    cell: { type: "text" },
  },
  {
    key: "price",
    label: "가격",
    sort: "price",
    width: 120,
    cell: { type: "currency" },
  },
  {
    key: "status",
    label: "상태",
    sort: null,
    width: 104,
    cell: {
      type: "status",
      labels: PRODUCT_STATUS_LABELS,
      variants: {
        active: "default",
        inactive: "secondary",
        soldOut: "secondary",
        deleted: "secondary",
      },
    },
  },
] as const satisfies readonly DataTableColumn<
  FeatureProductBindingSortKey,
  FeatureProductBinding
>[];

export { FEATURE_PRODUCT_BINDING_TABLE_COLUMNS };
