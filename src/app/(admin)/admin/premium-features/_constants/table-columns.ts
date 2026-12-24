import {
  PREMIUM_FEATURE_ACTIVE_LABELS,
  type AdminPremiumFeatureSortKey,
  type PremiumFeature,
} from "@/domain/premium-feature";
import { ROUTES } from "@/domain/route";
import type { DataTableColumn } from "@/ui/components/organisms/DataTable";

const PREMIUM_FEATURE_TABLE_COLUMNS = [
  {
    key: "code",
    label: "기능 코드",
    sort: null,
    width: 160,
    cell: { type: "text" },
  },
  {
    key: "label",
    label: "기능 이름",
    sort: "label",
    width: 180,
    cell: { type: "link", href: ROUTES.admin.premiumFeatures.edit("{id}") },
  },
  {
    key: "description",
    label: "설명",
    sort: null,
    width: 280,
    cell: { type: "text", lineClamp: true },
  },
  {
    key: "additionalPrice",
    label: "추가 비용",
    sort: "additionalPrice",
    width: 120,
    cell: { type: "currency" },
  },
  {
    key: "isActive",
    label: "상태",
    sort: null,
    width: 88,
    cell: {
      type: "status",
      labels: PREMIUM_FEATURE_ACTIVE_LABELS,
      variants: { true: "default", false: "secondary" },
    },
  },
  {
    key: "createdAt",
    label: "등록일",
    sort: "createdAt",
    width: 104,
    cell: { type: "date" },
  },
] as const satisfies readonly DataTableColumn<
  AdminPremiumFeatureSortKey,
  PremiumFeature
>[];

export { PREMIUM_FEATURE_TABLE_COLUMNS };
