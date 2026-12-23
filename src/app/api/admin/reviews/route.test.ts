// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { AppError } from "@/domain/error";
import type { AdminReviewListPage } from "@/domain/review";

vi.mock("@/server/data/auth", () => ({ requireAdmin: vi.fn() }));
vi.mock("@/server/data/review", () => ({
  listAdminReviews: vi.fn(),
}));
import { requireAdmin } from "@/server/data/auth";
import { listAdminReviews } from "@/server/data/review";
import { GET } from "./route";

const request = (query = "") =>
  new NextRequest(`http://localhost/api/admin/reviews${query}`);
const emptyPage: AdminReviewListPage = {
  items: [],
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
};

describe("GET /api/admin/reviews", () => {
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
    expect(listAdminReviews).not.toHaveBeenCalled();
  });
  it("형식 오류를 400으로 반환한다", async () => {
    expect((await GET(request("?sort=content"))).status).toBe(400);
  });
  it("검색어가 101자면 400과 검색어 필드 오류를 반환한다", async () => {
    const response = await GET(request(`?q=${"a".repeat(101)}`));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      success: false,
      error: {
        category: "VALIDATION",
        message: "요청 값을 확인해주세요.",
        fieldErrors: { q: ["검색어는 100자 이하로 입력해주세요."] },
      },
    });
    expect(listAdminReviews).not.toHaveBeenCalled();
  });
  it("정규화한 요청으로 서비스를 호출한다", async () => {
    vi.mocked(listAdminReviews).mockResolvedValue(emptyPage);
    await GET(
      request("?page=2&limit=20&q=%20item%20&sort=rating&direction=asc"),
    );
    expect(listAdminReviews).toHaveBeenCalledWith({
      page: 2,
      limit: 20,
      q: "item",
      sort: "rating",
      direction: "asc",
    });
  });

  it("빈 검색어를 페이지와 동일하게 조건 없음으로 전달한다", async () => {
    vi.mocked(listAdminReviews).mockResolvedValue(emptyPage);
    await GET(request("?page=2&q=+&sort=rating&direction=asc"));
    expect(vi.mocked(listAdminReviews).mock.calls[0]?.[0]).toStrictEqual({
      page: 2,
      limit: undefined,
      q: undefined,
      sort: "rating",
      direction: "asc",
    });
  });

  it("지원하지 않는 rating 파라미터는 서비스에 전달하지 않는다", async () => {
    vi.mocked(listAdminReviews).mockResolvedValue(emptyPage);
    await GET(request("?rating=5"));
    expect(listAdminReviews).toHaveBeenCalledWith({
      page: undefined,
      limit: undefined,
      q: undefined,
      sort: undefined,
      direction: undefined,
    });
  });
});
