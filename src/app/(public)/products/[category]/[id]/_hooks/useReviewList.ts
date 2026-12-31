"use client";

import { useSearchParams } from "next/navigation";
import useSWRInfinite from "swr/infinite";
import { fetcher } from "@/client/fetcher";
import {
  REVIEW_SORT_KEYS,
  type ReviewListPage,
  type ReviewSortType,
} from "@/domain/review";
import { buildReviewListUrl } from "../_utils/review-list";

// 서버 페이지를 다시 실행하지 않고 주소의 정렬만 바꾼다. 최신순은 주소에 쓰지 않는다.
const setSort = (sort: ReviewSortType) => {
  const url = new URL(window.location.href);
  if (sort === "LATEST") url.searchParams.delete("sort");
  else url.searchParams.set("sort", sort);
  window.history.replaceState(null, "", url);
};

/** 주소의 정렬에 맞는 상품 리뷰를 이어서 조회한다. */
const useReviewList = (productId: string) => {
  const sortParam = useSearchParams().get("sort");
  const sort = REVIEW_SORT_KEYS.find((key) => key === sortParam) ?? "LATEST";

  const buildKey = (cursor?: string) =>
    buildReviewListUrl({ productId, sort, cursor });

  const { data, error, size, setSize, isValidating } =
    useSWRInfinite<ReviewListPage>(
      (pageIndex, previousPage: ReviewListPage | null) => {
        if (pageIndex === 0) return buildKey();
        return previousPage?.nextCursor
          ? buildKey(previousPage.nextCursor)
          : null;
      },
      fetcher,
      {
        revalidateIfStale: false,
        revalidateFirstPage: false,
        // 실패는 다시 시도 버튼으로 처리한다.
        shouldRetryOnError: false,
      },
    );

  // 이어 읽는 사이 순서가 바뀌면 같은 리뷰가 두 페이지에 나올 수 있다.
  const reviewsById = new Map(
    data?.flatMap((page) => page.items).map((review) => [review.id, review]),
  );

  return {
    sort,
    setSort,
    reviews: [...reviewsById.values()],
    hasMore: Boolean(data?.at(-1)?.nextCursor),
    isLoading: isValidating,
    hasError: Boolean(error) && !isValidating,
    loadMore: () => void setSize(size + 1),
    // 실패한 페이지부터 다시 조회한다.
    retry: () => void setSize(size),
  };
};

export { useReviewList };
