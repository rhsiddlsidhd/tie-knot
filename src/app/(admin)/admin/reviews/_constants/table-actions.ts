import { deleteReviewByAdminAction } from "@/server/actions/delete-review-by-admin-action";
import type { AdminReviewListItem } from "@/domain/review";
import type { DataTableAction } from "@/ui/components/molecules/DataTableActionsCell";

const REVIEW_TABLE_ACTIONS = [
  {
    key: "delete",
    label: "삭제",
    labelKeys: ["productTitle", "authorName"],
    confirm: {
      title: "리뷰 삭제",
      description: "삭제한 리뷰는 복구할 수 없습니다.",
      fields: [
        { key: "productTitle", label: "상품명" },
        { key: "authorName", label: "작성자" },
        { key: "rating", label: "평점" },
        { key: "content", label: "리뷰 전문" },
      ],
    },
    action: deleteReviewByAdminAction,
  },
] as const satisfies readonly DataTableAction<AdminReviewListItem>[];

export { REVIEW_TABLE_ACTIONS };
