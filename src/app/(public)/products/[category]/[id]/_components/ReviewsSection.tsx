"use client";

import { Suspense } from "react";
import { SWRConfig } from "swr";
import type { ReviewListPage } from "@/domain/review";
import { useReviewList } from "../_hooks/useReviewList";
import { createReviewListCache } from "../_utils/review-list";
import { ReviewsSectionView } from "./ReviewsSectionView";

interface ReviewsSectionProps {
  productId: string;
  firstReviews: ReviewListPage;
}

const ReviewsSectionBody = ({ productId }: { productId: string }) => {
  const { setSort, loadMore, retry, ...reviewList } = useReviewList(productId);

  return (
    <ReviewsSectionView
      {...reviewList}
      onSortChange={setSort}
      onLoadMore={loadMore}
      onRetry={retry}
    />
  );
};

// 화면을 열 때마다 새 SWR 캐시로 시작한다. 전역 캐시를 쓰면 다시 열었을 때
// 서버가 준 첫 리뷰 대신 이전에 불러온 리뷰가 나온다.
const ReviewsSection = ({ productId, firstReviews }: ReviewsSectionProps) => (
  <SWRConfig
    value={{
      // SWRConfig는 처음 렌더링할 때만 provider를 부른다.
      provider: () => createReviewListCache(productId, firstReviews),
    }}
  >
    {/* 정적 HTML을 만들 때는 주소의 정렬을 알 수 없어 최신순 첫 리뷰를 넣는다. */}
    <Suspense
      fallback={
        <ReviewsSectionView
          reviews={firstReviews.items}
          sort="LATEST"
          hasMore={firstReviews.nextCursor !== null}
        />
      }
    >
      <ReviewsSectionBody productId={productId} />
    </Suspense>
  </SWRConfig>
);

export { ReviewsSection };
