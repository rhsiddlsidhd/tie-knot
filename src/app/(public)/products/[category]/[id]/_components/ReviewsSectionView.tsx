import { AppImage } from "@/ui/components/atoms/AppImage";
import { TypographyH2 } from "@/ui/components/atoms/TypographyH2";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { RatingStars } from "@/ui/components/molecules/RatingStars";
import { Button } from "@/ui/components/ui/button";
import { Empty, EmptyDescription } from "@/ui/components/ui/empty";
import type { ReviewJson, ReviewSortType } from "@/domain/review";
import {
  REVIEW_RATING_MAX,
  REVIEW_SORT_KEYS,
  REVIEW_SORT_OPTIONS,
} from "@/domain/review";
import { formatKstDate } from "@/lib/date";

interface ReviewsSectionViewProps {
  reviews: ReviewJson[];
  sort: ReviewSortType;
  hasMore: boolean;
  isLoading?: boolean;
  hasError?: boolean;
  onSortChange?: (sort: ReviewSortType) => void;
  onLoadMore?: () => void;
  onRetry?: () => void;
}

const ReviewsSectionView = ({
  reviews,
  sort,
  hasMore,
  isLoading = false,
  hasError = false,
  onSortChange,
  onLoadMore,
  onRetry,
}: ReviewsSectionViewProps) => {
  const isEmpty = reviews.length === 0;

  return (
    <section className="mt-16 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TypographyH2 className="text-xl font-bold">리뷰</TypographyH2>
        <div className="flex gap-2">
          {REVIEW_SORT_KEYS.map((key) => (
            <Button
              key={key}
              type="button"
              size="sm"
              variant={key === sort ? "default" : "outline"}
              aria-pressed={key === sort}
              onClick={() => onSortChange?.(key)}
            >
              {REVIEW_SORT_OPTIONS[key]}
            </Button>
          ))}
        </div>
      </div>

      {isEmpty && isLoading && (
        <div role="status">
          <TypographyMuted>불러오는 중...</TypographyMuted>
        </div>
      )}
      {isEmpty && !isLoading && !hasError && (
        <TypographyMuted>아직 작성된 리뷰가 없습니다.</TypographyMuted>
      )}
      {!isEmpty && (
        <ul className="space-y-6">
          {reviews.map((review) => (
            <li
              key={review.id}
              className="border-border space-y-2 border-b pb-6 last:border-b-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <RatingStars
                    max={REVIEW_RATING_MAX}
                    value={review.rating}
                    size="sm"
                  />
                  <span className="text-sm font-medium">
                    {review.authorName}
                  </span>
                </div>
                <TypographyMuted className="text-xs">
                  {formatKstDate(review.createdAt)}
                </TypographyMuted>
              </div>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">
                {review.content}
              </p>
              {review.images.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {review.images.map((url) => (
                    <div
                      key={url}
                      className="relative h-20 w-20 overflow-hidden rounded-lg"
                    >
                      <AppImage src={url} alt="리뷰 이미지" sizes="80px" />
                    </div>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {hasMore && !hasError && (
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={isLoading}
          onClick={onLoadMore}
        >
          {isLoading ? "불러오는 중..." : "더보기"}
        </Button>
      )}
      {hasError && (
        <Empty role="alert">
          <EmptyDescription>
            리뷰를 불러오지 못했어요. 잠시 후 다시 시도해주세요.
          </EmptyDescription>
          <Button type="button" variant="outline" onClick={onRetry}>
            다시 시도
          </Button>
        </Empty>
      )}
    </section>
  );
};

export { ReviewsSectionView };
