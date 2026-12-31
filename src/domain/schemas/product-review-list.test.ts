import { expect, it } from "vitest";

import { productReviewListQuerySchema } from "./product-review-list";

it("후기 정렬 기준을 유지한다", () => {
  expect(productReviewListQuerySchema.parse({ sort: "RATING_HIGH" })).toEqual({
    sort: "RATING_HIGH",
  });
});

it("상세 화면의 옛 reviewCursor는 조건에서 버린다", () => {
  expect(
    productReviewListQuerySchema.parse({ reviewCursor: "cursor-abc" }),
  ).toEqual({});
});

it("API의 커서를 유지하고 빈 커서는 제거한다", () => {
  expect(productReviewListQuerySchema.parse({ cursor: "abc" })).toEqual({
    cursor: "abc",
  });
  expect(productReviewListQuerySchema.parse({ cursor: "" })).toEqual({
    cursor: undefined,
  });
});
