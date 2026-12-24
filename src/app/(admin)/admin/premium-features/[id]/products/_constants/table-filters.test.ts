import { expect, it } from "vitest";

import { FEATURE_PRODUCT_BINDING_TABLE_FILTERS } from "./table-filters";

it("연결 여부 필터는 고를 수 있는 값과 한국어 이름을 차례대로 보여준다", () => {
  expect(FEATURE_PRODUCT_BINDING_TABLE_FILTERS).toEqual([
    {
      param: "attached",
      label: "연결 여부",
      options: [
        { value: "attached", label: "연결됨" },
        { value: "unattached", label: "미연결" },
      ],
    },
  ]);
});
