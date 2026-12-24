import "server-only";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/server/data/product", () => ({
  incrementProductViews: vi.fn(),
}));

import { AppError } from "@/domain/error";
import { incrementProductViews } from "@/server/data/product";
import { incrementProductViewsAction } from "./increment-product-views-action";

describe("incrementProductViewsAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("조회수를 올리면 성공 응답을 돌려준다", async () => {
    vi.mocked(incrementProductViews).mockResolvedValue(undefined);

    const result = await incrementProductViewsAction("product-1");

    expect(incrementProductViews).toHaveBeenCalledWith("product-1");
    expect(result).toEqual({ success: true, data: null });
  });

  it("상품이 없으면 NOT_FOUND 응답을 돌려준다", async () => {
    vi.mocked(incrementProductViews).mockRejectedValue(
      new AppError("NOT_FOUND", "상품을 찾을 수 없습니다."),
    );

    const result = await incrementProductViewsAction("not-a-valid-id");

    expect(result).toMatchObject({
      success: false,
      error: { category: "NOT_FOUND" },
    });
  });
});
