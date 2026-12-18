import "server-only";
import { expect, it, vi } from "vitest";
import { createReviewAction } from "./create-review-action";

vi.mock("@/server/data/review", () => ({
  createReviewForCurrentUserService: vi.fn(),
}));

it("후기 평점이 5점을 넘으면 평점 오류를 반환한다", async () => {
  const form = new FormData();
  form.set("orderId", "order-1");
  form.set("content", "배송도 빠르고 정말 마음에 들어요");
  form.set("rating", "6");

  const result = await createReviewAction(null, form);
  expect(result).toMatchObject({
    success: false,
    error: {
      category: "VALIDATION",
      fieldErrors: { rating: [expect.any(String)] },
    },
  });
});
