import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { Product, PublicProductList } from "@/domain/product";

vi.mock("next/navigation", async () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: (await import("@test/support/setup/use-url-search-params"))
    .useUrlSearchParams,
}));

import { CategoryProductCatalog } from "./CategoryProductCatalog";

const initialList: PublicProductList = {
  items: [
    {
      id: "product-1",
      title: "소이 캔들",
      thumbnail: "https://example.com/thumb.jpg",
      price: 10000,
      category: "favor",
      subCategory: "candle",
      isFeatured: false,
      discount: { discountType: "rate", value: 0 },
      likesCount: 0,
    } as Product,
  ],
  nextCursor: null,
};

describe("CategoryProductCatalog", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/products/favor");
  });

  it("subCategory가 있으면 소분류 이름을 제목으로 쓴다", () => {
    render(
      <CategoryProductCatalog
        initialList={initialList}
        category="favor"
        subCategory="candle"
        availableSubCategories={["candle"]}
      />,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "캔들" }),
    ).toBeInTheDocument();
  });

  it("subCategory가 없으면 대분류 이름을 제목으로 쓴다", () => {
    render(
      <CategoryProductCatalog
        initialList={initialList}
        category="favor"
        availableSubCategories={["candle"]}
      />,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "답례품" }),
    ).toBeInTheDocument();
  });

  it("받은 첫 페이지의 상품을 보여준다", () => {
    render(
      <CategoryProductCatalog
        initialList={initialList}
        category="favor"
        availableSubCategories={["candle"]}
      />,
    );

    expect(screen.getByText("소이 캔들")).toBeInTheDocument();
  });
});
