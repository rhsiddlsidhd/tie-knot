import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ListErrorBoundary } from "./ListErrorBoundary";

const mocks = vi.hoisted(() => ({
  mutate: vi.fn(),
  searchParams: new URLSearchParams(),
}));

vi.mock("swr", () => ({ useSWRConfig: () => ({ mutate: mocks.mutate }) }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/rows",
  useSearchParams: () => mocks.searchParams,
}));

const LIST_KEY = "/api/admin/rows?page=1";
let error: unknown;

const List = () => {
  if (error !== undefined) throw error;
  return <p>목록</p>;
};

const buildBoundary = (listKey = LIST_KEY) => (
  <ListErrorBoundary listKey={listKey}>
    <List />
  </ListErrorBoundary>
);

describe("ListErrorBoundary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.searchParams = new URLSearchParams();
    error = { status: 404, message: "목록이 없습니다." };
  });

  it("오류가 없으면 목록을 그대로 보여준다", () => {
    error = undefined;
    render(buildBoundary());

    expect(screen.getByText("목록")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("다시 시도하면 해당 key의 오류 캐시만 비우고 목록을 다시 그린다", async () => {
    render(buildBoundary());
    expect(screen.getByText("목록이 없습니다.")).toBeVisible();

    error = undefined;
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "다시 시도" })),
    );

    expect(mocks.mutate).toHaveBeenCalledExactlyOnceWith(LIST_KEY, undefined, {
      revalidate: false,
    });
    expect(screen.getByText("목록")).toBeVisible();
  });

  it("URL에 조건이 있을 때만 조건 초기화를 보여주고, 누르면 조건을 모두 지운다", async () => {
    const replaceState = vi
      .spyOn(window.history, "replaceState")
      .mockImplementation(() => undefined);
    const { unmount } = render(buildBoundary());
    expect(
      screen.queryByRole("button", { name: "조건 초기화" }),
    ).not.toBeInTheDocument();
    unmount();

    mocks.searchParams = new URLSearchParams("q=봄&page=2");
    render(buildBoundary());
    error = undefined;
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "조건 초기화" })),
    );

    expect(replaceState).toHaveBeenCalledWith(null, "", "/admin/rows");
    expect(screen.getByText("목록")).toBeVisible();
    replaceState.mockRestore();
  });

  it("key가 바뀌면 오류를 지우고 목록을 다시 그린다", () => {
    const { rerender } = render(buildBoundary());

    error = undefined;
    rerender(buildBoundary("/api/admin/rows?page=2"));

    expect(screen.getByText("목록")).toBeVisible();
  });
});
