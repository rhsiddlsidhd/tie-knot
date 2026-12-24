import { expect, it } from "vitest";

import { ROUTES } from "./route";

it("상품 카테고리에 하위 분류를 지정한 경우에만 쿼리를 붙인다", () => {
  expect(ROUTES.products.byCategory("favor")).toBe("/products/favor");
  expect(ROUTES.products.byCategory("favor", "soap")).toBe(
    "/products/favor?subCategory=soap",
  );
});

it("삭제된 상품 목록은 휴지통 상위 경로 없이 관리자 경로 바로 아래에 둔다", () => {
  expect(ROUTES.admin.deletedProducts).toBe("/admin/deleted-products");
  expect(ROUTES.admin).not.toHaveProperty("trash");
});
