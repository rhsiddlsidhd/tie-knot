import { deleteProductAction } from "@/server/actions/delete-product-action";
import type { AdminProductListItem } from "@/domain/product";
import type { DataTableAction } from "@/ui/components/molecules/DataTableActionsCell";

const PRODUCT_TABLE_ACTIONS = [
  {
    key: "delete",
    label: "휴지통으로 이동",
    labelKeys: ["title"],
    confirm: {
      title: "상품을 휴지통으로 이동",
      description:
        "휴지통으로 옮긴 상품은 판매 목록에서 사라지며 휴지통에서 복구할 수 있습니다. 복구하면 판매중 상태가 됩니다.",
      fields: [{ key: "title", label: "상품명" }],
    },
    action: deleteProductAction,
  },
] as const satisfies readonly DataTableAction<AdminProductListItem>[];

export { PRODUCT_TABLE_ACTIONS };
