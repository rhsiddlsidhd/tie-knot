import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import type { ReviewJson } from "@/domain/review";

import { ReviewsSectionView } from "./ReviewsSectionView";

const EMPTY_MESSAGE = "아직 작성된 리뷰가 없습니다.";

const review: ReviewJson = {
  id: "review-1",
  productId: "p1",
  authorName: "김*준",
  rating: 5,
  content: "좋아요",
  images: [],
  createdAt: new Date("2026-08-20T00:00:00.000Z"),
  updatedAt: new Date("2026-08-20T00:00:00.000Z"),
};

const renderView = (
  props?: Partial<ComponentProps<typeof ReviewsSectionView>>,
) =>
  render(
    <ReviewsSectionView
      reviews={[review]}
      sort="LATEST"
      hasMore={false}
      {...props}
    />,
  );

const click = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

describe("ReviewsSectionView", () => {
  it("조회 중에는 빈 목록 문구를 보여주지 않는다", () => {
    renderView({ reviews: [], isLoading: true });

    expect(screen.queryByText(EMPTY_MESSAGE)).toBeNull();
  });

  it("조회에 실패하면 빈 목록 문구를 보여주지 않는다", () => {
    renderView({ reviews: [], hasError: true });

    expect(screen.queryByText(EMPTY_MESSAGE)).toBeNull();
  });

  it("조회 중에는 더보기를 누를 수 없다", async () => {
    const onLoadMore = vi.fn();
    renderView({ hasMore: true, isLoading: true, onLoadMore });

    await click("불러오는 중...");

    expect(
      screen.getByRole("button", { name: "불러오는 중..." }),
    ).toBeDisabled();
    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it("조회에 실패하면 다시 시도 버튼을 보여준다", () => {
    renderView({ hasError: true });

    expect(
      screen.getByRole("button", { name: "다시 시도" }),
    ).toBeInTheDocument();
  });

  it("정렬 버튼을 누르면 고른 정렬을 알린다", async () => {
    const onSortChange = vi.fn();
    renderView({ onSortChange });

    await click("평점 높은순");

    expect(onSortChange.mock.calls).toEqual([["RATING_HIGH"]]);
  });

  it("더보기를 누르면 다음 페이지를 요청한다", async () => {
    const onLoadMore = vi.fn();
    const onRetry = vi.fn();
    renderView({ hasMore: true, onLoadMore, onRetry });

    await click("더보기");

    expect(onLoadMore).toHaveBeenCalledOnce();
    expect(onRetry).not.toHaveBeenCalled();
  });

  it("다시 시도를 누르면 재시도를 요청한다", async () => {
    const onLoadMore = vi.fn();
    const onRetry = vi.fn();
    renderView({ hasMore: true, hasError: true, onLoadMore, onRetry });

    await click("다시 시도");

    expect(onRetry).toHaveBeenCalledOnce();
    expect(onLoadMore).not.toHaveBeenCalled();
  });
});
