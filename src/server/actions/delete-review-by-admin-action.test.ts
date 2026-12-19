import "server-only";
import { expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { deleteReviewByAdminAction } from "./delete-review-by-admin-action";

vi.mock("@/server/data/review", () => ({
  deleteReviewByAdminService: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

it("관리자가 후기를 삭제하면 성공 메시지를 반환하고 관리자 후기 목록을 갱신한다", async () => {
  const result = await deleteReviewByAdminAction("review-2");
  expect(result).toEqual({
    success: true,
    data: { message: "리뷰가 삭제되었습니다." },
  });
  expect(revalidatePath).toHaveBeenCalledWith("/admin/reviews");
});
