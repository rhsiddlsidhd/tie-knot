import { restoreProductAction } from "@/server/actions/restore-product-action";
import { forceDeleteProductAction } from "@/server/actions/force-delete-product-action";
import type { AdminProductListItem } from "@/domain/product";
import type { DataTableAction } from "@/ui/components/molecules/DataTableActionsCell";

const DELETED_PRODUCT_TABLE_ACTIONS = [
  {
    key: "restore",
    label: "복구",
    labelKeys: ["title"],
    confirm: {
      title: "상품 복구",
      description: "복구한 상품은 판매중 상태로 상품 목록에 돌아갑니다.",
      fields: [{ key: "title", label: "상품명" }],
    },
    action: restoreProductAction,
  },
  {
    key: "force-delete",
    label: "영구 삭제",
    labelKeys: ["title"],
    confirm: {
      title: "상품 영구 삭제",
      description:
        "이미지를 포함한 상품의 모든 데이터를 지웁니다. 영구 삭제한 상품은 복구할 수 없습니다.",
      typedField: { key: "title", label: "상품명" },
    },
    action: forceDeleteProductAction,
  },
] as const satisfies readonly DataTableAction<AdminProductListItem>[];

export { DELETED_PRODUCT_TABLE_ACTIONS };
