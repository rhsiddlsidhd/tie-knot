import "server-only";
import { expect, it, vi } from "vitest";
import { updateReviewAction } from "./update-review-action";

vi.mock("@/server/data/review", () => ({
  updateReviewForCurrentUserService: vi.fn(),
}));

it("후기 ID만 보내면 변경할 내용이 없다는 오류를 반환한다", async () => {
  const form = new FormData();
  form.set("reviewId", "review-1");

  const result = await updateReviewAction(null, form);
  expect(result).toMatchObject({
    success: false,
    error: {
      category: "VALIDATION",
      fieldErrors: { content: [expect.any(String)] },
    },
  });
});
