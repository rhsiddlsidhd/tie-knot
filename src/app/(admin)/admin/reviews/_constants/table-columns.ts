import type { AdminReviewListItem, AdminReviewSortKey } from "@/domain/review";
import { REVIEW_RATING_MAX } from "@/domain/review";
import type { DataTableColumn } from "@/ui/components/organisms/DataTable";

const REVIEW_TABLE_COLUMNS = [
  {
    key: "productTitle",
    label: "상품",
    sort: null,
    width: 200,
    cell: { type: "text" },
  },
  {
    key: "authorName",
    label: "작성자",
    sort: null,
    width: 104,
    cell: { type: "text" },
  },
  {
    key: "rating",
    label: "평점",
    sort: "rating",
    width: 112,
    cell: { type: "rating", max: REVIEW_RATING_MAX },
  },
  {
    key: "content",
    label: "내용",
    sort: null,
    width: 320,
    cell: { type: "text", lineClamp: true },
  },
  {
    key: "createdAt",
    label: "작성일",
    sort: "createdAt",
    width: 104,
    cell: { type: "date" },
  },
] as const satisfies readonly DataTableColumn<
  AdminReviewSortKey,
  AdminReviewListItem
>[];

export { REVIEW_TABLE_COLUMNS };
