import { expect, it } from "vitest";

import { productReviewListQuerySchema } from "./product-review-list";

it("후기 정렬 기준은 유지하고 빈 커서는 제거한다", () => {
  expect(
    productReviewListQuerySchema.parse({ sort: "LATEST", reviewCursor: "" }),
  ).toEqual({ sort: "LATEST", reviewCursor: undefined });
});
