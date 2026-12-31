import "server-only";
import { expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { toggleProductLikeAction } from "./toggle-product-like-action";

vi.mock("@/server/data/product", () => ({
  toggleProductLike: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

it("좋아요 변경에 성공하면 메시지를 반환하고 경로를 재검증하지 않는다", async () => {
  const result = await toggleProductLikeAction("product-1");
  expect(result).toEqual({
    success: true,
    data: { message: "좋아요 업데이트에 성공하였습니다." },
  });
  expect(revalidatePath).not.toHaveBeenCalled();
});
