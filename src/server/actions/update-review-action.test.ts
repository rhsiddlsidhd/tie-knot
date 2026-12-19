import "server-only";
import { expect, it, vi } from "vitest";
import { updateReviewForCurrentUserService } from "@/server/data/review";
import { updateReviewAction } from "./update-review-action";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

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

it("평점만 수정하면 본문과 이미지는 변경 요청에서 생략한다", async () => {
  const form = new FormData();
  form.set("reviewId", "review-1");
  form.set("rating", "4");
  await updateReviewAction(null, form);
  expect(
    vi.mocked(updateReviewForCurrentUserService).mock.calls[0]?.[0],
  ).toStrictEqual({ reviewId: "review-1", rating: 4 });
});
