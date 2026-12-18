import { expect, it } from "vitest";

import { EDITABLE_PRODUCT_STATUS_OPTIONS } from "./product";

it("관리자가 선택할 수 있는 상태에서 삭제됨을 제외한다", () => {
  expect(EDITABLE_PRODUCT_STATUS_OPTIONS).toEqual([
    { value: "active", label: "판매중" },
    { value: "inactive", label: "비활성" },
    { value: "soldOut", label: "품절" },
  ]);
});
