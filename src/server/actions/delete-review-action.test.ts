import "server-only";
import { expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { deleteReviewAction } from "./delete-review-action";

vi.mock("@/server/data/review", () => ({
  deleteReviewForCurrentUserService: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

it("후기를 삭제하면 성공 메시지를 반환하고 내 주문을 갱신한다", async () => {
  const result = await deleteReviewAction("review-1");
  expect(result).toEqual({
    success: true,
    data: { message: "리뷰가 삭제되었습니다." },
  });
  expect(revalidatePath).toHaveBeenCalledWith("/my-orders");
});
