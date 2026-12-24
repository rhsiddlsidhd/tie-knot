import { verifySession } from "@/server/data/auth";
import { AppError } from "@/domain/error";
import { ADMIN_PAGE_TITLE_BY_HREF } from "@/domain/navigation";
import { ROUTES } from "@/domain/route";
import { safeParseAdminReviewListQuery } from "@/domain/schemas/admin-review-list";
import { AdminPageHeader } from "../_components/AdminPageHeader";
import { listAdminReviews } from "@/server/data/review";
import { deleteReviewByAdminAction } from "@/server/actions/delete-review-by-admin-action";
import { AdminDataTable } from "../_components/AdminDataTable";
import { REVIEW_TABLE_COLUMNS } from "./_constants/tableColumns";
import type { AdminReviewListItem, AdminReviewSortKey } from "@/domain/review";

const ADMIN_REVIEWS_ENDPOINT = "/api/admin/reviews";

const ReviewsPage = async () => {
  await verifySession("ADMIN");
  const reviewListQueryResult = safeParseAdminReviewListQuery(
    new URLSearchParams(),
  );
  if (!reviewListQueryResult.success) {
    throw new AppError(
      "VALIDATION",
      "요청 값을 확인해주세요.",
      reviewListQueryResult.error,
    );
  }
  const reviewListQuery = reviewListQueryResult.data;
  const reviewList = await listAdminReviews({ ...reviewListQuery, page: 1 });

  return (
    <div className="space-y-6">
      <AdminPageHeader title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.reviews]} />
      <AdminDataTable<AdminReviewListItem, AdminReviewSortKey>
        endpoint={ADMIN_REVIEWS_ENDPOINT}
        initialPage={reviewList}
        rowKey="id"
        columns={REVIEW_TABLE_COLUMNS}
        emptyMessage="작성된 리뷰가 없습니다"
        actions={{
          commands: [
            {
              kind: "action",
              key: "delete",
              label: "삭제",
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
          ],
        }}
        search={{
          label: "작성자 표시명 또는 상품명 검색",
          placeholder: "작성자 표시명(예: 김*준) 또는 상품명을 입력하세요.",
        }}
      />
    </div>
  );
};

export default ReviewsPage;
