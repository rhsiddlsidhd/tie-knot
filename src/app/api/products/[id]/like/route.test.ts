// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/domain/error";

vi.mock("@/server/data/product", () => ({
  getProductLike: vi.fn(),
}));

import { getProductLike } from "@/server/data/product";
import { GET } from "./route";

const requestProductLike = (id: string) =>
  GET(new Request(`http://localhost/api/products/${id}/like`), {
    params: Promise.resolve({ id }),
  });

describe("GET /api/products/[id]/like", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("주소의 상품에 내가 좋아요를 눌렀는지 200으로 리턴한다", async () => {
    vi.mocked(getProductLike).mockResolvedValue({ isLiked: true });

    const res = await requestProductLike("product-1");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      success: true,
      data: { isLiked: true },
    });
    expect(getProductLike).toHaveBeenCalledWith("product-1");
  });

  it.each([
    { condition: "로그인하지 않았으면", code: "UNAUTHENTICATED", status: 401 },
    { condition: "상품이 없으면", code: "NOT_FOUND", status: 404 },
  ] as const)("$condition $status를 리턴한다", async ({ code, status }) => {
    vi.mocked(getProductLike).mockRejectedValue(new AppError(code, "실패"));

    const res = await requestProductLike("product-1");

    expect(res.status).toBe(status);
    expect(await res.json()).toEqual({
      success: false,
      error: { status, message: "실패" },
    });
  });
});
