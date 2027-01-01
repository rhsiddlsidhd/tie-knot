import "server-only";
import { beforeEach, expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { updateReview } from "@/server/data/review";
import { updateReviewAction } from "./update-review-action";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

vi.mock("@/server/data/review", () => ({
  updateReview: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

it("후기 ID만 보내면 변경할 내용이 없다는 오류를 반환한다", async () => {
  const form = new FormData();
  form.set("reviewId", "review-1");

  const result = await updateReviewAction(null, form);
  expect(result).toMatchObject({
    success: false,
    error: {
      status: 400,
      errors: { content: [expect.any(String)] },
    },
  });
});

it("평점만 수정하면 본문과 이미지는 변경 요청에서 생략한다", async () => {
  const form = new FormData();
  form.set("reviewId", "review-1");
  form.set("rating", "4");
  await updateReviewAction(null, form);
  expect(vi.mocked(updateReview).mock.calls[0]?.[0]).toStrictEqual({
    reviewId: "review-1",
    rating: 4,
  });
});

const buildRatingForm = () => {
  const form = new FormData();
  form.set("reviewId", "review-1");
  form.set("rating", "4");
  return form;
};

it("후기를 수정하면 상품 상세와 내 주문을 재검증한다", async () => {
  const result = await updateReviewAction(null, buildRatingForm());

  expect(result.success).toBe(true);
  expect(vi.mocked(revalidatePath).mock.calls).toHaveLength(2);
  expect(vi.mocked(revalidatePath).mock.calls).toEqual(
    expect.arrayContaining([
      ["/(public)/products/[category]/[id]", "page"],
      ["/my-orders"],
    ]),
  );
});

it("후기 수정이 실패하면 재검증하지 않는다", async () => {
  vi.mocked(updateReview).mockRejectedValueOnce(new Error("boom"));

  const result = await updateReviewAction(null, buildRatingForm());

  expect(result.success).toBe(false);
  expect(revalidatePath).not.toHaveBeenCalled();
});
