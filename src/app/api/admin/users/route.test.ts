// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { AppError } from "@/domain/error";
import type { AdminUserListPage } from "@/domain/user";

vi.mock("@/server/data/auth", () => ({ requireAdmin: vi.fn() }));
vi.mock("@/server/data/user", () => ({ listAdminUsers: vi.fn() }));

import { requireAdmin } from "@/server/data/auth";
import { listAdminUsers } from "@/server/data/user";
import { GET } from "./route";

const request = (query = "") =>
  new NextRequest(`http://localhost/api/admin/users${query}`);
const emptyPage: AdminUserListPage = {
  items: [],
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
};

describe("GET /api/admin/users", () => {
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
    expect(listAdminUsers).not.toHaveBeenCalled();
  });

  it("형식 오류를 400으로 반환한다", async () => {
    expect((await GET(request("?role=OWNER"))).status).toBe(400);
    expect(listAdminUsers).not.toHaveBeenCalled();
  });

  it("생략한 조건은 비워 서비스에 전달한다", async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(emptyPage);
    await GET(request("?q=+"));
    expect(vi.mocked(listAdminUsers).mock.calls[0]?.[0]).toStrictEqual({
      page: undefined,
      limit: undefined,
      q: undefined,
      role: undefined,
      status: undefined,
      sort: undefined,
      direction: undefined,
    });
  });

  it("정규화한 요청으로 서비스를 호출한다", async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(emptyPage);
    await GET(
      request(
        "?page=2&limit=20&q=%20kim%20&role=ADMIN&sort=name&direction=asc",
      ),
    );
    expect(listAdminUsers).toHaveBeenCalledWith({
      page: 2,
      limit: 20,
      q: "kim",
      role: "ADMIN",
      sort: "name",
      direction: "asc",
    });
  });

  it("status 파라미터를 서비스에 그대로 전달한다", async () => {
    vi.mocked(listAdminUsers).mockResolvedValue(emptyPage);
    await GET(request("?status=withdrawn"));
    expect(listAdminUsers).toHaveBeenCalledWith(
      expect.objectContaining({ status: "withdrawn" }),
    );
  });

  it("허용되지 않은 status는 400을 반환한다", async () => {
    expect((await GET(request("?status=banned"))).status).toBe(400);
    expect(listAdminUsers).not.toHaveBeenCalled();
  });
});
