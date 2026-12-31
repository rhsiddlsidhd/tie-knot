import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { render, screen } from "@testing-library/react";
import type { RefObject } from "react";
import type { Product } from "@/domain/product";
import type { SubCategory } from "@/domain/product-category";
import { ProductCatalogView } from "./ProductCatalogView";
import { INVITATION_CATEGORY } from "@/domain/product-category";
import { DEFAULT_QUERY } from "../_utils/product-list-query";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const buildProduct = (overrides?: Partial<Product>): Product =>
  ({
    id: "product-1",
    title: "봄맞이 청첩장",
    description: "봄 시즌 한정 모바일 청첩장 템플릿입니다.",
    thumbnail: "https://example.com/thumb.jpg",
    price: 10000,
    category: INVITATION_CATEGORY,
    subCategory: "mobile-wedding-invitation",
    isFeatured: false,
    priority: 0,
    discount: { discountType: "rate", value: 0 },
    status: "active",
    likesCount: 0,
    discountedPrice: 10000,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    deletedAt: null,
    ...overrides,
  }) as Product;

// category는 object spread({...defaultProps})를 거치면 리터럴 타입이 string으로
// widen되는 TS의 알려진 동작(as const로 태그된 값만 spread에서 좁은 타입을 유지) 때문에
// 상수 참조 대신 리터럴에 직접 as const를 건다.
const defaultProps = {
  category: "invitation" as const,
  availableSubCategories: [] as SubCategory[],
  subCategory: "all" as const,
  query: DEFAULT_QUERY,
  onQueryChange: () => {},
  hasMore: false,
  isFiltered: false,
  onReset: () => {},
  isLoading: false,
  hasError: false,
  onRetry: () => {},
  sentinelRef: { current: null } as RefObject<HTMLDivElement | null>,
};

describe("ProductCatalogView", () => {
  it("할인된 상품은 할인가와 할인율을 보여준다", () => {
    render(
      <ProductCatalogView
        products={[
          buildProduct({ discount: { discountType: "rate", value: 0.3 } }),
        ]}
        {...defaultProps}
      />,
    );

    expect(screen.getByText("7,000원")).toBeInTheDocument();
    expect(screen.getByText("30% OFF")).toBeInTheDocument();
  });

  it("onQueryChange가 없으면 필터는 입력을 받지 않고 상품 링크는 누를 수 있다", () => {
    render(
      <ProductCatalogView
        products={[buildProduct()]}
        category="invitation"
        availableSubCategories={[]}
        subCategory="all"
        query={DEFAULT_QUERY}
        isFiltered={false}
        hasMore={false}
        isLoading={false}
        hasError={false}
      />,
    );

    expect(
      screen.getByRole("searchbox", { name: "상품 검색" }).closest("[inert]"),
    ).not.toBeNull();
    expect(
      screen.getByRole("link", { name: /봄맞이 청첩장/ }).closest("[inert]"),
    ).toBeNull();
  });

  it("조건에 맞는 상품이 없을 때 초기화 버튼을 누르면 onReset을 부른다", async () => {
    const onReset = vi.fn();
    render(
      <ProductCatalogView
        products={[]}
        {...defaultProps}
        isFiltered={true}
        onReset={onReset}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "필터 초기화" }));

    expect(onReset).toHaveBeenCalledOnce();
  });

  it("처음 불러오는 동안에는 상품이 없다는 안내를 보여주지 않는다", () => {
    render(
      <ProductCatalogView
        products={[]}
        {...defaultProps}
        isFiltered={true}
        isLoading={true}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("불러오는 중...");
    expect(
      screen.queryByText("조건에 맞는 상품이 없어요"),
    ).not.toBeInTheDocument();
  });

  it("검색창과 상품 카드를 함께 렌더링한다", () => {
    render(
      <ProductCatalogView products={[buildProduct()]} {...defaultProps} />,
    );

    expect(
      screen.getByRole("searchbox", { name: "상품 검색" }),
    ).toBeInTheDocument();
    expect(screen.getByText("봄맞이 청첩장")).toBeInTheDocument();
  });

  it("products는 이미 서버가 subCategory로 필터링한 값이라 그대로 전부 렌더링한다", () => {
    render(
      <ProductCatalogView
        products={[
          buildProduct({
            title: "봄맞이 청첩장",
            subCategory: "mobile-wedding-invitation",
          }),
          buildProduct({
            id: "product-2",
            title: "또 다른 청첩장",
            subCategory: "mobile-wedding-invitation",
          }),
        ]}
        {...defaultProps}
        subCategory="mobile-wedding-invitation"
        availableSubCategories={["mobile-wedding-invitation"]}
      />,
    );

    expect(screen.getByText("봄맞이 청첩장")).toBeInTheDocument();
    expect(screen.getByText("또 다른 청첩장")).toBeInTheDocument();
  });

  it("상품이 없는 서브카테고리면 안내와 카테고리 전체 목록 링크를 보여준다", () => {
    render(
      <ProductCatalogView
        products={[]}
        {...defaultProps}
        category="favor"
        subCategory="candle"
        availableSubCategories={["soap"]}
      />,
    );

    expect(screen.getByText("캔들 상품이 아직 없어요")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "답례품 전체 보기" }),
    ).toHaveAttribute("href", "/products/favor");
  });

  it("hasMore가 true면 더보기 sentinel을 렌더링한다", () => {
    render(
      <ProductCatalogView
        products={[buildProduct()]}
        {...defaultProps}
        hasMore={true}
      />,
    );

    expect(screen.getByTestId("load-more-sentinel")).toBeInTheDocument();
  });

  it("hasMore가 false면 더보기 sentinel을 렌더링하지 않는다", () => {
    render(
      <ProductCatalogView
        products={[buildProduct()]}
        {...defaultProps}
        hasMore={false}
      />,
    );

    expect(screen.queryByTestId("load-more-sentinel")).not.toBeInTheDocument();
  });

  it("isLoading가 true면 불러오는 중 안내 문구를 렌더링한다", () => {
    render(
      <ProductCatalogView
        products={[buildProduct()]}
        {...defaultProps}
        hasMore={true}
        isLoading={true}
      />,
    );

    expect(screen.getByText("불러오는 중...")).toBeInTheDocument();
  });
});
