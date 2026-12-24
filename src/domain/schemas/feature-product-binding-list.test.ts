import { describe, it, expect } from "vitest";
import {
  featureProductBindingListQuerySchema,
  safeParseFeatureProductBindingListQuery,
} from "./feature-product-binding-list";

const parse = (input: Record<string, unknown>) =>
  featureProductBindingListQuerySchema.safeParse(input);

describe("featureProductBindingListQuerySchema", () => {
  it("생략한 목록 조건은 서비스에서 기본값을 적용할 수 있게 비워 둔다", () => {
    const query = featureProductBindingListQuerySchema.parse({});
    expect(query.page).toBeUndefined();
    expect(query.limit).toBeUndefined();
    expect(query.direction).toBeUndefined();
  });

  it("검색어 앞뒤 공백을 제거한다", () => {
    const result = parse({ q: "  봄맞이  " });

    expect(result.success && result.data.q).toBe("봄맞이");
  });

  // URL은 "값 없음"을 빈 문자열로도 표현한다(`?q=`) — 검색 해제와 같은 의미다.
  it("빈 검색어는 조건 없음으로 정규화한다", () => {
    expect(
      featureProductBindingListQuerySchema.parse({ q: "" }).q,
    ).toBeUndefined();
    expect(
      featureProductBindingListQuerySchema.parse({ q: "   " }).q,
    ).toBeUndefined();
  });

  it("검색어가 100자를 넘으면 거부한다", () => {
    const result = parse({ q: "가".repeat(101) });

    expect(result.success).toBe(false);
  });

  it("offset과 정렬 입력을 정규화한다", () => {
    expect(
      parse({ page: "2", limit: "20", sort: "price", direction: "asc" }).data,
    ).toMatchObject({ page: 2, limit: 20, sort: "price", direction: "asc" });
  });

  it("허용되지 않은 sort를 거부한다", () => {
    expect(parse({ sort: "status" }).success).toBe(false);
  });

  it("연결 여부 필터를 통과시킨다", () => {
    const result = parse({ attached: "unattached" });

    expect(result.success && result.data.attached).toBe("unattached");
  });

  it("허용되지 않은 attached를 거부한다", () => {
    expect(parse({ attached: "yes" }).success).toBe(false);
  });
});

describe("safeParseFeatureProductBindingListQuery", () => {
  it("URL의 목록 조건을 읽어 정규화한다", () => {
    const params = new URLSearchParams(
      "page=3&limit=20&q=+봄+&attached=attached&sort=title&direction=asc",
    );
    expect(safeParseFeatureProductBindingListQuery(params)).toStrictEqual({
      success: true,
      data: {
        page: 3,
        limit: 20,
        q: "봄",
        attached: "attached",
        sort: "title",
        direction: "asc",
      },
    });
  });

  it("허용되지 않은 attached 필터를 거부한다", () => {
    expect(
      safeParseFeatureProductBindingListQuery(
        new URLSearchParams("attached=yes"),
      ).success,
    ).toBe(false);
  });
});
