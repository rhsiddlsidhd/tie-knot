import { describe, expect, it } from "vitest";
import {
  adminPremiumFeatureListQuerySchema,
  safeParseAdminPremiumFeatureListQuery,
} from "./admin-premium-feature-list";

const parse = (input: Record<string, unknown>) =>
  adminPremiumFeatureListQuerySchema.safeParse(input);

describe("adminPremiumFeatureListQuerySchema", () => {
  it("생략한 목록 조건은 서비스에서 기본값을 적용할 수 있게 비워 둔다", () => {
    const query = adminPremiumFeatureListQuerySchema.parse({});
    expect(query.page).toBeUndefined();
    expect(query.limit).toBeUndefined();
    expect(query.direction).toBeUndefined();
  });

  it("검색어와 offset·정렬 입력을 정규화한다", () => {
    expect(
      parse({
        page: "2",
        limit: "20",
        q: "  갤러리  ",
        sort: "additionalPrice",
        direction: "asc",
      }).data,
    ).toMatchObject({
      page: 2,
      limit: 20,
      q: "갤러리",
      sort: "additionalPrice",
      direction: "asc",
    });
  });

  it("허용되지 않은 sort를 거부한다", () => {
    expect(parse({ sort: "code" }).success).toBe(false);
  });

  it.each(["active", "inactive"])("status 필터 %s를 통과시킨다", (status) => {
    expect(parse({ status }).data).toMatchObject({ status });
  });

  it("허용되지 않은 status를 거부한다", () => {
    expect(parse({ status: "pending" }).success).toBe(false);
  });
});

describe("safeParseAdminPremiumFeatureListQuery", () => {
  it("URL의 목록 조건을 읽어 정규화한다", () => {
    const params = new URLSearchParams(
      "page=3&limit=20&q=+gallery+&status=inactive&sort=label&direction=asc",
    );
    expect(safeParseAdminPremiumFeatureListQuery(params)).toStrictEqual({
      success: true,
      data: {
        page: 3,
        limit: 20,
        q: "gallery",
        status: "inactive",
        sort: "label",
        direction: "asc",
      },
    });
  });

  it("허용되지 않은 status 필터를 거부한다", () => {
    expect(
      safeParseAdminPremiumFeatureListQuery(
        new URLSearchParams("status=pending"),
      ).success,
    ).toBe(false);
  });
});
