import { expect, it } from "vitest";

import { PRODUCT_TABLE_FILTERS } from "./table-filters";

it("상태 필터는 고를 수 있는 값과 한국어 이름을 차례대로 보여준다", () => {
  expect(PRODUCT_TABLE_FILTERS).toEqual([
    {
      param: "status",
      label: "상태",
      options: [
        { value: "active", label: "판매중" },
        { value: "inactive", label: "비활성" },
        { value: "soldOut", label: "품절" },
      ],
    },
  ]);
});
