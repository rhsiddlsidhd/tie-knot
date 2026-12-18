"use client";

import { TableCell, TableRow } from "@/ui/components/ui/table";
import { FilterSelect } from "@/ui/components/atoms/FilterSelect";
import { DataTable } from "@/ui/components/organisms/DataTable";
import { RatingStars } from "@/ui/components/organisms/RatingStars";
import { useOffsetList } from "@/client/hooks/useOffsetList";
import type { AdminReviewListItem, AdminReviewSortKey } from "@/domain/review";
import { ADMIN_REVIEW_SORT_KEYS, REVIEW_RATING_MAX } from "@/domain/review";
import { formatKstDate } from "@/lib/date";
import {
  RATING_FILTER_OPTIONS,
  RATING_FILTER_VALUES,
} from "../_constants/filterOptions";
import { REVIEW_TABLE_COLUMNS } from "../_constants/tableColumns";
import { ReviewDeleteButton } from "./ReviewDeleteButton";

const AdminReviewsTable = () => {
  const table = useOffsetList<
    AdminReviewListItem,
    AdminReviewSortKey,
    { rating: typeof RATING_FILTER_VALUES }
  >({
    endpoint: "/api/admin/reviews",
    sortKeys: ADMIN_REVIEW_SORT_KEYS,
    params: { rating: RATING_FILTER_VALUES },
  });

  const refresh = () => {
    void table.mutate();
  };

  return (
    <DataTable
      list={table}
      columns={REVIEW_TABLE_COLUMNS}
      filters={
        <FilterSelect
          ariaLabel="평점 필터"
          allOptionLabel="전체 평점"
          options={RATING_FILTER_OPTIONS}
          value={table.params.rating}
          onValueChange={(value) => table.setParam("rating", value)}
        />
      }
      search={{ label: "리뷰 검색", placeholder: "작성자 이메일, 상품명" }}
      emptyDescription="등록된 리뷰가 없습니다"
      isFiltered={table.params.rating !== null}
      renderRow={(review) => (
        <TableRow key={review.id}>
          <TableCell>{review.productTitle}</TableCell>
          <TableCell>{review.authorName}</TableCell>
          <TableCell>
            <RatingStars
              max={REVIEW_RATING_MAX}
              value={review.rating}
              size="sm"
            />
          </TableCell>
          <TableCell className="max-w-xs">
            <p className="line-clamp-2">{review.content}</p>
          </TableCell>
          <TableCell>{formatKstDate(review.createdAt)}</TableCell>
          <TableCell>
            <ReviewDeleteButton
              reviewId={review.id}
              authorName={review.authorName}
              productTitle={review.productTitle}
              onRefreshed={refresh}
            />
          </TableCell>
        </TableRow>
      )}
    />
  );
};

export { AdminReviewsTable };
