import { describe, it, expect } from "vitest";
import {
  adminReviewListQuerySchema,
  safeParseAdminReviewListQuery,
} from "./admin-review-list";

describe("safeParseAdminReviewListQuery", () => {
  it("목록 조건마다 첫 값을 읽고 숫자와 검색어를 정규화한다", () => {
    const params = new URLSearchParams(
      "page=3&page=4&limit=10&q=+card+&sort=createdAt&direction=desc",
    );
    expect(safeParseAdminReviewListQuery(params)).toStrictEqual({
      success: true,
      data: {
        page: 3,
        limit: 10,
        q: "card",
        sort: "createdAt",
        direction: "desc",
      },
    });
  });

  it("검색어가 101자면 거부한다", () => {
    const params = new URLSearchParams({ q: "가".repeat(101) });
    expect(safeParseAdminReviewListQuery(params).success).toBe(false);
  });

  it("허용되지 않은 정렬 키를 거부한다", () => {
    const params = new URLSearchParams("sort=content");
    expect(safeParseAdminReviewListQuery(params).success).toBe(false);
  });

  it("빈 조건을 undefined로 정규화한다", () => {
    const params = new URLSearchParams("page=&limit=&q=&sort=&direction=");
    expect(safeParseAdminReviewListQuery(params)).toStrictEqual({
      success: true,
      data: {
        page: undefined,
        limit: undefined,
        q: undefined,
        sort: undefined,
        direction: undefined,
      },
    });
  });
});

const parse = (input: Record<string, unknown>) =>
  adminReviewListQuerySchema.safeParse(input);

describe("adminReviewListQuerySchema", () => {
  it("생략한 목록 조건은 서비스에서 기본값을 적용할 수 있게 비워 둔다", () => {
    const query = adminReviewListQuerySchema.parse({});
    expect(query.page).toBeUndefined();
    expect(query.limit).toBeUndefined();
    expect(query.direction).toBeUndefined();
  });

  it("검색어 앞뒤 공백을 제거한다", () => {
    const result = parse({ q: "  김철수  " });

    expect(result.success && result.data.q).toBe("김철수");
  });

  it("빈 검색어는 조건 없음으로 정규화한다", () => {
    expect(adminReviewListQuerySchema.parse({ q: "" }).q).toBeUndefined();
    expect(adminReviewListQuerySchema.parse({ q: "   " }).q).toBeUndefined();
  });

  it("검색어가 100자를 넘으면 거부한다", () => {
    expect(parse({ q: "가".repeat(101) }).success).toBe(false);
  });

  it("offset과 정렬 입력을 정규화한다", () => {
    expect(
      parse({ page: "2", limit: "20", sort: "rating", direction: "asc" }).data,
    ).toMatchObject({ page: 2, limit: 20, sort: "rating", direction: "asc" });
  });

  it("허용되지 않은 sort를 거부한다", () => {
    expect(parse({ sort: "content" }).success).toBe(false);
  });

  it("더 이상 지원하지 않는 rating 필터를 전달하지 않는다", () => {
    expect(
      adminReviewListQuerySchema.parse({ rating: "4" }),
    ).not.toHaveProperty("rating");
  });
});
