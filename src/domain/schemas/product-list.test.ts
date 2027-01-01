import { expect, it } from "vitest";

import { productListQuerySchema } from "./product-list";

it("상품 목록에서 하위 분류가 비어 있으면 상위 분류만 유지한다", () => {
  expect(
    productListQuerySchema.parse({ category: "favor", subCategory: "" }),
  ).toEqual({ category: "favor", subCategory: undefined });
});

it("검색어의 앞뒤 공백을 지우고 정렬과 가격대를 유지한다", () => {
  expect(
    productListQuerySchema.parse({
      q: "  캔들 ",
      sort: "PRICE_LOW",
      price: "30k-50k",
    }),
  ).toEqual({ q: "캔들", sort: "PRICE_LOW", price: "30k-50k" });
});

it("검색어, 정렬, 가격대가 비어 있으면 조건에서 뺀다", () => {
  expect(
    productListQuerySchema.parse({ q: "  ", sort: "", price: null }),
  ).toEqual({ q: undefined, sort: undefined, price: undefined });
});

it.each([
  { name: "모르는 정렬", query: { sort: "ALL" } },
  { name: "모르는 가격대", query: { price: "FREE" } },
  { name: "100자를 넘는 검색어", query: { q: "가".repeat(101) } },
])("$name 값은 거절한다", ({ query }) => {
  expect(productListQuerySchema.safeParse(query).success).toBe(false);
});
