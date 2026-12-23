import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { SWRConfig, type SWRConfigValue } from "swr";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { OffsetPage } from "@/domain/offset";

// Next.js가 패치한 history처럼 pushState/replaceState가 useSearchParams를 갱신하게 한다.
const navigation = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
  listeners: new Set<(searchParams: URLSearchParams) => void>(),
}));
const { fetcherMock } = vi.hoisted(() => ({ fetcherMock: vi.fn() }));

vi.mock("next/navigation", async () => {
  const { useEffect, useState } = await import("react");
  return {
    usePathname: () => "/admin/rows",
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

import { AdminDataTable } from "./AdminDataTable";

interface Row {
  id: string;
  name: string;
}

const columns = [
  { key: "name", label: "이름", sort: "name", cell: { type: "text" } },
  { key: "id", label: "번호", sort: null, cell: { type: "text" } },
] as const;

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

const buildPage = (overrides: Partial<OffsetPage<Row>> = {}) => ({
  items: [{ id: "row-1", name: "청첩장" }],
  total: 25,
  page: 1,
  limit: 10,
  totalPages: 3,
  ...overrides,
});

const renderTable = (cacheData?: Record<string, OffsetPage<Row>>) => {
  const value: SWRConfigValue = {
    provider: () => new Map(),
    ...(cacheData ? { cacheData } : {}),
  };
  return act(async () =>
    render(
      <SWRConfig value={value}>
        <AdminDataTable<Row, "name">
          endpoint="/api/admin/rows"
          columns={columns}
          search={{ label: "이름 검색" }}
        />
      </SWRConfig>,
    ),
  );
};

describe("AdminDataTable", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigation.searchParams = new URLSearchParams();
    fetcherMock.mockResolvedValue(buildPage());
  });

  afterAll(() => {
    pushStateSpy.mockRestore();
    replaceStateSpy.mockRestore();
  });

  it("cacheData가 있으면 조회 없이 첫 렌더에 행을 표시한다", async () => {
    await renderTable({ "/api/admin/rows?page=1": buildPage() });

    expect(screen.getByRole("cell", { name: "청첩장" })).toBeVisible();
    expect(screen.getByText("총 25건")).toBeVisible();
    expect(fetcherMock).not.toHaveBeenCalled();
  });

  it("cacheData가 있으면 HTML 문자열 렌더에도 행이 들어간다", () => {
    const html = renderToString(
      <SWRConfig
        value={{
          provider: () => new Map(),
          cacheData: { "/api/admin/rows?page=1": buildPage() },
        }}
      >
        <AdminDataTable<Row, "name">
          endpoint="/api/admin/rows"
          columns={columns}
          search={{ label: "이름 검색" }}
        />
      </SWRConfig>,
    );

    expect(html).toContain("청첩장");
    expect(html).not.toContain("목록 불러오는 중");
  });

  it("정렬할 수 없는 열의 정렬 값은 조회 key에서 뺀다", async () => {
    navigation.searchParams = new URLSearchParams("sort=id&direction=asc");

    await renderTable();

    expect(await screen.findByRole("cell", { name: "청첩장" })).toBeVisible();
    expect(fetcherMock).toHaveBeenCalledExactlyOnceWith(
      "/api/admin/rows?page=1",
    );
  });

  it("첫 응답 전에는 열 제목과 자리표시 행을 보여준다", async () => {
    fetcherMock.mockReturnValue(new Promise(() => undefined));

    await renderTable();

    expect(screen.getByLabelText("목록 불러오는 중")).toBeVisible();
    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual(["이름", "번호"]);
  });

  it("정렬과 페이지 이동을 URL에 반영한다", async () => {
    await renderTable({ "/api/admin/rows?page=1": buildPage() });
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "이름 정렬" })),
    );
    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/rows?sort=name&direction=desc",
    );
    expect(screen.getAllByRole("columnheader")[0]).toHaveAttribute(
      "aria-sort",
      "descending",
    );
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "2페이지" })),
    );
    expect(pushStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/rows?sort=name&direction=desc&page=2",
    );
  });

  it("조회가 실패하면 fetcher 오류 메시지와 다시 시도 버튼을 보여주고, 다시 시도하면 목록을 표시한다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetcherMock.mockRejectedValueOnce({
      category: "INTERNAL",
      message: "목록을 불러오지 못했습니다.",
    });
    await renderTable();

    expect(
      await screen.findByText("목록을 불러오지 못했습니다."),
    ).toBeVisible();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "다시 시도" })),
    );

    expect(await screen.findByRole("cell", { name: "청첩장" })).toBeVisible();
    expect(fetcherMock).toHaveBeenCalledTimes(2);
    expect(
      screen.queryByText("목록을 불러오지 못했습니다."),
    ).not.toBeInTheDocument();
  });

  it("오류 표시 중 URL이 바뀌면 새 key로 다시 조회한다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetcherMock.mockRejectedValueOnce({
      category: "INTERNAL",
      message: "목록을 불러오지 못했습니다.",
    });
    await renderTable();
    await screen.findByText("목록을 불러오지 못했습니다.");

    await act(async () => applyUrl("/admin/rows?page=2"));

    expect(await screen.findByRole("cell", { name: "청첩장" })).toBeVisible();
    expect(fetcherMock).toHaveBeenLastCalledWith("/api/admin/rows?page=2");
  });
});
