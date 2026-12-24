import { expect, it } from "vitest";

import { PREMIUM_FEATURE_TABLE_FILTERS } from "./table-filters";

it("상태 필터는 고를 수 있는 값과 한국어 이름을 차례대로 보여준다", () => {
  expect(PREMIUM_FEATURE_TABLE_FILTERS).toEqual([
    {
      param: "status",
      label: "상태",
      options: [
        { value: "active", label: "등록 가능" },
        { value: "inactive", label: "등록 중단" },
      ],
    },
  ]);
});
