import { unstable_serialize } from "swr/infinite";
import type { ReviewListPage, ReviewSortType } from "@/domain/review";

const buildReviewListUrl = ({
  productId,
  sort,
  cursor,
}: {
  productId: string;
  sort: ReviewSortType;
  cursor?: string | undefined;
}) => {
  const params = new URLSearchParams();
  if (sort !== "LATEST") params.set("sort", sort);
  if (cursor) params.set("cursor", cursor);
  const search = params.toString();
  const pathname = `/api/products/${productId}/reviews`;
  return search ? `${pathname}?${search}` : pathname;
};

/**
 * 서버가 조회한 최신순 첫 리뷰로 채운 SWR 캐시를 만든다. SWR은 페이지와 목록을 따로
 * 저장하므로 둘 다 채운다. 페이지 키가 없으면 더보기 때 첫 페이지를 다시 요청하고,
 * 목록 키가 없으면 첫 렌더링이 리뷰 없이 조회 중으로 나온다.
 */
const createReviewListCache = (
  productId: string,
  firstReviews: ReviewListPage,
) => {
  const url = buildReviewListUrl({ productId, sort: "LATEST" });
  return new Map<string, { data: unknown }>([
    [url, { data: firstReviews }],
    [unstable_serialize(() => url), { data: [firstReviews] }],
  ]);
};

export { buildReviewListUrl, createReviewListCache };
