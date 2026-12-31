import { existsSync } from "node:fs";
import { expect, it, vi } from "vitest";

import { PRODUCT_TABLE_COLUMNS } from "./table-columns";

vi.mock("@/server/actions/update-product-status-action", () => ({
  updateProductStatusAction: vi.fn(),
}));

it("상품명 셀은 실제로 있는 수정 화면으로 이동하고 행 id가 들어갈 자리를 둔다", () => {
  const column = PRODUCT_TABLE_COLUMNS.find(({ key }) => key === "title");

  expect(column?.cell).toMatchObject({
    type: "link",
    href: "/admin/products/{id}/edit",
  });
  expect(existsSync("src/app/(admin)/admin/products/[id]/edit/page.tsx")).toBe(
    true,
  );
});

it("타입 열은 추천 배지만 보여준다", () => {
  const column = PRODUCT_TABLE_COLUMNS.find(({ label }) => label === "타입");

  expect(column).toMatchObject({
    key: "isFeatured",
    cell: { type: "badges", items: [{ key: "isFeatured", label: "추천" }] },
  });
});
