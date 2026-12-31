import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { Product } from "@/domain/product";
import type { ReviewListPage } from "@/domain/review";

const { getAuthMock, listProductReviewsMock, findProductMock, notFoundMock } =
  vi.hoisted(() => ({
    getAuthMock: vi.fn(),
    listProductReviewsMock: vi.fn(),
    findProductMock: vi.fn(),
    notFoundMock: vi.fn(() => {
      throw new Error("NEXT_NOT_FOUND");
    }),
  }));

vi.mock("@/server/data/auth", () => ({
  getAuth: getAuthMock,
}));
vi.mock("@/server/data/review", () => ({
  listProductReviews: listProductReviewsMock,
}));
vi.mock("@/server/data/product", () => ({
  findProduct: findProductMock,
}));
vi.mock("next/navigation", () => ({
  notFound: notFoundMock,
}));

vi.mock("./_components/ProductViewTracker", () => ({
  ProductViewTracker: (): null => null,
}));

vi.mock("./_components/ProductSummarySection", () => ({
  ProductSummarySection: ({ product }: { product: { title: string } }) => (
    <div>{product.title}</div>
  ),
}));

vi.mock("./_components/ReviewsSection", () => ({
  ReviewsSection: ({
    reviews,
    sort,
  }: {
    reviews: ReviewListPage;
    sort: string;
  }) => <div data-sort={sort}>리뷰 {reviews.items.length}개</div>,
}));

vi.mock("./_components/ProductFeatures", () => ({
  ProductFeatures: ({ images }: { images: string[] }) => (
    <div>상세 이미지 {images.length}장</div>
  ),
}));

import ProductDetailPage from "./page";

const buildProduct = (overrides?: Partial<Product>): Product =>
  ({
    id: "product-1",
    title: "봄맞이 청첩장",
    description: "봄 시즌 한정 모바일 청첩장 템플릿입니다.",
    thumbnail: "https://example.com/thumb.jpg",
    price: 10000,
    category: "invitation",
    subCategory: "mobile-wedding-invitation",
    isPremium: false,
    isFeatured: false,
    priority: 0,
    discount: { discountType: "rate", value: 0 },
    status: "active",
    likesCount: 0,
    featureIds: [],
    images: ["https://example.com/detail.jpg"],
    isLiked: false,
    discountedPrice: 10000,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    deletedAt: null,
    ...overrides,
  }) as Product;

const emptyReviews: ReviewListPage = { items: [], nextCursor: null };

const buildParams = () =>
  Promise.resolve({ category: "invitation", id: "product-1" });
const buildSearchParams = (
  value: Record<string, string | string[] | undefined> = {},
) => Promise.resolve(value);

describe("상품 상세 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAuthMock.mockResolvedValue(null);
    listProductReviewsMock.mockResolvedValue(emptyReviews);
  });

  it("상품이 없으면 notFound를 호출하고 이후 리뷰 조회는 하지 않는다", async () => {
    findProductMock.mockResolvedValue(null);

    await expect(
      ProductDetailPage({
        params: buildParams(),
        searchParams: buildSearchParams(),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(listProductReviewsMock).not.toHaveBeenCalled();
  });

  it("로그인 세션이 없으면 사용자 id 없이 상품을 조회한다", async () => {
    findProductMock.mockResolvedValue(buildProduct());

    await ProductDetailPage({
      params: buildParams(),
      searchParams: buildSearchParams(),
    });

    expect(findProductMock).toHaveBeenCalledWith("product-1", undefined);
  });

  it("로그인 세션이 있으면 좋아요 여부를 알 수 있게 사용자 id로 상품을 조회한다", async () => {
    findProductMock.mockResolvedValue(buildProduct());
    getAuthMock.mockResolvedValue({
      role: "USER",
      email: "a@x.com",
      userId: "user-1",
    });

    await ProductDetailPage({
      params: buildParams(),
      searchParams: buildSearchParams(),
    });

    expect(findProductMock).toHaveBeenCalledWith("product-1", "user-1");
  });

  it("로그인 세션이 있으면 viewerUserId를 포함해 리뷰를 조회한다", async () => {
    findProductMock.mockResolvedValue(buildProduct());
    getAuthMock.mockResolvedValue({
      role: "USER",
      email: "a@x.com",
      userId: "user-1",
    });

    await ProductDetailPage({
      params: buildParams(),
      searchParams: buildSearchParams(),
    });

    expect(listProductReviewsMock.mock.calls[0]?.[0]).toStrictEqual({
      productId: "product-1",
      sort: "LATEST",
      viewerUserId: "user-1",
    });
  });

  it("세션이 없으면 viewerUserId 없이 리뷰를 조회한다", async () => {
    findProductMock.mockResolvedValue(buildProduct());

    await ProductDetailPage({
      params: buildParams(),
      searchParams: buildSearchParams(),
    });

    expect(listProductReviewsMock.mock.calls[0]?.[0]).toStrictEqual({
      productId: "product-1",
      sort: "LATEST",
    });
  });

  it("searchParams의 sort/reviewCursor를 검증해 리뷰 조회에 그대로 전달한다", async () => {
    findProductMock.mockResolvedValue(buildProduct());

    await ProductDetailPage({
      params: buildParams(),
      searchParams: buildSearchParams({
        sort: "RATING_HIGH",
        reviewCursor: "cursor-abc",
      }),
    });

    expect(listProductReviewsMock).toHaveBeenCalledWith(
      expect.objectContaining({ sort: "RATING_HIGH", cursor: "cursor-abc" }),
    );
  });

  it("sort가 없으면 LATEST를 기본값으로 사용한다", async () => {
    findProductMock.mockResolvedValue(buildProduct());

    await ProductDetailPage({
      params: buildParams(),
      searchParams: buildSearchParams(),
    });

    expect(listProductReviewsMock).toHaveBeenCalledWith(
      expect.objectContaining({ sort: "LATEST" }),
    );
  });

  it("조회한 상품/상세 이미지/리뷰/정렬을 각 구역에 전달한다", async () => {
    findProductMock.mockResolvedValue(buildProduct({ title: "봄맞이 청첩장" }));
    listProductReviewsMock.mockResolvedValue({
      items: [
        {
          id: "review-1",
          productId: "product-1",
          authorName: "김*준",
          rating: 5,
          content: "좋아요",
          images: [],
          isOwner: false,
          createdAt: new Date("2026-08-20T00:00:00.000Z"),
          updatedAt: new Date("2026-08-20T00:00:00.000Z"),
        },
      ],
      nextCursor: null,
    } satisfies ReviewListPage);

    render(
      await ProductDetailPage({
        params: buildParams(),
        searchParams: buildSearchParams({ sort: "RATING_HIGH" }),
      }),
    );

    expect(screen.getByText("봄맞이 청첩장")).toBeInTheDocument();
    expect(screen.getByText("상세 이미지 1장")).toBeInTheDocument();
    expect(screen.getByText("리뷰 1개")).toHaveAttribute(
      "data-sort",
      "RATING_HIGH",
    );
  });
});
