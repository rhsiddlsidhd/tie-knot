import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { PublicProductListPage } from "@/domain/product";
import type { ProductCategory } from "@/domain/product-category";

const { listPublicProductsMock, listAvailableSubCategoriesMock } = vi.hoisted(
  () => ({
    listPublicProductsMock: vi.fn(),
    listAvailableSubCategoriesMock: vi.fn(),
  }),
);

vi.mock("@/server/data/product", () => ({
  listPublicProducts: listPublicProductsMock,
  listAvailableSubCategories: listAvailableSubCategoriesMock,
}));

vi.mock("./_components/ProductCatalog", () => ({
  ProductCatalog: ({
    firstPage,
    availableCategories,
  }: {
    firstPage: PublicProductListPage;
    availableCategories: ProductCategory[];
  }) => (
    <div>
      products={firstPage.items.length}:categories=
      {availableCategories.join(",")}
    </div>
  ),
}));

import AllProductsPage, * as pageModule from "./page";

describe("전체 상품 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listAvailableSubCategoriesMock.mockResolvedValue([
      { category: "favor", subCategory: "candle" },
      { category: "favor", subCategory: "soap" },
      { category: "ceremony", subCategory: "program-book" },
    ]);
    listPublicProductsMock.mockResolvedValue({
      items: [{ id: "product-1", title: "답례 캔들" }],
      nextCursor: null,
    });
  });

  it("600초마다 다시 만든다", () => {
    expect(pageModule).toHaveProperty("revalidate", 600);
  });

  it("동적 렌더링을 강제하지 않는다", () => {
    expect(Object.keys(pageModule)).not.toContain("dynamic");
  });

  it("카테고리 조건 없이 상품을 조회하고 공개 상품이 있는 카테고리를 한 번씩 넘긴다", async () => {
    render(await AllProductsPage());

    expect(listPublicProductsMock.mock.calls[0]?.[0]).toStrictEqual({});
    expect(
      screen.getByRole("heading", { level: 1, name: "전체 상품" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("products=1:categories=favor,ceremony"),
    ).toBeInTheDocument();
  });
});
