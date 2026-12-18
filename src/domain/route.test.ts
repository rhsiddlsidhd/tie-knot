import { expect, it } from "vitest";

import { ROUTES } from "./route";

it("상품 카테고리에 하위 분류를 지정한 경우에만 쿼리를 붙인다", () => {
  expect(ROUTES.products.byCategory("favor")).toBe("/products/favor");
  expect(ROUTES.products.byCategory("favor", "soap")).toBe(
    "/products/favor?subCategory=soap",
  );
});
