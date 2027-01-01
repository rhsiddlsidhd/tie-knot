import { act, renderHook, screen, waitFor } from "@testing-library/react";
import { Component, type ReactNode } from "react";
import { SWRConfig, type SWRConfigValue } from "swr";
import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";

import type { OffsetList } from "@/domain/offset";

const { fetcherMock } = vi.hoisted(() => ({ fetcherMock: vi.fn() }));
vi.mock("@/client/fetcher", () => ({ fetcher: fetcherMock }));

import { useOffsetTableList } from "./useOffsetTableList";

interface Row {
  id: string;
}

const LIST_KEY = "/api/admin/reviews?page=1";

const buildPage = (overrides: Partial<OffsetList<Row>> = {}) => ({
  items: [{ id: "review-1" }],
  total: 1,
  page: 1,
  limit: 10,
  totalPages: 1,
  ...overrides,
});

// 훅이 렌더에서 던진 오류를 받아 화면에 보여준다.
class ErrorCatcher extends Component<
  { children: ReactNode },
  { message?: string }
> {
  override state: { message?: string } = {};

  static getDerivedStateFromError(error: { message: string }) {
    return { message: error.message };
  }

  override render() {
    return this.state.message ? (
      <p role="alert">{this.state.message}</p>
    ) : (
      this.props.children
    );
  }
}

const silenceConsoleError = () => {
  const consoleError = vi
    .spyOn(console, "error")
    .mockImplementation(() => undefined);
  onTestFinished(() => consoleError.mockRestore());
};

const renderList = ({
  fallback,
  provider = () => new Map(),
  listKey = LIST_KEY,
  page = 1,
  replacePage = vi.fn(),
}: {
  fallback?: Record<string, OffsetList<Row>>;
  provider?: SWRConfigValue["provider"];
  listKey?: string;
  page?: number;
  replacePage?: (page: number) => void;
} = {}) => {
  const value: SWRConfigValue = {
    provider,
    ...(fallback ? { fallback } : {}),
  };
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SWRConfig value={value}>
      <ErrorCatcher>{children}</ErrorCatcher>
    </SWRConfig>
  );
  return renderHook(
    (props: { listKey: string; page: number }) =>
      useOffsetTableList<Row>({ ...props, replacePage }),
    { wrapper, initialProps: { listKey, page } },
  );
};

describe("useOffsetTableList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetcherMock.mockResolvedValue(buildPage());
  });

  it("첫 목록이 없으면 응답 전까지 목록 없이 대기로 알리고 응답 후 목록을 돌려준다", async () => {
    const response = Promise.withResolvers<OffsetList<Row>>();
    fetcherMock.mockReturnValue(response.promise);

    const { result } = renderList();

    expect(result.current).toMatchObject({
      list: undefined,
      isPending: true,
    });

    await act(async () => response.resolve(buildPage()));

    await waitFor(() => expect(result.current.list).toEqual(buildPage()));
    expect(result.current.isPending).toBe(false);
  });

  it("첫 조회가 실패하면 렌더에서 오류를 던진다", async () => {
    silenceConsoleError();
    fetcherMock.mockRejectedValue({
      status: 500,
      message: "목록을 불러오지 못했습니다.",
    });

    renderList();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "목록을 불러오지 못했습니다.",
    );
  });

  it("이전 목록이 있어도 현재 key의 조회가 실패하면 렌더에서 오류를 던진다", async () => {
    silenceConsoleError();
    const { rerender } = renderList({
      fallback: { [LIST_KEY]: buildPage() },
    });
    await waitFor(() => expect(fetcherMock).toHaveBeenCalledOnce());
    fetcherMock.mockRejectedValue({
      status: 500,
      message: "목록을 불러오지 못했습니다.",
    });

    rerender({ listKey: "/api/admin/reviews?page=2", page: 2 });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "목록을 불러오지 못했습니다.",
    );
  });

  it("현재 key의 목록이 있으면 재조회에 실패해도 목록을 유지한다", async () => {
    const { result } = renderList({
      fallback: { [LIST_KEY]: buildPage() },
    });
    await waitFor(() => expect(fetcherMock).toHaveBeenCalledOnce());
    fetcherMock.mockRejectedValue({
      status: 500,
      message: "목록을 불러오지 못했습니다.",
    });

    await act(async () => {
      await result.current.refresh().catch(() => undefined);
    });

    expect(fetcherMock).toHaveBeenCalledTimes(2);
    expect(result.current.list).toEqual(buildPage());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("서버가 넘긴 첫 목록을 첫 렌더에 돌려주고 다시 조회해 최신 값으로 바꾼다", async () => {
    const page = buildPage({ total: 21, totalPages: 3 });
    fetcherMock.mockResolvedValue(buildPage({ total: 22, totalPages: 3 }));

    const { result } = renderList({
      fallback: { "/api/admin/reviews?page=1": page },
    });

    expect(result.current.list).toEqual(page);
    expect(result.current.isPending).toBe(false);

    await waitFor(() => expect(result.current.list?.total).toBe(22));
    expect(result.current.isPending).toBe(false);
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
    await waitFor(() => expect(first.result.current.list?.total).toBe(1));
    first.unmount();
    fetcherMock.mockClear();
    fetcherMock.mockResolvedValue(buildPage({ total: 3 }));

    const second = renderList({
      provider,
      fallback: { "/api/admin/reviews?page=1": buildPage({ total: 2 }) },
    });

    expect(second.result.current.list?.total).toBe(1);
    await waitFor(() => expect(second.result.current.list?.total).toBe(3));
    expect(fetcherMock).toHaveBeenCalledExactlyOnceWith(
      "/api/admin/reviews?page=1",
    );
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
    expect(result.current.list?.total).toBe(7);
  });

  it.each([
    { name: "응답 범위를 넘으면 마지막 페이지", totalPages: 5, expected: 5 },
    { name: "목록이 비었으면 1페이지", totalPages: 0, expected: 1 },
  ])(
    "요청한 page가 $name로 바꾸고 그동안 대기로 알린다",
    async ({ totalPages, expected }) => {
      const replacePage = vi.fn();
      const listKey = "/api/admin/reviews?page=8";
      const outOfRangeList = buildPage({ items: [], page: 8, totalPages });
      fetcherMock.mockResolvedValue(outOfRangeList);

      const { result } = renderList({
        fallback: { [listKey]: outOfRangeList },
        listKey,
        page: 8,
        replacePage,
      });

      await waitFor(() => expect(replacePage).toHaveBeenCalledWith(expected));
      expect(result.current.isPending).toBe(true);
    },
  );

  it("요청한 page가 응답 범위 안이면 page를 바꾸지 않는다", async () => {
    const replacePage = vi.fn();

    renderList({ fallback: { [LIST_KEY]: buildPage() }, replacePage });

    await waitFor(() => expect(fetcherMock).toHaveBeenCalled());
    expect(replacePage).not.toHaveBeenCalled();
  });
});
