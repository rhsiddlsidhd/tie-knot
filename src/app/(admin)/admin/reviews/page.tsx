import { redirect } from "next/navigation";
import { SWRConfig } from "swr";

import { verifySession } from "@/server/data/auth";
import { ADMIN_PAGE_TITLE_BY_HREF } from "@/domain/navigation";
import { ROUTES } from "@/domain/route";
import { safeParseAdminReviewListQuery } from "@/domain/schemas/admin-review-list";
import { resolveOffsetListRequest } from "@/lib/offset-list-query";
import { AdminPageHeader } from "../_components/AdminPageHeader";
import { listAdminReviews } from "@/server/data/review";
import { AdminDataTable } from "../_components/AdminDataTable";
import { REVIEW_TABLE_ACTIONS } from "./_constants/table-actions";
import { REVIEW_TABLE_COLUMNS } from "./_constants/table-columns";
import type { AdminReviewListItem, AdminReviewSortKey } from "@/domain/review";

const ADMIN_REVIEWS_ENDPOINT = "/api/admin/reviews";

const ReviewsPage = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
  await verifySession("ADMIN");
  const { listKey, listSearchParams } = resolveOffsetListRequest(
    ADMIN_REVIEWS_ENDPOINT,
    await searchParams,
    { columns: REVIEW_TABLE_COLUMNS },
  );
  const reviewListQueryResult = safeParseAdminReviewListQuery(listSearchParams);
  if (!reviewListQueryResult.success) redirect(ROUTES.admin.reviews);
  const reviewList = await listAdminReviews(reviewListQueryResult.data);

  return (
    <div className="space-y-6">
      <AdminPageHeader title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.reviews]} />
      <SWRConfig value={{ fallback: { [listKey]: reviewList } }}>
        <AdminDataTable<AdminReviewListItem, AdminReviewSortKey>
          endpoint={ADMIN_REVIEWS_ENDPOINT}
          columns={REVIEW_TABLE_COLUMNS}
          actions={REVIEW_TABLE_ACTIONS}
          searchField={{
            label: "작성자 표시명 또는 상품명 검색",
            placeholder: "작성자 표시명(예: 김*준) 또는 상품명을 입력하세요.",
          }}
        />
      </SWRConfig>
    </div>
  );
};

export default ReviewsPage;
