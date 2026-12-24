import "server-only";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/data/product", () => ({
  deleteProductAsAdminService: vi.fn(),
}));

import { revalidatePath } from "next/cache";
import { deleteProductAsAdminService } from "@/server/data/product";
import { ROUTES } from "@/domain/route";
import { deleteProductAction } from "./delete-product-action";

describe("deleteProductAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(deleteProductAsAdminService).mockResolvedValue(undefined);
  });

  it("삭제 성공 시 관리자 상품·휴지통·공개 목록과 홈을 재검증한다", async () => {
    const result = await deleteProductAction("product-1");

    expect(deleteProductAsAdminService).toHaveBeenCalledWith("product-1");
    // 마지막 공개 상품이 사라지면 그 서브카테고리 링크가 죽는다 — 홈의 카테고리
    // 둘러보기와 헤더 nav가 같은 조회를 쓰므로 홈까지 재검증한다.
    expect(revalidatePath).toHaveBeenCalledWith(ROUTES.home);
    expect(revalidatePath).toHaveBeenCalledWith(ROUTES.products.root);
    expect(revalidatePath).toHaveBeenCalledWith(ROUTES.admin.products.root);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/deleted-products");
    expect(result.success).toBe(true);
  });

  it("서비스가 실패하면 재검증하지 않고 원본 메시지를 숨긴 에러를 반환한다", async () => {
    vi.mocked(deleteProductAsAdminService).mockRejectedValue(new Error("boom"));

    const result = await deleteProductAction("product-1");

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
