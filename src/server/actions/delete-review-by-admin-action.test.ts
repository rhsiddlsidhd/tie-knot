import "server-only";
import { beforeEach, expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { deleteAdminReview } from "@/server/data/review";
import { deleteReviewByAdminAction } from "./delete-review-by-admin-action";

vi.mock("@/server/data/review", () => ({
  deleteAdminReview: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
});

it("관리자가 후기를 삭제하면 성공 메시지를 반환하고 상품 상세와 관리자 후기 목록을 갱신한다", async () => {
  const result = await deleteReviewByAdminAction("review-2");
  expect(result).toEqual({
    success: true,
    data: { message: "리뷰가 삭제되었습니다." },
  });
  expect(vi.mocked(revalidatePath).mock.calls).toHaveLength(2);
  expect(vi.mocked(revalidatePath).mock.calls).toEqual(
    expect.arrayContaining([
      ["/(public)/products/[category]/[id]", "page"],
      ["/admin/reviews"],
    ]),
  );
});

it("후기 삭제가 실패하면 재검증하지 않는다", async () => {
  vi.mocked(deleteAdminReview).mockRejectedValueOnce(new Error("boom"));

  const result = await deleteReviewByAdminAction("review-2");

  expect(result.success).toBe(false);
  expect(revalidatePath).not.toHaveBeenCalled();
});
