import { updateProductStatusAction } from "@/server/actions/update-product-status-action";
import {
  EDITABLE_PRODUCT_STATUS_OPTIONS,
  type AdminProductListItem,
  type AdminProductSortKey,
} from "@/domain/product";
import {
  PRODUCT_CATEGORY_LABELS,
  SUB_CATEGORY_LABELS,
} from "@/domain/product-category";
import { ROUTES } from "@/domain/route";
import type { DataTableColumn } from "@/ui/components/organisms/DataTable";

const PRODUCT_TABLE_COLUMNS = [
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
    cell: {
      type: "link",
      href: ROUTES.admin.products.edit("{id}"),
      secondaryKey: "description",
    },
  },
  {
    key: "category",
    label: "카테고리",
    sort: null,
    width: 104,
    cell: { type: "status", labels: PRODUCT_CATEGORY_LABELS },
  },
  {
    key: "subCategory",
    label: "하위 카테고리",
    sort: null,
    width: 112,
    cell: { type: "status", labels: SUB_CATEGORY_LABELS },
  },
  {
    key: "price",
    label: "가격",
    sort: "price",
    width: 104,
    cell: { type: "currency" },
  },
  {
    key: "isPremium",
    label: "타입",
    sort: null,
    width: 88,
    cell: {
      type: "badges",
      items: [
        { key: "isPremium", label: "프리미엄" },
        { key: "isFeatured", label: "추천" },
      ],
    },
  },
  {
    key: "status",
    label: "판매 상태",
    sort: null,
    width: 112,
    cell: {
      type: "select",
      options: EDITABLE_PRODUCT_STATUS_OPTIONS,
      labelKey: "title",
      action: updateProductStatusAction,
    },
  },
  {
    key: "views",
    label: "조회수",
    sort: "views",
    width: 88,
    cell: { type: "text" },
  },
  {
    key: "likesCount",
    label: "좋아요",
    sort: "likesCount",
    width: 88,
    cell: { type: "text" },
  },
  {
    key: "salesCount",
    label: "판매량",
    sort: "salesCount",
    width: 88,
    cell: { type: "text" },
  },
  {
    key: "priority",
    label: "우선순위",
    sort: "priority",
    width: 104,
    cell: { type: "text" },
  },
  {
    key: "createdAt",
    label: "등록일",
    sort: "createdAt",
    width: 104,
    cell: { type: "date" },
  },
] as const satisfies readonly DataTableColumn<
  AdminProductSortKey,
  AdminProductListItem
>[];

export { PRODUCT_TABLE_COLUMNS };
