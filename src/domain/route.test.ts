import { expect, it } from "vitest";

import { ROUTES } from "./route";

it("상품 카테고리에 하위 분류를 지정한 경우에만 쿼리를 붙인다", () => {
  expect(ROUTES.products.byCategory("favor")).toBe("/products/favor");
  expect(ROUTES.products.byCategory("favor", "soap")).toBe(
    "/products/favor?subCategory=soap",
  );
});

it("휴지통은 최상위 관리자 경로 아래에 도메인별 하위 경로를 둔다", () => {
  expect(ROUTES.admin).toMatchObject({
    trash: { root: "/admin/trash", products: "/admin/trash/products" },
  });
});
