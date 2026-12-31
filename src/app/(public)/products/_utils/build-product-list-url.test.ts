import { describe, expect, it } from "vitest";
import { buildProductListUrl } from "./build-product-list-url";

describe("buildProductListUrl", () => {
  it("분류, 커서, 조건을 API 주소에 담는다", () => {
    expect(
      buildProductListUrl({
        category: "favor",
        subCategory: "soap",
        cursor: "next",
        query: { q: "a", sort: "POPULAR", price: "10k-30k" },
      }),
    ).toBe(
      "/api/products?category=favor&subCategory=soap&cursor=next&q=a&sort=POPULAR&price=10k-30k",
    );
  });

  it("분류와 커서가 없고 조건이 기본값이면 쿼리를 붙이지 않는다", () => {
    expect(
      buildProductListUrl({
        query: { q: "", sort: "RECOMMENDED", price: "ALL" },
      }),
    ).toBe("/api/products");
  });
});
