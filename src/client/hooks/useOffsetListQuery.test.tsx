import { act, renderHook } from "@testing-library/react";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

// Next.js는 history.pushState/replaceState를 패치해 useSearchParams를 갱신한다.
// URL 상태를 구독하는 fake로 재현하되, 갱신을 transition으로 감쌀지는 훅이 정하게 둔다.
const navigation = vi.hoisted(() => ({
  pathname: "/admin/reviews",
  searchParams: new URLSearchParams(),
  listeners: new Set<(searchParams: URLSearchParams) => void>(),
}));

vi.mock("next/navigation", async () => {
  const { useEffect, useState } = await import("react");
  return {
    usePathname: () => navigation.pathname,
    useSearchParams: () => {
      const [searchParams, setSearchParams] = useState(navigation.searchParams);
      useEffect(() => {
        navigation.listeners.add(setSearchParams);
        return () => {
          navigation.listeners.delete(setSearchParams);
        };
      }, []);
      return searchParams;
    },
  };
});

import { useOffsetListQuery } from "./useOffsetListQuery";

const SORT_KEYS = ["createdAt", "rating"] as const;
const PARAMS = { status: ["active", "hidden"] } as const;

const applyUrl = (url: string) => {
  navigation.searchParams = new URLSearchParams(url.split("?")[1] ?? "");
  const searchParams = navigation.searchParams;
  navigation.listeners.forEach((listener) => listener(searchParams));
};

const pushStateSpy = vi
  .spyOn(window.history, "pushState")
  .mockImplementation((_data, _unused, url) => applyUrl(String(url)));
const replaceStateSpy = vi
  .spyOn(window.history, "replaceState")
  .mockImplementation((_data, _unused, url) => applyUrl(String(url)));

const renderQuery = () =>
  renderHook(() =>
    useOffsetListQuery({
      endpoint: "/api/admin/reviews",
      sortKeys: SORT_KEYS,
      params: PARAMS,
    }),
  );
const renderKey = () => renderQuery().result.current.listKey;

describe("useOffsetListQuery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigation.searchParams = new URLSearchParams();
  });

  afterAll(() => {
    pushStateSpy.mockRestore();
    replaceStateSpy.mockRestore();
  });

  it("URL이 비어 있으면 첫 페이지 key를 돌려준다", () => {
    expect(renderKey()).toBe("/api/admin/reviews?page=1");
  });

  it("정해진 순서로 빈 값을 제외한 key를 돌려준다", () => {
    navigation.searchParams = new URLSearchParams(
      "direction=asc&q=웨딩 카드&page=3&sort=rating&unused=x",
    );

    expect(renderKey()).toBe(
      "/api/admin/reviews?page=3&q=%EC%9B%A8%EB%94%A9+%EC%B9%B4%EB%93%9C&sort=rating&direction=asc",
    );
  });

  it("허용되지 않은 정렬 값은 key에서 뺀다", () => {
    navigation.searchParams = new URLSearchParams("sort=name&direction=asc");

    expect(renderKey()).toBe("/api/admin/reviews?page=1");
  });

  it("허용된 필터 값만 key에 싣는다", () => {
    navigation.searchParams = new URLSearchParams("status=active");
    expect(renderKey()).toBe("/api/admin/reviews?page=1&status=active");

    navigation.searchParams = new URLSearchParams("status=deleted");
    expect(renderKey()).toBe("/api/admin/reviews?page=1");
  });

  it("URL에 조건이 없으면 기본 조회 조건과 대기 아님 상태를 돌려준다", () => {
    const { result } = renderQuery();

    expect(result.current.query).toEqual({
      page: 1,
      q: "",
      sortState: null,
      params: { status: null },
      isFiltered: false,
    });
    expect(result.current.isPending).toBe(false);
  });

  it("replacePage는 page만 바꿔 replace하고 1페이지면 page를 지운다", () => {
    navigation.searchParams = new URLSearchParams("page=8&q=카드");
    const { result } = renderQuery();

    act(() => result.current.replacePage(5));
    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/reviews?page=5&q=%EC%B9%B4%EB%93%9C",
    );

    act(() => result.current.replacePage(1));
    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/reviews?q=%EC%B9%B4%EB%93%9C",
    );
    expect(pushStateSpy).not.toHaveBeenCalled();
  });

  it("허용되지 않은 direction은 다음 URL 변경 때 지운다", () => {
    navigation.searchParams = new URLSearchParams(
      "sort=rating&direction=sideways&q=카드",
    );
    const { result } = renderQuery();

    act(() => result.current.setPage(2));

    expect(pushStateSpy).toHaveBeenCalledWith(
      null,
      "",
      "/admin/reviews?sort=rating&q=%EC%B9%B4%EB%93%9C&page=2",
    );
  });

  it("페이지 이동은 기본 page를 URL에서 빼고 push한다", () => {
    navigation.searchParams = new URLSearchParams("q=카드&page=3");
    const { result } = renderQuery();

    act(() => result.current.setPage(1));

    expect(pushStateSpy).toHaveBeenCalledWith(
      null,
      "",
      "/admin/reviews?q=%EC%B9%B4%EB%93%9C",
    );
    expect(replaceStateSpy).not.toHaveBeenCalled();
  });

  it("검색 변경은 값을 trim하고 page를 제거해 replace한다", () => {
    navigation.searchParams = new URLSearchParams("page=4");
    const { result } = renderQuery();

    act(() => result.current.setSearch("  웨딩 카드  "));

    expect(replaceStateSpy).toHaveBeenCalledWith(
      null,
      "",
      "/admin/reviews?q=%EC%9B%A8%EB%94%A9+%EC%B9%B4%EB%93%9C",
    );
    expect(pushStateSpy).not.toHaveBeenCalled();
  });

  it("빈 검색어는 q를 URL에서 지운다", () => {
    navigation.searchParams = new URLSearchParams("q=카드");
    const { result } = renderQuery();

    act(() => result.current.setSearch("   "));

    expect(replaceStateSpy).toHaveBeenCalledWith(null, "", "/admin/reviews");
  });

  it("정렬은 desc에서 시작해 asc를 거쳐 해제하며 page를 제거한다", async () => {
    navigation.searchParams = new URLSearchParams("page=2");
    const { result } = renderQuery();

    await act(async () => result.current.toggleSort("createdAt"));
    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/reviews?sort=createdAt&direction=desc",
    );
    expect(result.current.query.sortState).toEqual({
      key: "createdAt",
      direction: "desc",
    });

    await act(async () => result.current.toggleSort("createdAt"));
    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/reviews?sort=createdAt&direction=asc",
    );
    expect(result.current.query.sortState).toEqual({
      key: "createdAt",
      direction: "asc",
    });

    await act(async () => result.current.toggleSort("createdAt"));
    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/reviews",
    );
  });

  it("URL의 허용된 필터 값을 조회 key에 싣고 조건이 있다고 알린다", () => {
    navigation.searchParams = new URLSearchParams("status=hidden");

    const { result } = renderQuery();

    expect(result.current.listKey).toBe(
      "/api/admin/reviews?page=1&status=hidden",
    );
    expect(result.current.query.params).toEqual({ status: "hidden" });
    expect(result.current.query.isFiltered).toBe(true);
  });

  it("검색어만 있어도 조건이 있다고 알린다", () => {
    navigation.searchParams = new URLSearchParams("q=카드");

    const { result } = renderQuery();

    expect(result.current.query.isFiltered).toBe(true);
  });

  it("허용값에 없는 필터 값은 key에서 빼고 다음 URL 변경 때 지운다", () => {
    navigation.searchParams = new URLSearchParams("status=deleted&q=카드");
    const { result } = renderQuery();

    expect(result.current.listKey).toBe(
      "/api/admin/reviews?page=1&q=%EC%B9%B4%EB%93%9C",
    );
    expect(result.current.query.isFiltered).toBe(true);
    expect(result.current.query.params).toEqual({ status: null });

    act(() => result.current.setPage(2));

    expect(pushStateSpy).toHaveBeenCalledWith(
      null,
      "",
      "/admin/reviews?q=%EC%B9%B4%EB%93%9C&page=2",
    );
  });

  it("필터를 바꾸면 page를 지우고 replace하며, null이면 필터를 지운다", async () => {
    navigation.searchParams = new URLSearchParams("q=카드&page=3");
    const { result } = renderQuery();

    await act(async () => result.current.setParam("status", "active"));

    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/reviews?q=%EC%B9%B4%EB%93%9C&status=active",
    );
    expect(result.current.query.params).toEqual({ status: "active" });

    await act(async () => result.current.setParam("status", null));

    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/reviews?q=%EC%B9%B4%EB%93%9C",
    );
    expect(pushStateSpy).not.toHaveBeenCalled();
  });
});
