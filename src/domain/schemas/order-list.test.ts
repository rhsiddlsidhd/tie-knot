import { expect, it } from "vitest";

import { orderListRequestSchema } from "./order-list";

it("주문 목록의 빈 상태 필터를 해제하고 잘못된 상태는 거부한다", () => {
  expect(orderListRequestSchema.parse({ status: "" }).status).toBeUndefined();
  expect(orderListRequestSchema.safeParse({ status: "unknown" }).success).toBe(
    false,
  );
});
