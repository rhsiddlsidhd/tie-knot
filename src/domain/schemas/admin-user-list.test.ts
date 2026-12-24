import { describe, it, expect } from "vitest";
import {
  adminUserListQuerySchema,
  safeParseAdminUserListQuery,
} from "./admin-user-list";

const parse = (input: Record<string, unknown>) =>
  adminUserListQuerySchema.safeParse(input);

describe("adminUserListQuerySchema", () => {
  it("생략한 목록 조건은 서비스에서 기본값을 적용할 수 있게 비워 둔다", () => {
    const query = adminUserListQuerySchema.parse({});
    expect(query.page).toBeUndefined();
    expect(query.limit).toBeUndefined();
    expect(query.direction).toBeUndefined();
  });

  it("검색어 앞뒤 공백을 제거한다", () => {
    const result = parse({ q: "  김철수  " });

    expect(result.success && result.data.q).toBe("김철수");
  });

  it("빈 검색어는 조건 없음으로 정규화한다", () => {
    expect(adminUserListQuerySchema.parse({ q: "" }).q).toBeUndefined();
    expect(adminUserListQuerySchema.parse({ q: "   " }).q).toBeUndefined();
  });

  it("검색어가 100자를 넘으면 거부한다", () => {
    expect(parse({ q: "가".repeat(101) }).success).toBe(false);
  });

  it("검색어와 역할 필터를 함께 통과시킨다", () => {
    const result = parse({ q: "김철수", role: "ADMIN" });

    expect(result.success && result.data).toMatchObject({
      q: "김철수",
      role: "ADMIN",
    });
  });

  it("허용되지 않은 역할은 거부한다", () => {
    expect(parse({ role: "SUPERADMIN" }).success).toBe(false);
  });

  it("탈퇴 여부 필터를 통과시킨다", () => {
    const result = parse({ status: "withdrawn" });

    expect(result.success && result.data.status).toBe("withdrawn");
  });

  it("허용되지 않은 status를 거부한다", () => {
    expect(parse({ status: "banned" }).success).toBe(false);
  });

  it("offset과 정렬 입력을 정규화한다", () => {
    expect(
      parse({ page: "2", limit: "20", sort: "name", direction: "asc" }).data,
    ).toMatchObject({ page: 2, limit: 20, sort: "name", direction: "asc" });
  });

  it("허용되지 않은 sort를 거부한다", () => {
    expect(parse({ sort: "email" }).success).toBe(false);
  });
});

describe("safeParseAdminUserListQuery", () => {
  it("URL의 목록 조건을 읽어 정규화한다", () => {
    const params = new URLSearchParams(
      "page=3&limit=20&q=+kim+&role=ADMIN&status=withdrawn&sort=name&direction=asc",
    );
    expect(safeParseAdminUserListQuery(params)).toStrictEqual({
      success: true,
      data: {
        page: 3,
        limit: 20,
        q: "kim",
        role: "ADMIN",
        status: "withdrawn",
        sort: "name",
        direction: "asc",
      },
    });
  });

  it.each(["role=OWNER", "status=banned"])(
    "허용되지 않은 필터(%s)를 거부한다",
    (query) => {
      expect(
        safeParseAdminUserListQuery(new URLSearchParams(query)).success,
      ).toBe(false);
    },
  );
});
