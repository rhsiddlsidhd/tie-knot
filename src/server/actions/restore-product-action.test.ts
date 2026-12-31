import "server-only";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/data/product", () => ({
  restoreProduct: vi.fn(),
}));

import { revalidatePath } from "next/cache";
import { restoreProduct } from "@/server/data/product";
import { restoreProductAction } from "./restore-product-action";

describe("restoreProductAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(restoreProduct).mockResolvedValue(undefined);
  });

  it("복구 성공 시 관리자 상품·휴지통과 /products 아래 전체, 홈을 재검증한다", async () => {
    const result = await restoreProductAction("product-1");

    expect(restoreProduct).toHaveBeenCalledWith("product-1");
    // 복구로 서브카테고리가 다시 가용해지면 홈에 링크가 나타나야 한다.
    expect(vi.mocked(revalidatePath).mock.calls).toHaveLength(4);
    expect(vi.mocked(revalidatePath).mock.calls).toEqual(
      expect.arrayContaining([
        ["/admin/products"],
        ["/admin/deleted-products"],
        ["/(public)/products", "layout"],
        ["/"],
      ]),
    );
    expect(result.success).toBe(true);
  });

  it("서비스가 실패하면 재검증하지 않고 원본 메시지를 숨긴 에러를 반환한다", async () => {
    vi.mocked(restoreProduct).mockRejectedValue(new Error("boom"));

    const result = await restoreProductAction("product-1");

    expect(revalidatePath).not.toHaveBeenCalled();
    expect(result).toEqual({
      success: false,
      error: {
        status: 500,
        message: "서버에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.",
      },
    });
  });
});
