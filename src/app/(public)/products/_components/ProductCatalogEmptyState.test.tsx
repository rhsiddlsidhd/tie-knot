import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { ProductCatalogEmptyState } from "./ProductCatalogEmptyState";

describe("ProductCatalogEmptyState", () => {
  it("서브카테고리에만 상품이 없으면 서브카테고리 이름으로 안내하고 카테고리 전체 목록으로 연결한다", () => {
    render(
      <ProductCatalogEmptyState
        category="favor"
        subCategory="candle"
        hasCategoryProducts
      />,
    );

    expect(screen.getByText("캔들 상품이 아직 없어요")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "답례품 전체 보기" }),
    ).toHaveAttribute("href", "/products/favor");
  });

  it("서브카테고리와 카테고리 모두 상품이 없으면 전체 상품으로 연결한다", () => {
    render(
      <ProductCatalogEmptyState
        category="favor"
        subCategory="candle"
        hasCategoryProducts={false}
      />,
    );

    expect(screen.getByText("캔들 상품이 아직 없어요")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "전체 상품 보기" }),
    ).toHaveAttribute("href", "/products");
  });

  it("카테고리에 상품이 없으면 카테고리 이름으로 안내하고 전체 상품으로 연결한다", () => {
    render(
      <ProductCatalogEmptyState
        category="favor"
        subCategory="all"
        hasCategoryProducts={false}
      />,
    );

    expect(screen.getByText("답례품 상품이 아직 없어요")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "전체 상품 보기" }),
    ).toHaveAttribute("href", "/products");
  });
});
