import { describe, expect, it } from "vitest";
import { offsetListQuerySchema } from "./offset-list";

describe("offsetListQuerySchema", () => {
  it("값이 없으면 조건을 채우지 않는다", () => {
    expect(offsetListQuerySchema.parse({})).toEqual({
      page: undefined,
      limit: undefined,
      q: undefined,
      direction: undefined,
    });
  });

  it("문자열 page와 limit을 정수로 변환한다", () => {
    expect(
      offsetListQuerySchema.parse({ page: "2", limit: "50" }),
    ).toMatchObject({ page: 2, limit: 50 });
  });

  it.each([
    { page: "0" },
    { page: "1.5" },
    { limit: "0" },
    { limit: "51" },
    { limit: "1.5" },
  ])("페이지 범위를 벗어난 입력을 거부한다: %o", (input) => {
    expect(offsetListQuerySchema.safeParse(input).success).toBe(false);
  });

  it("검색어를 정규화하고 정렬 방향을 통과시킨다", () => {
    expect(
      offsetListQuerySchema.parse({ q: "  상품  ", direction: "asc" }),
    ).toMatchObject({ q: "상품", direction: "asc" });
  });

  it("빈 문자열을 조건 없음으로 정규화한다", () => {
    expect(
      offsetListQuerySchema.parse({
        page: "",
        limit: "",
        q: "",
        direction: "",
      }),
    ).toEqual({
      page: undefined,
      limit: undefined,
      q: undefined,
      direction: undefined,
    });
  });

  it("허용되지 않은 정렬 방향을 거부한다", () => {
    expect(
      offsetListQuerySchema.safeParse({ direction: "sideways" }).success,
    ).toBe(false);
  });
});
