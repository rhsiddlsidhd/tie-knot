import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_QUERY,
  buildHref,
  buildListHref,
  parseQuery,
} from "./product-list-query";

describe("parseQuery", () => {
  it.each([
    {
      search: "q=a&sort=OLDEST&price=10k-30k",
      query: { q: "a", sort: "RECOMMENDED", price: "10k-30k" },
    },
    {
      search: "q=a&sort=POPULAR&price=FREE",
      query: { q: "a", sort: "POPULAR", price: "ALL" },
    },
  ])(
    "모르는 값이 있는 $search 는 그 조건만 기본값으로 바꾼다",
    ({ search, query }) => {
      expect(parseQuery(new URLSearchParams(search))).toEqual(query);
    },
  );
});

describe("buildHref", () => {
  it("조건을 바꿔도 다른 쿼리는 남긴다", () => {
    expect(
      buildHref("/products/favor", "subCategory=soap&utm=x", {
        sort: "POPULAR",
      }),
    ).toBe("/products/favor?subCategory=soap&utm=x&sort=POPULAR");
  });

  it("조건을 모두 지워 남은 쿼리가 없으면 물음표 없는 주소를 준다", () => {
    expect(
      buildHref("/products", "q=a&sort=POPULAR&price=10k-30k", DEFAULT_QUERY),
    ).toBe("/products");
  });
});

describe("buildListHref", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("지금 주소의 세 조건만 다른 주소로 옮긴다", () => {
    vi.stubGlobal("window", {
      location: { search: "?subCategory=candle&q=a&sort=POPULAR&utm=x" },
    });

    expect(buildListHref("/products/favor?subCategory=soap")).toBe(
      "/products/favor?subCategory=soap&q=a&sort=POPULAR",
    );
    expect(buildListHref("/products/favor")).toBe(
      "/products/favor?q=a&sort=POPULAR",
    );
  });
});
