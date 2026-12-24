import { act, renderHook, screen, waitFor } from "@testing-library/react";
import { Suspense, type ReactNode } from "react";
import { SWRConfig, type SWRConfigValue } from "swr";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { OffsetList } from "@/domain/offset";

// Next.js는 history.pushState/replaceState를 패치해 useSearchParams를 갱신한다.
// URL 상태를 구독하는 fake로 재현하되, 갱신을 transition으로 감쌀지는 훅이 정하게 둔다.
const navigation = vi.hoisted(() => ({
  pathname: "/admin/reviews",
  searchParams: new URLSearchParams(),
  listeners: new Set<(searchParams: URLSearchParams) => void>(),
}));
const { fetcherMock } = vi.hoisted(() => ({ fetcherMock: vi.fn() }));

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
vi.mock("@/client/fetcher", () => ({ fetcher: fetcherMock }));

import { useOffsetTableList } from "./useOffsetTableList";

interface Row {
  id: string;
}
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

const buildPage = (overrides: Partial<OffsetList<Row>> = {}) => ({
  items: [{ id: "review-1" }],
  total: 1,
  page: 1,
  limit: 10,
  totalPages: 1,
  ...overrides,
});

const pageFromKey = (key: string) =>
  Number(new URL(key, "http://localhost").searchParams.get("page") ?? 1);

const renderList = ({
  fallback,
  provider = () => new Map(),
}: {
  fallback?: Record<string, OffsetList<Row>>;
  provider?: SWRConfigValue["provider"];
} = {}) => {
  const value: SWRConfigValue = {
    provider,
    ...(fallback ? { fallback } : {}),
  };
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SWRConfig value={value}>
      <Suspense fallback={<p>불러오는 중</p>}>{children}</Suspense>
    </SWRConfig>
  );
  return renderHook(
    () =>
      useOffsetTableList<Row, (typeof SORT_KEYS)[number], typeof PARAMS>({
        endpoint: "/api/admin/reviews",
        sortKeys: SORT_KEYS,
        params: PARAMS,
      }),
    { wrapper },
  );
};

const renderLoadedList = async () => {
  const rendered = await act(async () => renderList());
  await waitFor(() => expect(rendered.result.current).not.toBeNull());
  return rendered;
};

describe("useOffsetTableList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigation.pathname = "/admin/reviews";
    navigation.searchParams = new URLSearchParams();
    fetcherMock.mockImplementation(async (key: string) =>
      buildPage({ page: pageFromKey(key) }),
    );
  });

  afterAll(() => {
    pushStateSpy.mockRestore();
    replaceStateSpy.mockRestore();
  });

  it("첫 목록이 없으면 응답 전까지 Suspense fallback을 보여준다", async () => {
    fetcherMock.mockReturnValue(new Promise(() => undefined));

    const { result } = renderList();

    expect(result.current).toBeNull();
    expect(await screen.findByText("불러오는 중")).toBeVisible();
  });

  it("서버가 넘긴 첫 목록을 첫 렌더에 돌려주고 다시 조회해 최신 값으로 바꾼다", async () => {
    const page = buildPage({ total: 21, totalPages: 3 });
    fetcherMock.mockResolvedValue(buildPage({ total: 22, totalPages: 3 }));

    const { result } = renderList({
      fallback: { "/api/admin/reviews?page=1": page },
    });

    expect(result.current.data).toEqual(page);
    expect(result.current.query).toEqual({
      page: 1,
      q: "",
      sortState: null,
      params: { status: null },
      isFiltered: false,
    });
    expect(result.current.status).toEqual({ isPending: false });

    await waitFor(() => expect(result.current.data.total).toBe(22));
    expect(fetcherMock).toHaveBeenCalledExactlyOnceWith(
      "/api/admin/reviews?page=1",
    );
  });

  it("같은 provider로 다시 방문하면 기존 캐시를 먼저 보여준 뒤 다시 조회해 바꾼다", async () => {
    const cache = new Map();
    fetcherMock.mockResolvedValue(buildPage({ total: 1 }));
    const provider = () => cache;
    const first = renderList({
      provider,
      fallback: { "/api/admin/reviews?page=1": buildPage({ total: 0 }) },
    });
    await waitFor(() => expect(first.result.current.data.total).toBe(1));
    first.unmount();
    fetcherMock.mockClear();
    fetcherMock.mockResolvedValue(buildPage({ total: 3 }));

    const second = renderList({
      provider,
      fallback: { "/api/admin/reviews?page=1": buildPage({ total: 2 }) },
    });

    expect(second.result.current.data.total).toBe(1);
    await waitFor(() => expect(second.result.current.data.total).toBe(3));
    expect(fetcherMock).toHaveBeenCalledExactlyOnceWith(
      "/api/admin/reviews?page=1",
    );
  });

  it("페이지를 바꾸면 새 응답 전까지 이전 행과 갱신 중 상태를 유지한다", async () => {
    let resolveNext!: (page: OffsetList<Row>) => void;
    fetcherMock.mockReturnValue(
      new Promise<OffsetList<Row>>((resolve) => (resolveNext = resolve)),
    );
    const { result } = renderList({
      fallback: {
        "/api/admin/reviews?page=1": buildPage({ total: 25, totalPages: 3 }),
      },
    });

    await act(async () => result.current.setPage(2));

    expect(result.current.data.page).toBe(1);
    expect(result.current.status.isPending).toBe(true);
    expect(screen.queryByText("불러오는 중")).not.toBeInTheDocument();

    await act(async () => {
      resolveNext(
        buildPage({ items: [{ id: "review-2" }], page: 2, totalPages: 3 }),
      );
    });

    await waitFor(() => expect(result.current.data.page).toBe(2));
    expect(result.current.data.items).toEqual([{ id: "review-2" }]);
    expect(result.current.status.isPending).toBe(false);
  });

  it("refresh를 호출하면 현재 key를 다시 조회해 응답을 바꾼다", async () => {
    const { result } = renderList({
      fallback: { "/api/admin/reviews?page=1": buildPage({ total: 1 }) },
    });
    fetcherMock.mockResolvedValue(buildPage({ total: 7 }));

    await act(async () => {
      await result.current.refresh();
    });

    expect(fetcherMock).toHaveBeenLastCalledWith("/api/admin/reviews?page=1");
    expect(result.current.data.total).toBe(7);
  });

  it("허용되지 않은 direction은 다음 URL 변경 때 지운다", async () => {
    navigation.searchParams = new URLSearchParams(
      "sort=rating&direction=sideways&q=카드",
    );
    const { result } = await renderLoadedList();

    act(() => result.current.setPage(2));

    expect(pushStateSpy).toHaveBeenCalledWith(
      null,
      "",
      "/admin/reviews?sort=rating&q=%EC%B9%B4%EB%93%9C&page=2",
    );
  });

  it("페이지 이동은 기본 page를 URL에서 빼고 push한다", async () => {
    navigation.searchParams = new URLSearchParams("q=카드&page=3");
    fetcherMock.mockImplementation(async (key: string) =>
      buildPage({ page: pageFromKey(key), total: 30, totalPages: 3 }),
    );
    const { result } = await renderLoadedList();

    act(() => result.current.setPage(1));

    expect(pushStateSpy).toHaveBeenCalledWith(
      null,
      "",
      "/admin/reviews?q=%EC%B9%B4%EB%93%9C",
    );
    expect(replaceStateSpy).not.toHaveBeenCalled();
  });

  it("검색 변경은 값을 trim하고 page를 제거해 replace한다", async () => {
    navigation.searchParams = new URLSearchParams("page=4");
    fetcherMock.mockImplementation(async (key: string) =>
      buildPage({ page: pageFromKey(key), total: 40, totalPages: 4 }),
    );
    const { result } = await renderLoadedList();

    act(() => result.current.setSearch("  웨딩 카드  "));

    expect(replaceStateSpy).toHaveBeenCalledWith(
      null,
      "",
      "/admin/reviews?q=%EC%9B%A8%EB%94%A9+%EC%B9%B4%EB%93%9C",
    );
    expect(pushStateSpy).not.toHaveBeenCalled();
  });

  it("빈 검색어는 q를 URL에서 지운다", async () => {
    navigation.searchParams = new URLSearchParams("q=카드");
    const { result } = await renderLoadedList();

    act(() => result.current.setSearch("   "));

    expect(replaceStateSpy).toHaveBeenCalledWith(null, "", "/admin/reviews");
  });

  it("정렬은 desc에서 시작해 asc를 거쳐 해제하며 page를 제거한다", async () => {
    navigation.searchParams = new URLSearchParams("page=2");
    fetcherMock.mockImplementation(async (key: string) =>
      buildPage({ page: pageFromKey(key), total: 20, totalPages: 2 }),
    );
    const { result } = await renderLoadedList();

    await act(async () => result.current.toggleSort("createdAt"));
    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/reviews?sort=createdAt&direction=desc",
    );
    await waitFor(() =>
      expect(result.current.query.sortState).toEqual({
        key: "createdAt",
        direction: "desc",
      }),
    );

    await act(async () => result.current.toggleSort("createdAt"));
    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/reviews?sort=createdAt&direction=asc",
    );
    await waitFor(() =>
      expect(result.current.query.sortState).toEqual({
        key: "createdAt",
        direction: "asc",
      }),
    );

    await act(async () => result.current.toggleSort("createdAt"));
    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/reviews",
    );
  });

  it("응답 범위를 넘은 page는 마지막 페이지로 replace한다", async () => {
    navigation.searchParams = new URLSearchParams("page=8&q=카드");
    fetcherMock.mockImplementation(async (key: string) =>
      buildPage({
        items: [],
        total: 45,
        page: pageFromKey(key),
        totalPages: 5,
      }),
    );

    await act(async () => renderList());

    await waitFor(() =>
      expect(replaceStateSpy).toHaveBeenCalledWith(
        null,
        "",
        "/admin/reviews?page=5&q=%EC%B9%B4%EB%93%9C",
      ),
    );
  });

  it("빈 결과의 page가 1보다 크면 page를 제거한다", async () => {
    navigation.searchParams = new URLSearchParams("page=4&q=카드");
    fetcherMock.mockImplementation(async (key: string) =>
      buildPage({ items: [], total: 0, page: pageFromKey(key), totalPages: 0 }),
    );

    await act(async () => renderList());

    await waitFor(() =>
      expect(replaceStateSpy).toHaveBeenCalledWith(
        null,
        "",
        "/admin/reviews?q=%EC%B9%B4%EB%93%9C",
      ),
    );
  });

  it("URL의 허용된 필터 값을 조회 key에 싣고 조건이 있다고 알린다", async () => {
    navigation.searchParams = new URLSearchParams("status=hidden");

    const { result } = await renderLoadedList();

    expect(fetcherMock).toHaveBeenCalledExactlyOnceWith(
      "/api/admin/reviews?page=1&status=hidden",
    );
    expect(result.current.query.params).toEqual({ status: "hidden" });
    expect(result.current.query.isFiltered).toBe(true);
  });

  it("검색어만 있어도 조건이 있다고 알린다", async () => {
    navigation.searchParams = new URLSearchParams("q=카드");

    const { result } = await renderLoadedList();

    expect(result.current.query.isFiltered).toBe(true);
  });

  it("허용값에 없는 필터 값은 key에서 빼고 다음 URL 변경 때 지운다", async () => {
    navigation.searchParams = new URLSearchParams("status=deleted&q=카드");
    const { result } = await renderLoadedList();

    expect(fetcherMock).toHaveBeenCalledExactlyOnceWith(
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

  it("필터를 바꾸면 page를 지우고 갱신 중 상태로 replace하며, null이면 필터를 지운다", async () => {
    navigation.searchParams = new URLSearchParams("q=카드&page=3");
    fetcherMock.mockImplementation(async (key: string) =>
      buildPage({ page: pageFromKey(key), total: 30, totalPages: 3 }),
    );
    const { result } = await renderLoadedList();

    await act(async () => result.current.setParam("status", "active"));

    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/reviews?q=%EC%B9%B4%EB%93%9C&status=active",
    );
    await waitFor(() =>
      expect(result.current.query.params).toEqual({ status: "active" }),
    );

    await act(async () => result.current.setParam("status", null));

    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/reviews?q=%EC%B9%B4%EB%93%9C",
    );
    expect(pushStateSpy).not.toHaveBeenCalled();
  });
});
