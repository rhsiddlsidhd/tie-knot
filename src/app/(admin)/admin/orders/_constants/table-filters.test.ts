import { expect, it } from "vitest";

import { ORDER_TABLE_FILTERS } from "./table-filters";

it("주문 상태 필터는 고를 수 있는 값과 한국어 이름을 차례대로 보여준다", () => {
  expect(ORDER_TABLE_FILTERS).toEqual([
    {
      param: "status",
      label: "주문 상태",
      options: [
        { value: "PENDING", label: "주문대기" },
        { value: "CONFIRMED", label: "결제완료" },
        { value: "COMPLETED", label: "완료" },
        { value: "CANCELLED", label: "취소" },
      ],
    },
  ]);
});
