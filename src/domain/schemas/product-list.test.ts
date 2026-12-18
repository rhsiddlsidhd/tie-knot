import { expect, it } from "vitest";

import { productListRequestSchema } from "./product-list";

it("상품 목록에서 하위 분류가 비어 있으면 상위 분류만 유지한다", () => {
  expect(
    productListRequestSchema.parse({ category: "favor", subCategory: "" }),
  ).toEqual({ category: "favor", subCategory: undefined });
});
