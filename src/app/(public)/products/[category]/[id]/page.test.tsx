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
    productId,
    firstReviews,
  }: {
    productId?: string;
    firstReviews?: ReviewListPage;
  }) => (
    <div data-product-id={productId}>리뷰 {firstReviews?.items.length}개</div>
  ),
}));

vi.mock("./_components/ProductFeatures", () => ({
  ProductFeatures: ({ images }: { images: string[] }) => (
    <div>상세 이미지 {images.length}장</div>
  ),
}));

import ProductDetailPage, * as pageModule from "./page";

const buildProduct = (overrides?: Partial<Product>): Product =>
  ({
    id: "product-1",
    title: "봄맞이 청첩장",
    description: "봄 시즌 한정 모바일 청첩장 템플릿입니다.",
    thumbnail: "https://example.com/thumb.jpg",
    price: 10000,
    category: "invitation",
    subCategory: "mobile-wedding-invitation",
    isFeatured: false,
    priority: 0,
    discount: { discountType: "rate", value: 0 },
    status: "active",
    likesCount: 0,
    images: ["https://example.com/detail.jpg"],
    discountedPrice: 10000,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    deletedAt: null,
    ...overrides,
  }) as Product;

const emptyReviews: ReviewListPage = { items: [], nextCursor: null };

// 페이지는 params만 받는다. 주소의 조건이 넘어와도 읽지 않는지 확인하려고 함께 넣는다.
const renderPage = () => {
  const props = {
    params: Promise.resolve({ category: "invitation", id: "product-1" }),
    searchParams: Promise.resolve({
      sort: "RATING_HIGH",
      reviewCursor: "cursor-abc",
    }),
  };
  return ProductDetailPage(props);
};

describe("상품 상세 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAuthMock.mockResolvedValue({
      role: "USER",
      email: "a@x.com",
      userId: "user-1",
    });
    listProductReviewsMock.mockResolvedValue(emptyReviews);
    findProductMock.mockResolvedValue(buildProduct());
  });

  it("상품이 없으면 notFound를 호출하고 이후 리뷰 조회는 하지 않는다", async () => {
    findProductMock.mockResolvedValue(null);

    await expect(renderPage()).rejects.toThrow("NEXT_NOT_FOUND");

    expect(listProductReviewsMock).not.toHaveBeenCalled();
  });

  it("상품은 회원 정보 없이 조회한다", async () => {
    await renderPage();

    expect(findProductMock.mock.calls).toStrictEqual([["product-1"]]);
  });

  it("로그인 세션을 읽지 않는다", async () => {
    await renderPage();

    expect(getAuthMock).not.toHaveBeenCalled();
  });

  it("주소의 조건과 회원 정보 없이 상품의 첫 리뷰를 조회한다", async () => {
    await renderPage();

    expect(listProductReviewsMock.mock.calls).toStrictEqual([
      [{ productId: "product-1" }],
    ]);
  });

  it("조회한 상품과 상세 이미지, 첫 리뷰를 각 구역에 전달한다", async () => {
    listProductReviewsMock.mockResolvedValue({
      items: [
        {
          id: "review-1",
          productId: "product-1",
          authorName: "김*준",
          rating: 5,
          content: "좋아요",
          images: [],
          createdAt: new Date("2026-08-20T00:00:00.000Z"),
          updatedAt: new Date("2026-08-20T00:00:00.000Z"),
        },
      ],
      nextCursor: null,
    } satisfies ReviewListPage);

    render(await renderPage());

    expect(screen.getByText("봄맞이 청첩장")).toBeInTheDocument();
    expect(screen.getByText("상세 이미지 1장")).toBeInTheDocument();
    expect(screen.getByText("리뷰 1개")).toHaveAttribute(
      "data-product-id",
      "product-1",
    );
  });

  it("600초마다 다시 만든다", () => {
    expect(pageModule).toHaveProperty("revalidate", 600);
  });

  it("빌드할 때는 상품 화면을 만들지 않는다", async () => {
    const { generateStaticParams } = pageModule as {
      generateStaticParams?: () => unknown;
    };

    expect(await generateStaticParams?.()).toEqual([]);
  });

  it("동적 렌더링을 강제하지 않는다", () => {
    expect(Object.keys(pageModule)).not.toContain("dynamic");
  });
});
