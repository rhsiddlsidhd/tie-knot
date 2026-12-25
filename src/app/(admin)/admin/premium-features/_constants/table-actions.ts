import { deletePremiumFeatureAction } from "@/server/actions/delete-premium-feature-action";
import type { PremiumFeature } from "@/domain/premium-feature";
import type { DataTableAction } from "@/ui/components/molecules/DataTableActionsCell";

const PREMIUM_FEATURE_TABLE_ACTIONS = [
  {
    key: "delete",
    label: "삭제",
    labelKeys: ["label"],
    confirm: {
      title: "프리미엄 기능 삭제",
      description:
        "삭제하면 복구할 수 없습니다. 이미 판매된 주문에는 영향을 주지 않습니다.",
      fields: [{ key: "label", label: "기능 이름" }],
    },
    action: deletePremiumFeatureAction,
  },
] as const satisfies readonly DataTableAction<PremiumFeature>[];

export { PREMIUM_FEATURE_TABLE_ACTIONS };
