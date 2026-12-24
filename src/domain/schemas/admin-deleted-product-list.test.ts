import { describe, it, expect } from "vitest";
import {
  adminDeletedProductListQuerySchema,
  safeParseAdminDeletedProductListQuery,
} from "./admin-deleted-product-list";

const parse = (input: Record<string, unknown>) =>
  adminDeletedProductListQuerySchema.safeParse(input);

describe("adminDeletedProductListQuerySchema", () => {
  it("생략한 목록 조건은 서비스에서 기본값을 적용할 수 있게 비워 둔다", () => {
    const query = adminDeletedProductListQuerySchema.parse({});

    expect(query.page).toBeUndefined();
    expect(query.limit).toBeUndefined();
    expect(query.direction).toBeUndefined();
    expect(query.sort).toBeUndefined();
  });

  it("검색어 앞뒤 공백을 제거하고 빈 검색어는 조건 없음으로 정규화한다", () => {
    expect(parse({ q: "  청첩장  " }).data?.q).toBe("청첩장");
    expect(parse({ q: "   " }).data?.q).toBeUndefined();
  });

  it("검색어가 100자를 넘으면 거부한다", () => {
    expect(parse({ q: "가".repeat(101) }).success).toBe(false);
  });

  it.each(["deletedAt", "createdAt", "title", "price"])(
    "sort %s를 통과시킨다",
    (sort) => {
      expect(parse({ sort }).data).toMatchObject({ sort });
    },
  );

  it.each(["views", "likesCount", "salesCount", "priority", "unknown"])(
    "휴지통에서 쓰지 않는 sort %s를 거부한다",
    (sort) => {
      expect(parse({ sort }).success).toBe(false);
    },
  );
});

describe("safeParseAdminDeletedProductListQuery", () => {
  it("URL의 목록 조건을 읽어 정규화하고 상태 필터는 읽지 않는다", () => {
    const params = new URLSearchParams(
      "page=3&limit=20&q=+card+&sort=deletedAt&direction=asc&status=inactive",
    );

    expect(safeParseAdminDeletedProductListQuery(params)).toStrictEqual({
      success: true,
      data: {
        page: 3,
        limit: 20,
        q: "card",
        sort: "deletedAt",
        direction: "asc",
      },
    });
  });

  it("허용되지 않은 sort는 검증 실패로 반환한다", () => {
    expect(
      safeParseAdminDeletedProductListQuery(new URLSearchParams("sort=views"))
        .success,
    ).toBe(false);
  });
});
