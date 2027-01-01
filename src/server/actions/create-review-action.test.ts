import "server-only";
import { beforeEach, expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { createReview } from "@/server/data/review";
import { createReviewAction } from "./create-review-action";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/data/review", () => ({
  createReview: vi.fn(),
}));

const buildForm = (rating: string) => {
  const form = new FormData();
  form.set("orderId", "order-1");
  form.set("content", "배송도 빠르고 정말 마음에 들어요");
  form.set("rating", rating);
  return form;
};

beforeEach(() => {
  vi.clearAllMocks();
});

it("후기 평점이 5점을 넘으면 평점 오류를 반환한다", async () => {
  const result = await createReviewAction(null, buildForm("6"));
  expect(result).toMatchObject({
    success: false,
    error: {
      status: 400,
      errors: { rating: [expect.any(String)] },
    },
  });
  expect(revalidatePath).not.toHaveBeenCalled();
});

it("후기를 등록하면 상품 상세와 내 주문을 재검증한다", async () => {
  const result = await createReviewAction(null, buildForm("5"));

  expect(result.success).toBe(true);
  expect(vi.mocked(revalidatePath).mock.calls).toHaveLength(2);
  expect(vi.mocked(revalidatePath).mock.calls).toEqual(
    expect.arrayContaining([
      ["/(public)/products/[category]/[id]", "page"],
      ["/my-orders"],
    ]),
  );
});

it("후기 등록이 실패하면 재검증하지 않는다", async () => {
  vi.mocked(createReview).mockRejectedValueOnce(new Error("boom"));

  const result = await createReviewAction(null, buildForm("5"));

  expect(result.success).toBe(false);
  expect(revalidatePath).not.toHaveBeenCalled();
});
