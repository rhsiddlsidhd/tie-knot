import { describe, expect, it } from "vitest";
import {
  buildOffsetListKey,
  buildOffsetListSearchParams,
  getSortKeys,
  parseOffsetListQuery,
  resolveOffsetListRequest,
  toParamSpec,
} from "./offset-list-query";

describe("getSortKeys", () => {
  it("정렬 키가 null인 열을 빼고 열 순서를 유지한다", () => {
    expect(
      getSortKeys([{ sort: "price" }, { sort: null }, { sort: "createdAt" }]),
    ).toEqual(["price", "createdAt"]);
  });

  it("열이 없으면 빈 배열을 반환한다", () => {
    expect(getSortKeys([])).toEqual([]);
  });
});

const SORT_KEYS = ["createdAt", "price"] as const;
const VIEWS = ["active", "trash"] as const;

const parseQuery = (query: string) =>
  parseOffsetListQuery(new URLSearchParams(query), {
    sortKeys: SORT_KEYS,
    params: { view: VIEWS },
  });

describe("offset list query", () => {
  it("URL 값을 검증하고 정해진 순서의 SWR key를 만든다", () => {
    const state = parseQuery(
      "view=trash&direction=asc&q=웨딩 카드&page=3&sort=price&unused=x",
    );

    expect(state).toEqual({
      page: 3,
      q: "웨딩 카드",
      sortState: { key: "price", direction: "asc" },
      params: { view: "trash" },
      namesToRemove: [],
    });
    expect(buildOffsetListKey("/api/admin/products", state)).toBe(
      "/api/admin/products?page=3&q=%EC%9B%A8%EB%94%A9+%EC%B9%B4%EB%93%9C&sort=price&direction=asc&view=trash",
    );
  });

  it("허용되지 않은 값은 기본 상태로 바꾸고 정리 대상으로 표시한다", () => {
    const state = parseQuery("page=bogus&sort=bogus&direction=asc&view=bogus");

    expect(state).toEqual({
      page: 1,
      q: "",
      sortState: null,
      params: { view: null },
      namesToRemove: ["page", "sort", "direction", "view"],
    });
    expect(buildOffsetListKey("/api/admin/products", state)).toBe(
      "/api/admin/products?page=1",
    );
  });

  it("잘못된 direction은 기본 내림차순으로 읽고 정리 대상으로 표시한다", () => {
    const state = parseQuery("sort=price&direction=sideways");

    expect(state.sortState).toEqual({ key: "price", direction: "desc" });
    expect(state.namesToRemove).toEqual(["direction"]);
    expect(buildOffsetListKey("/api/admin/products", state)).toBe(
      "/api/admin/products?page=1&sort=price&direction=desc",
    );
  });

  it("기본 page 값은 URL에서 생략할 정리 대상으로 표시한다", () => {
    expect(parseQuery("page=1").namesToRemove).toEqual(["page"]);
  });

  it("sort 없이 direction만 있으면 기본 정렬 방향으로 key에 유지하고 정리하지 않는다", () => {
    const state = parseQuery("direction=asc");

    expect(state.sortState).toBeNull();
    expect(state.defaultSortDirection).toBe("asc");
    expect(state.namesToRemove).toEqual([]);
    expect(buildOffsetListKey("/api/admin/products", state)).toBe(
      "/api/admin/products?page=1&direction=asc",
    );
  });

  it("endpoint에 붙은 고정 쿼리를 key에 합치고 같은 이름은 endpoint 값이 우선한다", () => {
    const state = parseQuery("page=2");

    expect(buildOffsetListKey("/api/admin/products?scope=all", state)).toBe(
      "/api/admin/products?page=2&scope=all",
    );
    expect(buildOffsetListKey("/api/admin/products?page=9", state)).toBe(
      "/api/admin/products?page=9",
    );
  });

  it("key의 쿼리와 같은 이름·값·순서의 URLSearchParams를 만든다", () => {
    const state = parseQuery(
      "view=trash&direction=asc&q=웨딩 카드&page=3&sort=price",
    );
    const searchParams = buildOffsetListSearchParams(
      "/api/admin/products?scope=all",
      state,
    );

    expect(searchParams).toBeInstanceOf(URLSearchParams);
    expect(searchParams.get("q")).toBe("웨딩 카드");
    expect(searchParams.get("scope")).toBe("all");
    expect(buildOffsetListKey("/api/admin/products?scope=all", state)).toBe(
      `/api/admin/products?${searchParams.toString()}`,
    );
  });
});

describe("toParamSpec", () => {
  it("필터마다 선택지 값을 URL 허용값으로 모은다", () => {
    expect(
      toParamSpec([
        {
          param: "status",
          options: [{ value: "active" }, { value: "hidden" }],
        },
      ]),
    ).toEqual({ status: ["active", "hidden"] });
  });

  it("필터가 없으면 빈 사양을 반환한다", () => {
    expect(toParamSpec()).toEqual({});
  });
});

describe("resolveOffsetListRequest", () => {
  const columns = [{ sort: "name" }, { sort: null }] as const;
  const filters = [
    {
      param: "status",
      options: [{ value: "active" }, { value: "hidden" }],
    },
  ];

  it("같은 URL과 필터면 서버 첫 조회 key가 클라이언트 key와 같고 필터 값을 담는다", () => {
    const { initialKey, listSearchParams } = resolveOffsetListRequest(
      "/api/admin/rows",
      { status: "hidden", q: "카드", sort: "name", page: ["2", "3"] },
      { columns, filters },
    );
    const clientKey = buildOffsetListKey(
      "/api/admin/rows",
      parseOffsetListQuery(
        new URLSearchParams("status=hidden&q=카드&sort=name&page=2"),
        { sortKeys: getSortKeys(columns), params: toParamSpec(filters) },
      ),
    );

    expect(initialKey).toBe(clientKey);
    expect(initialKey).toBe(
      "/api/admin/rows?page=2&q=%EC%B9%B4%EB%93%9C&sort=name&direction=desc&status=hidden",
    );
    expect(listSearchParams.get("status")).toBe("hidden");
    expect(listSearchParams.get("page")).toBe("2");
  });

  it("필터에 없는 이름과 허용값 밖의 값은 key에서 뺀다", () => {
    const { initialKey } = resolveOffsetListRequest(
      "/api/admin/rows",
      { status: "deleted", role: "ADMIN", q: undefined },
      { columns, filters },
    );

    expect(initialKey).toBe("/api/admin/rows?page=1");
  });
});
