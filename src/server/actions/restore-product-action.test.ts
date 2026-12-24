import "server-only";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/data/product", () => ({
  restoreProductAsAdminService: vi.fn(),
}));

import { revalidatePath } from "next/cache";
import { restoreProductAsAdminService } from "@/server/data/product";
import { ROUTES } from "@/domain/route";
import { restoreProductAction } from "./restore-product-action";

describe("restoreProductAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(restoreProductAsAdminService).mockResolvedValue(undefined);
  });

  it("복구 성공 시 관리자 상품·휴지통·공개 목록과 홈을 재검증한다", async () => {
    const result = await restoreProductAction("product-1");

    expect(restoreProductAsAdminService).toHaveBeenCalledWith("product-1");
    // 복구로 서브카테고리가 다시 가용해지면 홈에 링크가 나타나야 한다.
    expect(revalidatePath).toHaveBeenCalledWith(ROUTES.home);
    expect(revalidatePath).toHaveBeenCalledWith(ROUTES.products.root);
    expect(revalidatePath).toHaveBeenCalledWith(ROUTES.admin.products.root);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/deleted-products");
    expect(result.success).toBe(true);
  });

  it("서비스가 실패하면 재검증하지 않고 원본 메시지를 숨긴 에러를 반환한다", async () => {
    vi.mocked(restoreProductAsAdminService).mockRejectedValue(
      new Error("boom"),
    );

    const result = await restoreProductAction("product-1");

    expect(revalidatePath).not.toHaveBeenCalled();
    expect(result).toEqual({
      success: false,
      error: {
        category: "INTERNAL",
        message: "서버에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.",
      },
    });
  });
});
