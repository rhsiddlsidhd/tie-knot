// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { AppError } from "@/domain/error";

vi.mock("@/server/data/product", () => ({ findProduct: vi.fn() }));
vi.mock("@/server/data/review", () => ({
  listProductReviews: vi.fn(),
}));

import type { Product } from "@/domain/product";
import { findProduct } from "@/server/data/product";
import { listProductReviews } from "@/server/data/review";
import { GET } from "./route";

const requestReviews = (query: string) =>
  GET(new NextRequest(`http://localhost/api/products/p1/reviews${query}`), {
    params: Promise.resolve({ id: "p1" }),
  });

const emptyList = { items: [], nextCursor: null };

describe("GET /api/products/[id]/reviews", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(findProduct).mockResolvedValue({ id: "p1" } as Product);
    vi.mocked(listProductReviews).mockResolvedValue(emptyList);
  });

  it("주소의 상품과 정렬, 커서로 조회한 리뷰를 200으로 리턴한다", async () => {
    const res = await requestReviews("?sort=RATING_LOW&cursor=abc");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, data: emptyList });
    expect(vi.mocked(listProductReviews).mock.calls).toStrictEqual([
      [{ productId: "p1", sort: "RATING_LOW", cursor: "abc" }],
    ]);
  });

  it.each(["", "?sort=&cursor="])(
    "조건이 비어 있으면(%s) 상품만 넘긴다",
    async (query) => {
      const res = await requestReviews(query);

      expect(res.status).toBe(200);
      expect(vi.mocked(listProductReviews).mock.calls).toStrictEqual([
        [{ productId: "p1" }],
      ]);
    },
  );

  it("모르는 정렬이면 400을 리턴하고 조회하지 않는다", async () => {
    const res = await requestReviews("?sort=POPULAR");

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      error: { status: 400 },
    });
    expect(listProductReviews).not.toHaveBeenCalled();
  });

  it("조회가 실패하면 오류에 맞는 상태 코드를 리턴한다", async () => {
    vi.mocked(listProductReviews).mockRejectedValue(
      new AppError("INTERNAL", "DB 오류"),
    );

    const res = await requestReviews("");

    expect(res.status).toBe(500);
    expect((await res.json()).success).toBe(false);
  });
});
