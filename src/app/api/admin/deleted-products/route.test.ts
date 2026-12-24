// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { AppError } from "@/domain/error";
import type { AdminProductList } from "@/domain/product";

vi.mock("@/server/data/auth", () => ({ requireAdmin: vi.fn() }));
vi.mock("@/server/data/product", () => ({
  listAdminDeletedProducts: vi.fn(),
}));

import { requireAdmin } from "@/server/data/auth";
import { listAdminDeletedProducts } from "@/server/data/product";
import { GET } from "./route";

const buildRequest = (query = "") =>
  new NextRequest(`http://localhost/api/admin/deleted-products${query}`);

const deletedProductList: AdminProductList = {
  items: [],
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
};

describe("GET /api/admin/deleted-products", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireAdmin).mockResolvedValue({
      userId: "admin-1",
      role: "ADMIN",
      email: "admin@example.com",
    });
  });

  it.each([
    ["UNAUTHENTICATED", 401],
    ["FORBIDDEN", 403],
  ] as const)(
    "관리자 인증 실패 %s를 %i로 반환한다",
    async (category, status) => {
      vi.mocked(requireAdmin).mockRejectedValue(
        new AppError(category, "관리자 인증 실패"),
      );

      const response = await GET(buildRequest());

      expect(response.status).toBe(status);
      expect(listAdminDeletedProducts).not.toHaveBeenCalled();
    },
  );

  it.each(["?page=0", "?sort=views"])(
    "형식이 잘못된 요청 %s는 400을 반환한다",
    async (query) => {
      const response = await GET(buildRequest(query));

      expect(response.status).toBe(400);
      expect(listAdminDeletedProducts).not.toHaveBeenCalled();
    },
  );

  it("정규화한 요청으로 휴지통 목록을 조회하고 상태 조건은 전달하지 않는다", async () => {
    vi.mocked(listAdminDeletedProducts).mockResolvedValue(deletedProductList);

    const response = await GET(
      buildRequest(
        "?page=2&limit=25&q=%20card%20&sort=deletedAt&direction=asc&status=inactive",
      ),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({
      success: true,
      data: deletedProductList,
    });
    expect(
      vi.mocked(listAdminDeletedProducts).mock.calls[0]?.[0],
    ).toStrictEqual({
      page: 2,
      limit: 25,
      q: "card",
      sort: "deletedAt",
      direction: "asc",
    });
  });
});
