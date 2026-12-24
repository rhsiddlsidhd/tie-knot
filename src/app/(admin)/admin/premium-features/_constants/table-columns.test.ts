import { existsSync } from "node:fs";
import { expect, it } from "vitest";

import { PREMIUM_FEATURE_TABLE_COLUMNS } from "./table-columns";

it("기능 이름 셀은 실제로 있는 수정 화면으로 이동하고 행 id가 들어갈 자리를 둔다", () => {
  const column = PREMIUM_FEATURE_TABLE_COLUMNS.find(
    ({ key }) => key === "label",
  );

  expect(column?.cell).toMatchObject({
    type: "link",
    href: "/admin/premium-features/{id}/edit",
  });
  expect(
    existsSync("src/app/(admin)/admin/premium-features/[id]/edit/page.tsx"),
  ).toBe(true);
});
