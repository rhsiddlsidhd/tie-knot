import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { PublicProductListPage } from "@/domain/product";
import {
  isProductCategory,
  isSubCategoryOf,
  type ProductCategory,
  type SubCategory,
} from "@/domain/product-category";

const { listPublicProductsMock, listAvailableSubCategoriesMock, notFoundMock } =
  vi.hoisted(() => ({
    listPublicProductsMock: vi.fn(),
    listAvailableSubCategoriesMock: vi.fn(),
    notFoundMock: vi.fn(() => {
      throw new Error("NEXT_NOT_FOUND");
    }),
  }));

vi.mock("@/server/data/product", () => ({
  listPublicProducts: listPublicProductsMock,
  listAvailableSubCategories: listAvailableSubCategoriesMock,
}));
vi.mock("next/navigation", () => ({ notFound: notFoundMock }));

vi.mock("../../../_components/ProductCatalog", () => ({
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

import SubCategoryProductsPage, * as pageModule from "./page";

const { generateMetadata } = pageModule;

const buildProps = (category: string, subCategory: string) => ({
  params: Promise.resolve({ category, subCategory }),
});

describe("상품 소분류 목록 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listAvailableSubCategoriesMock.mockResolvedValue([]);
    listPublicProductsMock.mockResolvedValue({ items: [], nextCursor: null });
  });

  it("600초마다 다시 만든다", () => {
    expect(pageModule).toHaveProperty("revalidate", 600);
  });

  it("동적 렌더링을 강제하지 않는다", () => {
    expect(Object.keys(pageModule)).not.toContain("dynamic");
  });

  it("빌드 목록에 없는 주소도 요청을 받아 page가 판단한다", () => {
    expect(Object.keys(pageModule)).not.toContain("dynamicParams");
  });

  it("짝이 맞는 소분류 20개의 화면을 겹치지 않게 빌드할 때 만든다", async () => {
    const { generateStaticParams } = pageModule as {
      generateStaticParams?: () =>
        | { category: string; subCategory: string }[]
        | Promise<{ category: string; subCategory: string }[]>;
    };

    const params = (await generateStaticParams?.()) ?? [];

    expect(params).toHaveLength(20);
    expect(
      new Set(
        params.map(({ category, subCategory }) => `${category}/${subCategory}`),
      ).size,
    ).toBe(20);
    expect(
      params.filter(
        ({ category, subCategory }) =>
          !isProductCategory(category) ||
          !isSubCategoryOf(category, subCategory),
      ),
    ).toEqual([]);
  });

  it("대분류와 소분류의 짝이 맞으면 그 소분류로 상품을 조회한다", async () => {
    await SubCategoryProductsPage(buildProps("favor", "candle"));

    expect(listPublicProductsMock).toHaveBeenCalledWith({
      category: "favor",
      subCategory: "candle",
    });
  });

  it("조회한 상품을 그 소분류를 고른 목록으로 보여준다", async () => {
    listAvailableSubCategoriesMock.mockResolvedValue([
      { category: "favor", subCategory: "candle" },
    ]);
    listPublicProductsMock.mockResolvedValue({
      items: [{ id: "product-1", title: "소이 캔들" }],
      nextCursor: null,
    });

    render(await SubCategoryProductsPage(buildProps("favor", "candle")));

    expect(
      screen.getByText(
        "category=favor:products=1:available=candle:initial=candle",
      ),
    ).toBeInTheDocument();
  });

  it("상품이 없는 소분류도 그 소분류를 유지해 목록의 안내로 넘긴다", async () => {
    listAvailableSubCategoriesMock.mockResolvedValue([
      { category: "favor", subCategory: "soap" },
    ]);

    render(await SubCategoryProductsPage(buildProps("favor", "candle")));

    expect(notFoundMock).not.toHaveBeenCalled();
    expect(
      screen.getByText(
        "category=favor:products=0:available=soap:initial=candle",
      ),
    ).toBeInTheDocument();
  });

  it.each([
    ["invalid-category", "candle"],
    ["invitation", "candle"],
    ["favor", "unknown"],
    ["favor", "candlex"],
  ])(
    "%s/sub/%s는 notFound를 호출하고 상품을 조회하지 않는다",
    async (category, subCategory) => {
      await expect(
        SubCategoryProductsPage(buildProps(category, subCategory)),
      ).rejects.toThrow("NEXT_NOT_FOUND");

      expect(listPublicProductsMock).not.toHaveBeenCalled();
    },
  );

  it("문서 제목은 소분류 이름이다", async () => {
    await expect(
      generateMetadata(buildProps("favor", "candle")),
    ).resolves.toMatchObject({ title: "캔들" });
  });

  it.each([
    ["invalid-category", "candle"],
    ["invitation", "candle"],
    ["favor", "candlex"],
  ])("%s/sub/%s의 문서 정보는 비어 있다", async (category, subCategory) => {
    await expect(
      generateMetadata(buildProps(category, subCategory)),
    ).resolves.toEqual({});
  });
});
