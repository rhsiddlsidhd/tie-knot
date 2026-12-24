import type {
  AdminProductListItem,
  AdminDeletedProductSortKey,
} from "@/domain/product";
import { PRODUCT_CATEGORY_LABELS } from "@/domain/product-category";
import type { DataTableColumn } from "@/ui/components/organisms/DataTable";

const DELETED_PRODUCT_TABLE_COLUMNS = [
  {
    key: "thumbnail",
    label: "썸네일",
    sort: null,
    width: 64,
    cell: { type: "image", altKey: "title" },
  },
  {
    key: "title",
    label: "상품명",
    sort: "title",
    width: 200,
    cell: { type: "text" },
  },
  {
    key: "category",
    label: "카테고리",
    sort: null,
    width: 104,
    cell: { type: "status", labels: PRODUCT_CATEGORY_LABELS },
  },
  {
    key: "price",
    label: "가격",
    sort: "price",
    width: 104,
    cell: { type: "currency" },
  },
  {
    key: "createdAt",
    label: "등록일",
    sort: "createdAt",
    width: 104,
    cell: { type: "date" },
  },
  {
    key: "deletedAt",
    label: "삭제일",
    sort: "deletedAt",
    width: 104,
    cell: { type: "date" },
  },
] as const satisfies readonly DataTableColumn<
  AdminDeletedProductSortKey,
  AdminProductListItem
>[];

export { DELETED_PRODUCT_TABLE_COLUMNS };
