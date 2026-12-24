import { expect, it } from "vitest";

import { USER_TABLE_FILTERS } from "./table-filters";

it("역할·상태 필터는 고를 수 있는 값과 한국어 이름을 차례대로 보여준다", () => {
  expect(USER_TABLE_FILTERS).toEqual([
    {
      param: "role",
      label: "역할",
      options: [
        { value: "USER", label: "일반회원" },
        { value: "ADMIN", label: "관리자" },
      ],
    },
    {
      param: "status",
      label: "상태",
      options: [
        { value: "active", label: "활동중" },
        { value: "withdrawn", label: "탈퇴" },
      ],
    },
  ]);
});
