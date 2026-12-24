import { verifySession } from "@/server/data/auth";
import { ADMIN_PAGE_TITLE_BY_HREF } from "@/domain/navigation";
import { ROUTES } from "@/domain/route";
import { AdminPageHeader } from "../_components/AdminPageHeader";
import { listAdminReviews } from "@/server/data/review";
import { AdminDataTable } from "../_components/AdminDataTable";
import { REVIEW_TABLE_ACTIONS } from "./_constants/table-actions";
import { REVIEW_TABLE_COLUMNS } from "./_constants/table-columns";
import type { AdminReviewListItem, AdminReviewSortKey } from "@/domain/review";

const ADMIN_REVIEWS_ENDPOINT = "/api/admin/reviews";

const ReviewsPage = async () => {
  await verifySession("ADMIN");
  const reviewList = await listAdminReviews({});

  return (
    <div className="space-y-6">
      <AdminPageHeader title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.reviews]} />
      <AdminDataTable<AdminReviewListItem, AdminReviewSortKey>
        endpoint={ADMIN_REVIEWS_ENDPOINT}
        initialList={reviewList}
        columns={REVIEW_TABLE_COLUMNS}
        actions={REVIEW_TABLE_ACTIONS}
        searchField={{
          label: "작성자 표시명 또는 상품명 검색",
          placeholder: "작성자 표시명(예: 김*준) 또는 상품명을 입력하세요.",
        }}
      />
    </div>
  );
};

export default ReviewsPage;
