import { describe, it, expect } from "vitest";
import {
  adminProductListQuerySchema,
  safeParseAdminProductListQuery,
} from "./admin-product-list";

const parse = (input: Record<string, unknown>) =>
  adminProductListQuerySchema.safeParse(input);

describe("adminProductListQuerySchema", () => {
  it("생략한 목록 조건은 서비스에서 기본값을 적용할 수 있게 비워 둔다", () => {
    const query = adminProductListQuerySchema.parse({});

    expect(query.page).toBeUndefined();
    expect(query.limit).toBeUndefined();
    expect(query.direction).toBeUndefined();
    expect(query.sort).toBeUndefined();
  });

  it("검색어 앞뒤 공백을 제거한다", () => {
    expect(parse({ q: "  청첩장  " }).data?.q).toBe("청첩장");
  });

  it("빈 검색어는 조건 없음으로 정규화한다", () => {
    expect(parse({ q: "" }).data?.q).toBeUndefined();
    expect(parse({ q: "   " }).data?.q).toBeUndefined();
  });

  it("검색어가 100자를 넘으면 거부한다", () => {
    expect(parse({ q: "가".repeat(101) }).success).toBe(false);
  });

  it.each(["active", "inactive", "soldOut"])(
    "status 필터 %s를 통과시킨다",
    (status) => {
      expect(parse({ status }).data).toMatchObject({ status });
    },
  );

  it("허용되지 않은 status를 거부한다", () => {
    expect(parse({ status: "deleted" }).success).toBe(false);
    expect(parse({ status: "NOT_A_STATUS" }).success).toBe(false);
  });

  it.each([
    "createdAt",
    "title",
    "price",
    "views",
    "likesCount",
    "salesCount",
    "priority",
  ])("sort %s를 통과시킨다", (sort) => {
    expect(parse({ sort }).data).toMatchObject({ sort });
  });

  it("삭제일 등 허용되지 않은 sort를 거부한다", () => {
    expect(parse({ sort: "deletedAt" }).success).toBe(false);
    expect(parse({ sort: "unknown" }).success).toBe(false);
  });
});

describe("safeParseAdminProductListQuery", () => {
  it("URL의 목록 조건을 읽어 정규화한다", () => {
    const params = new URLSearchParams(
      "page=3&limit=20&q=+card+&status=inactive&sort=price&direction=asc",
    );

    expect(safeParseAdminProductListQuery(params)).toStrictEqual({
      success: true,
      data: {
        page: 3,
        limit: 20,
        q: "card",
        status: "inactive",
        sort: "price",
        direction: "asc",
      },
    });
  });

  it("휴지통·타입 조건은 읽지 않는다", () => {
    const params = new URLSearchParams("softDeleted=true&type=premium");

    expect(safeParseAdminProductListQuery(params)).toStrictEqual({
      success: true,
      data: {
        page: undefined,
        limit: undefined,
        q: undefined,
        status: undefined,
        sort: undefined,
        direction: undefined,
      },
    });
  });

  it("허용되지 않은 status 필터를 거부한다", () => {
    expect(
      safeParseAdminProductListQuery(new URLSearchParams("status=deleted"))
        .success,
    ).toBe(false);
  });
});
