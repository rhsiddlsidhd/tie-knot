import { expect, it } from "vitest";

import { updateReviewSchema } from "./review";

it("수정할 필드가 없는 후기 요청을 거부한다", () => {
  expect(updateReviewSchema.safeParse({ reviewId: "r1" }).success).toBe(false);
  expect(
    updateReviewSchema.safeParse({ reviewId: "r1", rating: 5 }).success,
  ).toBe(true);
});
