import { verifySession } from "@/server/data/auth";
import { ADMIN_PAGE_TITLE_BY_HREF } from "@/domain/navigation";
import { ROUTES } from "@/domain/route";
import { parseAdminReviewListQuery } from "@/domain/schemas/admin-review-list";
import { ListPage } from "@/ui/components/templates/ListPage";
import { listAdminReviews } from "@/server/data/review";
import { deleteReviewByAdminAction } from "@/server/actions/delete-review-by-admin-action";
import { AdminDataTable } from "../_components/AdminDataTable";
import { REVIEW_TABLE_COLUMNS } from "./_constants/tableColumns";
import type { AdminReviewListItem, AdminReviewSortKey } from "@/domain/review";
import {
  buildOffsetListKey,
  buildOffsetListSearchParams,
  getSortKeys,
  parseOffsetListQuery,
} from "@/lib/offset-list-query";
import { SWRConfig, type SWRConfigValue } from "swr";

const ADMIN_REVIEWS_ENDPOINT = "/api/admin/reviews";

const ReviewsPage = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
  await verifySession("ADMIN");
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(await searchParams)) {
    const firstValue = Array.isArray(value) ? value[0] : value;
    if (firstValue !== undefined) params.set(name, firstValue);
  }
  const query = parseOffsetListQuery(params, {
    sortKeys: getSortKeys(REVIEW_TABLE_COLUMNS),
  });
  const initialKey = buildOffsetListKey(ADMIN_REVIEWS_ENDPOINT, query);
  const listInput = parseAdminReviewListQuery(
    buildOffsetListSearchParams(ADMIN_REVIEWS_ENDPOINT, query),
  );
  // 검증에 실패한 쿼리는 cacheData 없이 넘겨 클라이언트 조회의 인라인 오류로 보여준다.
  // 목록 조회 실패는 그대로 던져 error.tsx가 처리한다.
  const swrConfig: SWRConfigValue = listInput.success
    ? { cacheData: { [initialKey]: await listAdminReviews(listInput.data) } }
    : {};

  return (
    <ListPage title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.reviews]}>
      <SWRConfig value={swrConfig}>
        <AdminDataTable<AdminReviewListItem, AdminReviewSortKey>
          endpoint={ADMIN_REVIEWS_ENDPOINT}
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
      </SWRConfig>
    </ListPage>
  );
};

export default ReviewsPage;
