import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { PublicProductListPage } from "@/domain/product";
import type {
  AvailableSubCategory,
  ProductCategory,
  SubCategory,
} from "@/domain/product-category";

const {
  listPublicProductsMock,
  listAvailableSubCategoriesMock,
  notFoundMock,
  redirectMock,
} = vi.hoisted(() => ({
  listPublicProductsMock: vi.fn(),
  listAvailableSubCategoriesMock: vi.fn(),
  notFoundMock: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  redirectMock: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

vi.mock("@/server/data/product", () => ({
  listPublicProducts: listPublicProductsMock,
  listAvailableSubCategories: listAvailableSubCategoriesMock,
}));
vi.mock("next/navigation", () => ({
  notFound: notFoundMock,
  redirect: redirectMock,
}));

vi.mock("../_components/ProductCatalog", () => ({
  ProductCatalog: ({
    firstPage,
    category,
    availableSubCategories,
    initialSubCategory,
  }: {
    firstPage: PublicProductListPage;
    category: ProductCategory;
    availableSubCategories: SubCategory[];
    initialSubCategory: SubCategory | "all";
  }) => (
    <div>
      category={category}:products=
      {firstPage.items.length}:available={availableSubCategories.join(",")}
      :initial=
      {initialSubCategory}
    </div>
  ),
}));

import ProductsPage from "./page";

const emptyPage: PublicProductListPage = { items: [], nextCursor: null };

const buildParams = (category: string) => Promise.resolve({ category });
const buildSearchParams = (subCategory?: string | string[]) =>
  Promise.resolve(subCategory !== undefined ? { subCategory } : {});

const buildAvailable = (
  category: ProductCategory,
  subCategories: SubCategory[],
): AvailableSubCategory[] =>
  subCategories.map((subCategory) => ({ category, subCategory }));

describe("상품 카테고리 목록 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listAvailableSubCategoriesMock.mockResolvedValue([]);
    listPublicProductsMock.mockResolvedValue(emptyPage);
  });

  it("유효하지 않은 카테고리 세그먼트면 notFound를 호출하고 상품을 조회하지 않는다", async () => {
    await expect(
      ProductsPage({
        params: buildParams("invalid-category"),
        searchParams: buildSearchParams(),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(listAvailableSubCategoriesMock).not.toHaveBeenCalled();
    expect(listPublicProductsMock).not.toHaveBeenCalled();
  });

  it("유효한 카테고리면 그 카테고리의 사용 가능한 서브카테고리를 조회한다", async () => {
    await ProductsPage({
      params: buildParams("invitation"),
      searchParams: buildSearchParams(),
    });

    expect(listAvailableSubCategoriesMock).toHaveBeenCalledWith("invitation");
  });

  it("쿼리 subCategory에 공개 상품이 있으면 그 값으로 상품을 필터링해 조회한다", async () => {
    listAvailableSubCategoriesMock.mockResolvedValue(
      buildAvailable("invitation", ["mobile-wedding-invitation"]),
    );

    await ProductsPage({
      params: buildParams("invitation"),
      searchParams: buildSearchParams("mobile-wedding-invitation"),
    });

    expect(listPublicProductsMock).toHaveBeenCalledWith({
      category: "invitation",
      subCategory: "mobile-wedding-invitation",
    });
  });

  it("쿼리 subCategory가 없으면 subCategory 없이 전체 상품을 조회한다", async () => {
    listAvailableSubCategoriesMock.mockResolvedValue(
      buildAvailable("invitation", ["mobile-wedding-invitation"]),
    );

    await ProductsPage({
      params: buildParams("invitation"),
      searchParams: buildSearchParams(),
    });

    expect(listPublicProductsMock.mock.calls[0]?.[0]).toStrictEqual({
      category: "invitation",
    });
  });

  it("쿼리 subCategory에 공개 상품이 없어도 리다이렉트하지 않고 그 값을 유지한다", async () => {
    listAvailableSubCategoriesMock.mockResolvedValue(
      buildAvailable("favor", ["soap"]),
    );

    render(
      await ProductsPage({
        params: buildParams("favor"),
        searchParams: buildSearchParams("candle"),
      }),
    );

    expect(redirectMock).not.toHaveBeenCalled();
    expect(
      screen.getByText(
        "category=favor:products=0:available=soap:initial=candle",
      ),
    ).toBeInTheDocument();
  });

  it.each([
    { subCategory: "unknown", description: "없는 값" },
    {
      subCategory: "mobile-wedding-invitation",
      description: "다른 카테고리의 값",
    },
  ])(
    "쿼리 subCategory가 $description이면 쿼리를 떼고 리다이렉트한다",
    async ({ subCategory }) => {
      await expect(
        ProductsPage({
          params: buildParams("favor"),
          searchParams: buildSearchParams(subCategory),
        }),
      ).rejects.toThrow("NEXT_REDIRECT");

      expect(redirectMock).toHaveBeenCalledWith("/products/favor");
      expect(listPublicProductsMock).not.toHaveBeenCalled();
    },
  );

  it("쿼리 subCategory가 없으면 리다이렉트하지 않는다", async () => {
    listAvailableSubCategoriesMock.mockResolvedValue(
      buildAvailable("invitation", ["mobile-wedding-invitation"]),
    );

    await ProductsPage({
      params: buildParams("invitation"),
      searchParams: buildSearchParams(),
    });

    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("조회한 상품/서브카테고리와 카테고리 라벨을 표시한다", async () => {
    listAvailableSubCategoriesMock.mockResolvedValue(
      buildAvailable("invitation", ["mobile-wedding-invitation"]),
    );
    listPublicProductsMock.mockResolvedValue({
      items: [
        {
          id: "product-1",
          title: "봄맞이 청첩장",
        },
      ],
      nextCursor: null,
    });

    render(
      await ProductsPage({
        params: buildParams("invitation"),
        searchParams: buildSearchParams("mobile-wedding-invitation"),
      }),
    );

    expect(screen.getByRole("heading", { name: "초대장" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "category=invitation:products=1:available=mobile-wedding-invitation:initial=mobile-wedding-invitation",
      ),
    ).toBeInTheDocument();
  });
});
