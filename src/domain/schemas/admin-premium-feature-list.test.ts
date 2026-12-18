import { describe, expect, it } from "vitest";
import { adminPremiumFeatureListRequestSchema } from "./admin-premium-feature-list";

describe("adminPremiumFeatureListRequestSchema", () => {
  it("목록 기본값을 적용한다", () => {
    expect(adminPremiumFeatureListRequestSchema.parse({})).toMatchObject({
      page: 1,
      limit: 10,
      direction: "desc",
    });
  });
  it("검색어와 offset·정렬 입력을 정규화한다", () => {
    expect(
      adminPremiumFeatureListRequestSchema.parse({
        page: "2",
        limit: "20",
        q: "  갤러리  ",
        sort: "additionalPrice",
        direction: "asc",
      }),
    ).toMatchObject({
      page: 2,
      limit: 20,
      q: "갤러리",
      sort: "additionalPrice",
      direction: "asc",
    });
  });
  it("허용되지 않은 sort를 거부한다", () => {
    expect(
      adminPremiumFeatureListRequestSchema.safeParse({ sort: "code" }).success,
    ).toBe(false);
  });

  it("status 필터를 통과시킨다", () => {
    expect(
      adminPremiumFeatureListRequestSchema.parse({ status: "inactive" }),
    ).toMatchObject({ status: "inactive" });
  });

  it("허용되지 않은 status를 거부한다", () => {
    expect(
      adminPremiumFeatureListRequestSchema.safeParse({ status: "pending" })
        .success,
    ).toBe(false);
  });
});
