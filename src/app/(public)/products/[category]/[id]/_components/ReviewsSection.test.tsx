import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReviewListPage } from "@/domain/review";

const prerender = vi.hoisted(() => ({ isActive: false }));

vi.mock("next/navigation", async () => {
  const { useUrlSearchParams } =
    await import("@test/support/setup/use-url-search-params");
  return {
    // 정적 생성 중에는 URL을 읽는 컴포넌트가 가까운 Suspense의 fallback으로 바뀐다.
    useSearchParams: () => {
      if (prerender.isActive) throw new Promise(() => {});
      return useUrlSearchParams();
    },
    usePathname: () => window.location.pathname,
  };
});

import { ReviewsSection } from "./ReviewsSection";

const buildReviews = (overrides?: Partial<ReviewListPage>): ReviewListPage => ({
  items: [
    {
      id: "review-1",
      productId: "product-1",
      authorName: "김*준",
      rating: 5,
      content: "아주 만족스러운 상품이었어요.",
      images: [],
      createdAt: new Date("2026-08-20T15:30:00.000Z"),
      updatedAt: new Date("2026-08-20T15:30:00.000Z"),
    },
  ],
  nextCursor: null,
  ...overrides,
});

const renderSection = (firstReviews = buildReviews()) =>
  render(<ReviewsSection productId="product-1" firstReviews={firstReviews} />);

const openUrl = (url: string) => window.history.replaceState(null, "", url);

const expectPressedSort = (name: string) => {
  for (const sortName of ["최신순", "평점 높은순", "평점 낮은순"]) {
    expect(screen.getByRole("button", { name: sortName })).toHaveAttribute(
      "aria-pressed",
      String(sortName === name),
    );
  }
};

describe("ReviewsSection", () => {
  beforeEach(() => {
    prerender.isActive = false;
    openUrl("/products/favor/product-1");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("리뷰가 없으면 안내 문구를 보여준다", () => {
    renderSection({ items: [], nextCursor: null });

    expect(
      screen.getByText("아직 작성된 리뷰가 없습니다."),
    ).toBeInTheDocument();
  });

  it("리뷰의 작성자와 내용, 평점을 보여준다", () => {
    renderSection();

    expect(screen.getByText("김*준")).toBeInTheDocument();
    expect(
      screen.getByText("아주 만족스러운 상품이었어요."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("평점 5점")).toBeInTheDocument();
  });

  it("UTC 15시 이후에 쓴 리뷰는 한국 날짜로 보여준다", () => {
    vi.stubEnv("TZ", "UTC");

    renderSection();

    expect(screen.getByText("2026.8.21")).toBeInTheDocument();
  });

  it("주소에 정렬이 없으면 최신순 버튼이 눌린 상태다", () => {
    renderSection();

    expectPressedSort("최신순");
  });

  it("모르는 정렬 값은 최신순으로 다뤄 서버가 준 첫 리뷰를 보여준다", () => {
    openUrl("/products/favor/product-1?sort=POPULAR");

    renderSection();

    expectPressedSort("최신순");
    expect(
      screen.getByText("아주 만족스러운 상품이었어요."),
    ).toBeInTheDocument();
  });

  it("다음 커서가 있으면 더보기 버튼을 보여준다", () => {
    renderSection(buildReviews({ nextCursor: "c1" }));

    expect(screen.getByRole("button", { name: "더보기" })).toBeInTheDocument();
  });

  it("다음 커서가 없으면 더보기 버튼을 보여주지 않는다", () => {
    renderSection();

    expect(screen.queryByRole("button", { name: "더보기" })).toBeNull();
    expect(screen.queryByRole("link", { name: "더보기" })).toBeNull();
  });

  it("URL을 읽기 전의 서버 HTML에 첫 리뷰가 있다", () => {
    openUrl("/products/favor/product-1?sort=RATING_HIGH");
    prerender.isActive = true;

    const html = renderToString(
      <ReviewsSection productId="product-1" firstReviews={buildReviews()} />,
    );

    expect(html).toContain("아주 만족스러운 상품이었어요.");
  });
});
