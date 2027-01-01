import "server-only";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/data/product", () => ({
  updateProductStatus: vi.fn(),
}));

import { revalidatePath } from "next/cache";
import { updateProductStatus } from "@/server/data/product";
import { updateProductStatusAction } from "./update-product-status-action";

describe("updateProductStatusAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(updateProductStatus).mockResolvedValue({
      category: "invitation",
    } as Awaited<ReturnType<typeof updateProductStatus>>);
  });

  it("수정 가능한 상태면 서비스에 전달하고 관리자 목록과 /products 아래 전체, 홈을 재검증한다", async () => {
    const result = await updateProductStatusAction("product-1", "inactive");

    expect(updateProductStatus).toHaveBeenCalledWith("product-1", "inactive");
    // 상태 전환은 카테고리 nav의 가용 서브카테고리 집합을 바꾼다 — 홈도 함께
    // 재검증해야 ISR 주기(600초)가 끝날 때까지 죽은 링크가 남지 않는다.
    expect(vi.mocked(revalidatePath).mock.calls).toHaveLength(3);
    expect(vi.mocked(revalidatePath).mock.calls).toEqual(
      expect.arrayContaining([
        ["/admin/products"],
        ["/(public)/products", "layout"],
        ["/"],
      ]),
    );
    expect(result.success).toBe(true);
  });

  it("deleted 상태는 삭제 전용 흐름을 우회하지 못하게 거부한다", async () => {
    const result = await updateProductStatusAction("product-1", "deleted");

    expect(result).toEqual({
      success: false,
      error: {
        status: 400,
        message: "변경할 수 없는 상품 상태입니다.",
      },
    });
    expect(updateProductStatus).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("알 수 없는 상태를 서비스 호출 전에 거부한다", async () => {
    const result = await updateProductStatusAction("product-1", "archived");

    expect(result.success).toBe(false);
    expect(updateProductStatus).not.toHaveBeenCalled();
  });

  it("서비스가 실패하면 재검증하지 않는다", async () => {
    vi.mocked(updateProductStatus).mockRejectedValueOnce(new Error("boom"));

    const result = await updateProductStatusAction("product-1", "inactive");

    expect(result.success).toBe(false);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
