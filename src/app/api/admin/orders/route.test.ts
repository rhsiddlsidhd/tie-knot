// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { AppError } from "@/domain/error";
import type { AdminOrderListPage } from "@/domain/order";

vi.mock("@/server/data/auth", () => ({ requireAdmin: vi.fn() }));
vi.mock("@/server/data/order", () => ({ listAdminOrders: vi.fn() }));

import { requireAdmin } from "@/server/data/auth";
import { listAdminOrders } from "@/server/data/order";
import { GET } from "./route";

const request = (query = "") =>
  new NextRequest(`http://localhost/api/admin/orders${query}`);
const emptyPage: AdminOrderListPage = {
  items: [],
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
};

describe("GET /api/admin/orders", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireAdmin).mockResolvedValue({
      userId: "1",
      role: "ADMIN",
      email: "a@x.com",
    });
  });

  it.each([
    ["UNAUTHENTICATED", 401],
    ["FORBIDDEN", 403],
  ] as const)("%s를 %i로 반환한다", async (category, status) => {
    vi.mocked(requireAdmin).mockRejectedValue(new AppError(category, "실패"));
    expect((await GET(request())).status).toBe(status);
    expect(listAdminOrders).not.toHaveBeenCalled();
  });

  it("형식 오류를 400으로 반환한다", async () => {
    expect((await GET(request("?limit=51"))).status).toBe(400);
    expect(listAdminOrders).not.toHaveBeenCalled();
  });

  it("허용되지 않은 상태 필터를 400으로 반환한다", async () => {
    expect((await GET(request("?status=REFUNDED"))).status).toBe(400);
    expect(listAdminOrders).not.toHaveBeenCalled();
  });

  it("생략한 조건은 비워 서비스에 전달한다", async () => {
    vi.mocked(listAdminOrders).mockResolvedValue(emptyPage);
    await GET(request("?q=+"));
    expect(vi.mocked(listAdminOrders).mock.calls[0]?.[0]).toStrictEqual({
      page: undefined,
      limit: undefined,
      q: undefined,
      status: undefined,
      sort: undefined,
      direction: undefined,
    });
  });

  it("정규화한 요청으로 서비스를 호출한다", async () => {
    vi.mocked(listAdminOrders).mockResolvedValue(emptyPage);
    await GET(
      request(
        "?page=2&limit=20&q=%20kim%20&status=CONFIRMED&sort=finalPrice&direction=asc",
      ),
    );
    expect(listAdminOrders).toHaveBeenCalledWith({
      page: 2,
      limit: 20,
      q: "kim",
      status: "CONFIRMED",
      sort: "finalPrice",
      direction: "asc",
    });
  });
});
