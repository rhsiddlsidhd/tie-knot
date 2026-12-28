import { assert, describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { SWRInfiniteKeyLoader } from "swr/infinite";
import type { Product, PublicProductListPage } from "@/domain/product";

const { useSWRInfiniteMock, usePremiumFeatureMock } = vi.hoisted(() => ({
  useSWRInfiniteMock:
    vi.fn<
      (
        getKey: SWRInfiniteKeyLoader<PublicProductListPage, string | null>,
      ) => unknown
    >(),
  usePremiumFeatureMock: vi.fn(),
}));

vi.mock("swr/infinite", () => ({ default: useSWRInfiniteMock }));
vi.mock("@/client/fetcher", () => ({ fetcher: vi.fn() }));
vi.mock("@/client/hooks/usePremiumFeature", () => ({
  usePremiumFeature: usePremiumFeatureMock,
}));

vi.mock("./ProductCatalogView", () => ({
  ProductCatalogView: ({
    products,
    category,
    premiumFeatures,
    availableSubCategories,
    subCategory,
    hasMore,
    isLoadingMore,
  }: {
    products: { title: string }[];
    category: string;
    premiumFeatures: { label: string }[];
    availableSubCategories: string[];
    subCategory: string;
    hasMore: boolean;
    isLoadingMore: boolean;
  }) => (
    <div>
      <span data-testid="category">{category}</span>
      <span data-testid="sub-category">{subCategory}</span>
      <span data-testid="available-sub-categories">
        {availableSubCategories.join(",")}
      </span>
      <span data-testid="premium-count">{premiumFeatures.length}</span>
      <span data-testid="has-more">{String(hasMore)}</span>
      <span data-testid="is-loading-more">{String(isLoadingMore)}</span>
      {products.map((p) => (
        <div key={p.title}>{p.title}</div>
      ))}
    </div>
  ),
}));

import { ProductCatalog } from "./ProductCatalog";
import { INVITATION_CATEGORY } from "@/domain/product-category";

const buildProduct = (overrides?: Partial<Product>): Product =>
  ({ title: "봄맞이 청첩장", ...overrides }) as Product;

const buildPage = (
  overrides?: Partial<PublicProductListPage>,
): PublicProductListPage => ({
  items: [buildProduct()],
  nextCursor: null,
  ...overrides,
});

describe("ProductCatalog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    usePremiumFeatureMock.mockReturnValue({ premiumFeatures: [] });
  });

  it("firstPage를 fallbackData로 useSWRInfinite에 넘기고, 누적된 모든 페이지의 items를 View에 전달한다", () => {
    useSWRInfiniteMock.mockReturnValue({
      data: undefined,
      size: 1,
      setSize: vi.fn(),
      isValidating: false,
    });

    const firstPage = buildPage({
      items: [buildProduct()],
      nextCursor: "cursor-1",
    });

    render(
      <ProductCatalog
        firstPage={firstPage}
        category={INVITATION_CATEGORY}
        availableSubCategories={["mobile-wedding-invitation"]}
        initialSubCategory="mobile-wedding-invitation"
      />,
    );

    expect(screen.getByTestId("category")).toHaveTextContent(
      INVITATION_CATEGORY,
    );
    expect(screen.getByTestId("sub-category")).toHaveTextContent(
      "mobile-wedding-invitation",
    );
    expect(screen.getByTestId("available-sub-categories")).toHaveTextContent(
      "mobile-wedding-invitation",
    );
    expect(screen.getByTestId("has-more")).toHaveTextContent("true");
    expect(screen.getByText("봄맞이 청첩장")).toBeInTheDocument();

    expect(useSWRInfiniteMock).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      expect.objectContaining({
        fallbackData: [firstPage],
        revalidateFirstPage: false,
        revalidateOnMount: false,
      }),
    );
  });

  it("SWR이 여러 페이지를 반환하면 items를 flatMap으로 누적한다", () => {
    useSWRInfiniteMock.mockReturnValue({
      data: [
        buildPage({
          items: [buildProduct({ title: "1페이지" })],
          nextCursor: "cursor-2",
        }),
        buildPage({
          items: [buildProduct({ title: "2페이지" })],
          nextCursor: null,
        }),
      ],
      size: 2,
      setSize: vi.fn(),
      isValidating: false,
    });

    render(
      <ProductCatalog
        firstPage={buildPage()}
        category={INVITATION_CATEGORY}
        availableSubCategories={[]}
        initialSubCategory="all"
      />,
    );

    expect(screen.getByText("1페이지")).toBeInTheDocument();
    expect(screen.getByText("2페이지")).toBeInTheDocument();
    expect(screen.getByTestId("has-more")).toHaveTextContent("false");
  });

  it("getKey는 첫 페이지에서 category/subCategory 쿼리를 담은 key를 만든다", () => {
    useSWRInfiniteMock.mockReturnValue({
      data: undefined,
      size: 1,
      setSize: vi.fn(),
      isValidating: false,
    });

    render(
      <ProductCatalog
        firstPage={buildPage()}
        category="favor"
        availableSubCategories={["candle"]}
        initialSubCategory="candle"
      />,
    );

    const [call] = useSWRInfiniteMock.mock.calls;
    assert.isDefined(call);
    const [getKey] = call;

    expect(getKey(0, null)).toBe(
      "/api/products?category=favor&subCategory=candle",
    );
  });

  it("getKey는 이전 페이지의 nextCursor를 다음 페이지 key에 담고, nextCursor가 없으면 null을 리턴한다", () => {
    useSWRInfiniteMock.mockReturnValue({
      data: undefined,
      size: 1,
      setSize: vi.fn(),
      isValidating: false,
    });

    render(
      <ProductCatalog
        firstPage={buildPage()}
        category={INVITATION_CATEGORY}
        availableSubCategories={[]}
        initialSubCategory="all"
      />,
    );

    const [call] = useSWRInfiniteMock.mock.calls;
    assert.isDefined(call);
    const [getKey] = call;

    expect(getKey(1, buildPage({ nextCursor: "cursor-9" }))).toBe(
      `/api/products?category=${INVITATION_CATEGORY}&cursor=cursor-9`,
    );
    expect(getKey(1, buildPage({ nextCursor: null }))).toBeNull();
  });

  it("category가 없으면 key에 category 파라미터를 넣지 않는다", () => {
    useSWRInfiniteMock.mockReturnValue({
      data: undefined,
      size: 1,
      setSize: vi.fn(),
      isValidating: false,
    });

    render(
      <ProductCatalog
        firstPage={buildPage()}
        availableCategories={["favor"]}
      />,
    );

    const [call] = useSWRInfiniteMock.mock.calls;
    assert.isDefined(call);
    const [getKey] = call;

    expect(getKey(0, null)).toBe("/api/products");
    expect(getKey(1, buildPage({ nextCursor: "cursor-9" }))).toBe(
      "/api/products?cursor=cursor-9",
    );
  });
});
