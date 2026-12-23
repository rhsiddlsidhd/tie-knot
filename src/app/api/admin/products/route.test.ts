// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { AppError } from "@/domain/error";
import type { AdminProductListPage } from "@/domain/product";

vi.mock("@/server/data/auth", () => ({ requireAdmin: vi.fn() }));
vi.mock("@/server/data/product", () => ({
  listAdminProducts: vi.fn(),
}));

import { requireAdmin } from "@/server/data/auth";
import { listAdminProducts } from "@/server/data/product";
import { GET } from "./route";

const buildRequest = (query = "") =>
  new NextRequest(`http://localhost/api/admin/products${query}`);

const emptyPage: AdminProductListPage = {
  items: [],
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
};

describe("GET /api/admin/products", () => {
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
      expect(listAdminProducts).not.toHaveBeenCalled();
    },
  );

  it("형식이 잘못된 요청은 400을 반환한다", async () => {
    const response = await GET(buildRequest("?page=0&sort=unknown"));

    expect(response.status).toBe(400);
    expect(listAdminProducts).not.toHaveBeenCalled();
  });

  it("생략한 조건은 비워 서비스에 전달한다", async () => {
    vi.mocked(listAdminProducts).mockResolvedValue(emptyPage);

    await GET(buildRequest("?q=+"));

    expect(vi.mocked(listAdminProducts).mock.calls[0]?.[0]).toStrictEqual({
      page: undefined,
      limit: undefined,
      q: undefined,
      status: undefined,
      sort: undefined,
      direction: undefined,
    });
  });

  it("정규화한 요청으로 서비스를 호출하고 휴지통·타입 조건은 전달하지 않는다", async () => {
    vi.mocked(listAdminProducts).mockResolvedValue(emptyPage);

    const response = await GET(
      buildRequest(
        "?page=2&limit=25&q=%20card%20&sort=price&direction=asc&status=inactive&softDeleted=true&type=premium",
      ),
    );

    expect(response.status).toBe(200);
    expect(vi.mocked(listAdminProducts).mock.calls[0]?.[0]).toStrictEqual({
      page: 2,
      limit: 25,
      q: "card",
      status: "inactive",
      sort: "price",
      direction: "asc",
    });
  });

  it("허용되지 않은 status는 400을 반환한다", async () => {
    const response = await GET(buildRequest("?status=deleted"));

    expect(response.status).toBe(400);
    expect(listAdminProducts).not.toHaveBeenCalled();
  });
});
