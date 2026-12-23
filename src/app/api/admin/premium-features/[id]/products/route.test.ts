// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { AppError } from "@/domain/error";
vi.mock("@/server/data/auth", () => ({ requireAdmin: vi.fn() }));
vi.mock("@/server/data/premium-feature", () => ({
  getPremiumFeatureService: vi.fn(),
}));
vi.mock("@/server/data/product", () => ({
  listAdminFeatureProductBindings: vi.fn(),
}));
import { requireAdmin } from "@/server/data/auth";
import { getPremiumFeatureService } from "@/server/data/premium-feature";
import { listAdminFeatureProductBindings } from "@/server/data/product";
import { GET } from "./route";

const id = "507f1f77bcf86cd799439011";
const request = (query = "") =>
  new NextRequest(
    `http://localhost/api/admin/premium-features/${id}/products${query}`,
  );
const context = (value = id) => ({ params: Promise.resolve({ id: value }) });
describe("GET /api/admin/premium-features/[id]/products", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireAdmin).mockResolvedValue({
      userId: "1",
      role: "ADMIN",
      email: "a@x.com",
    });
    vi.mocked(getPremiumFeatureService).mockResolvedValue([
      { _id: id } as never,
    ]);
    vi.mocked(listAdminFeatureProductBindings).mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
    });
  });
  it.each([
    ["UNAUTHENTICATED", 401],
    ["FORBIDDEN", 403],
  ] as const)("%s를 %i로 반환한다", async (category, status) => {
    vi.mocked(requireAdmin).mockRejectedValue(new AppError(category, "실패"));
    expect((await GET(request(), context())).status).toBe(status);
  });
  it("ObjectId 형식이 아니면 400을 반환한다", async () => {
    expect((await GET(request(), context("bad-id"))).status).toBe(400);
    expect(listAdminFeatureProductBindings).not.toHaveBeenCalled();
  });
  it("기능이 없으면 404를 반환한다", async () => {
    vi.mocked(getPremiumFeatureService).mockResolvedValue([]);
    expect((await GET(request(), context())).status).toBe(404);
  });
  it("정규화한 요청과 featureId로 서비스를 호출한다", async () => {
    await GET(
      request(
        "?page=2&limit=20&q=%20card%20&attached=unattached&sort=price&direction=asc",
      ),
      context(),
    );
    expect(
      vi.mocked(listAdminFeatureProductBindings).mock.calls[0],
    ).toStrictEqual([
      id,
      {
        page: 2,
        limit: 20,
        q: "card",
        attached: "unattached",
        sort: "price",
        direction: "asc",
      },
    ]);
  });

  it("생략한 조건은 비워 서비스에 전달한다", async () => {
    await GET(request("?q=+"), context());
    expect(
      vi.mocked(listAdminFeatureProductBindings).mock.calls[0],
    ).toStrictEqual([
      id,
      {
        page: undefined,
        limit: undefined,
        q: undefined,
        attached: undefined,
        sort: undefined,
        direction: undefined,
      },
    ]);
  });

  it("서비스 결과를 성공 응답으로 반환한다", async () => {
    const page = {
      items: [
        {
          _id: "p1",
          title: "봄 청첩장",
          price: 1000,
          status: "active" as const,
          attached: true,
        },
      ],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    };
    vi.mocked(listAdminFeatureProductBindings).mockResolvedValue(page);

    const response = await GET(request(), context());

    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({ success: true, data: page });
  });

  it.each(["?attached=yes", "?sort=status", "?page=0"])(
    "허용되지 않은 조건 %s는 400을 반환한다",
    async (query) => {
      expect((await GET(request(query), context())).status).toBe(400);
      expect(listAdminFeatureProductBindings).not.toHaveBeenCalled();
    },
  );
});
