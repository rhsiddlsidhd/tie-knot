import { describe, it, expect } from "vitest";
import {
  adminOrderListQuerySchema,
  safeParseAdminOrderListQuery,
} from "./admin-order-list";

const parse = (input: Record<string, unknown>) =>
  adminOrderListQuerySchema.safeParse(input);

describe("adminOrderListQuerySchema", () => {
  it("생략한 목록 조건은 서비스에서 기본값을 적용할 수 있게 비워 둔다", () => {
    const query = adminOrderListQuerySchema.parse({});
    expect(query.page).toBeUndefined();
    expect(query.limit).toBeUndefined();
    expect(query.direction).toBeUndefined();
  });

  it("검색어 앞뒤 공백을 제거한다", () => {
    const result = parse({ q: "  김철수  " });

    expect(result.success && result.data.q).toBe("김철수");
  });

  it("빈 검색어는 조건 없음으로 정규화한다", () => {
    expect(adminOrderListQuerySchema.parse({ q: "" }).q).toBeUndefined();
    expect(adminOrderListQuerySchema.parse({ q: "   " }).q).toBeUndefined();
  });

  it("검색어가 100자를 넘으면 거부한다", () => {
    expect(parse({ q: "가".repeat(101) }).success).toBe(false);
  });

  it("검색어와 상태 필터를 함께 통과시킨다", () => {
    const result = parse({ q: "김철수", status: "PENDING" });

    expect(result.success && result.data).toMatchObject({
      q: "김철수",
      status: "PENDING",
    });
  });

  it("허용되지 않은 상태는 거부한다", () => {
    expect(parse({ status: "NOT_A_STATUS" }).success).toBe(false);
  });

  it("offset과 정렬 입력을 정규화한다", () => {
    expect(
      parse({
        page: "2",
        limit: "25",
        sort: "finalPrice",
        direction: "asc",
      }).data,
    ).toMatchObject({
      page: 2,
      limit: 25,
      sort: "finalPrice",
      direction: "asc",
    });
  });

  it("허용되지 않은 sort를 거부한다", () => {
    expect(parse({ sort: "unknown" }).success).toBe(false);
  });
});

describe("safeParseAdminOrderListQuery", () => {
  it("URL의 목록 조건을 읽어 정규화한다", () => {
    const params = new URLSearchParams(
      "page=3&limit=20&q=+ORD-1+&status=CANCELLED&sort=createdAt&direction=asc",
    );
    expect(safeParseAdminOrderListQuery(params)).toStrictEqual({
      success: true,
      data: {
        page: 3,
        limit: 20,
        q: "ORD-1",
        status: "CANCELLED",
        sort: "createdAt",
        direction: "asc",
      },
    });
  });

  it("허용되지 않은 상태 필터를 거부한다", () => {
    const params = new URLSearchParams("status=REFUNDED");
    expect(safeParseAdminOrderListQuery(params).success).toBe(false);
  });
});
