import "server-only";
import { beforeEach, expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { deleteReview } from "@/server/data/review";
import { deleteReviewAction } from "./delete-review-action";

vi.mock("@/server/data/review", () => ({
  deleteReview: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
});

it("후기를 삭제하면 성공 메시지를 반환하고 상품 상세와 내 주문을 갱신한다", async () => {
  const result = await deleteReviewAction("review-1");
  expect(result).toEqual({
    success: true,
    data: { message: "리뷰가 삭제되었습니다." },
  });
  expect(vi.mocked(revalidatePath).mock.calls).toHaveLength(2);
  expect(vi.mocked(revalidatePath).mock.calls).toEqual(
    expect.arrayContaining([
      ["/(public)/products/[category]/[id]", "page"],
      ["/my-orders"],
    ]),
  );
});

it("후기 삭제가 실패하면 재검증하지 않는다", async () => {
  vi.mocked(deleteReview).mockRejectedValueOnce(new Error("boom"));

  const result = await deleteReviewAction("review-1");

  expect(result.success).toBe(false);
  expect(revalidatePath).not.toHaveBeenCalled();
});
