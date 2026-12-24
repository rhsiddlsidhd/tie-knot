import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { SWRConfig, type SWRConfigValue } from "swr";
import type * as SwrModule from "swr";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { OffsetPage } from "@/domain/offset";
import type { PremiumFeature } from "@/domain/premium-feature";
import { createAppStore } from "@/client/stores/create-app-store";
import { StoreProvider } from "@/client/stores/StoreProvider";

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
vi.mock("swr", async (importOriginal) => {
  const swr = await importOriginal<typeof SwrModule>();
  return { ...swr, SWRConfig: vi.fn(swr.SWRConfig) };
});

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

const filters = [
  {
    param: "status",
    label: "상태",
    options: [
      { value: "active", label: "활성" },
      { value: "hidden", label: "숨김" },
    ],
  },
];

const renderTable = (
  cacheData?: Record<string, OffsetPage<Row>>,
  props: {
    endpoint?: string;
    initialPage?: OffsetPage<Row>;
    filters?: typeof filters;
    emptyMessage?: string;
  } = {},
) => {
  const value: SWRConfigValue = {
    provider: () => new Map(),
    ...(cacheData ? { cacheData } : {}),
  };
  return act(async () =>
    render(
      <SWRConfig value={value}>
        <AdminDataTable<Row, "name">
          endpoint="/api/admin/rows"
          rowKey="id"
          columns={columns}
          search={{ label: "이름 검색" }}
          {...props}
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

  it.each([
    {
      endpoint: "/api/admin/rows",
      defaultKey: "/api/admin/rows?page=1",
    },
    {
      endpoint: "/api/admin/rows?scope=public",
      defaultKey: "/api/admin/rows?page=1&scope=public",
      filters,
    },
  ])(
    "initialPage가 있으면 $defaultKey 하나에만 fallback을 제공한다",
    async ({ defaultKey, ...props }) => {
      navigation.searchParams = new URLSearchParams("page=2&status=hidden");
      const initialPage = buildPage();

      await renderTable(undefined, { ...props, initialPage });

      const configs = vi.mocked(SWRConfig).mock.calls;
      expect(configs).toHaveLength(2);
      expect(configs[1]?.[0].value).toStrictEqual({
        fallback: { [defaultKey]: initialPage },
      });
    },
  );

  it("initialPage가 없으면 바깥 SWRConfig만 사용한다", async () => {
    await renderTable({ "/api/admin/rows?page=1": buildPage() });

    expect(SWRConfig).toHaveBeenCalledOnce();
    expect(screen.getByRole("cell", { name: "청첩장" })).toBeVisible();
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
          rowKey="id"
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

  it("검색창에는 100자를 넘겨 입력할 수 없다", async () => {
    await renderTable({ "/api/admin/rows?page=1": buildPage() });
    const user = userEvent.setup();
    const searchbox = screen.getByRole("searchbox", { name: "이름 검색" });

    await user.type(searchbox, "a".repeat(101));

    expect(searchbox).toHaveValue("a".repeat(100));
  });

  it("검색 조건 검증 오류 화면에서 조건 초기화를 누르면 URL 조건을 모두 지우고 목록과 검색창을 다시 보여준다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    navigation.searchParams = new URLSearchParams(
      `q=${"a".repeat(101)}&status=hidden&sort=name&direction=asc&page=2`,
    );
    fetcherMock.mockImplementation(async (key: string) => {
      if (key.includes("q=")) {
        throw {
          category: "VALIDATION",
          message: "검색어는 100자 이하로 입력해주세요.",
        };
      }
      return buildPage();
    });
    await renderTable(undefined, { filters });

    expect(
      await screen.findByText("검색어는 100자 이하로 입력해주세요."),
    ).toBeVisible();
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();

    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "조건 초기화" })),
    );

    expect(await screen.findByRole("cell", { name: "청첩장" })).toBeVisible();
    expect(replaceStateSpy).toHaveBeenLastCalledWith(null, "", "/admin/rows");
    expect(screen.getByRole("searchbox", { name: "이름 검색" })).toHaveValue(
      "",
    );
    expect(screen.getByRole("combobox", { name: "상태" })).toHaveTextContent(
      "전체",
    );
    expect(fetcherMock).toHaveBeenLastCalledWith("/api/admin/rows?page=1");
  });

  it("URL에 목록 조건이 없으면 오류 화면에 조건 초기화를 보여주지 않는다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetcherMock.mockRejectedValueOnce({
      category: "INTERNAL",
      message: "목록을 불러오지 못했습니다.",
    });
    await renderTable();

    await screen.findByText("목록을 불러오지 못했습니다.");

    expect(screen.getByRole("button", { name: "다시 시도" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "조건 초기화" }),
    ).not.toBeInTheDocument();
  });

  it("filters를 넘기면 필터마다 선택 상자를 표시하고, 고르면 1페이지로 URL과 조회 key에 반영한다", async () => {
    navigation.searchParams = new URLSearchParams("page=2");
    fetcherMock.mockImplementation(async (key: string) =>
      buildPage({
        page: Number(new URL(key, "http://localhost").searchParams.get("page")),
      }),
    );
    await renderTable(undefined, { filters });
    const user = userEvent.setup();
    const filter = await screen.findByRole("combobox", { name: "상태" });
    expect(filter).toHaveTextContent("전체");

    await user.click(filter);
    await user.click(await screen.findByRole("option", { name: "숨김" }));

    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/rows?status=hidden",
    );
    await waitFor(() =>
      expect(fetcherMock).toHaveBeenLastCalledWith(
        "/api/admin/rows?page=1&status=hidden",
      ),
    );
  });

  it("허용값에 없는 URL 필터 값은 조회 key에서 뺀다", async () => {
    navigation.searchParams = new URLSearchParams("status=deleted");

    await renderTable(undefined, { filters });

    expect(await screen.findByRole("cell", { name: "청첩장" })).toBeVisible();
    expect(fetcherMock).toHaveBeenCalledExactlyOnceWith(
      "/api/admin/rows?page=1",
    );
  });

  it("빈 목록은 필터가 있으면 조건 결과 없음 문구를, 없으면 화면 문구를 보여준다", async () => {
    const emptyPage = buildPage({ items: [], total: 0, totalPages: 0 });
    const { unmount } = await renderTable(
      { "/api/admin/rows?page=1": emptyPage },
      { filters, emptyMessage: "등록된 행이 없습니다" },
    );
    expect(screen.getByText("등록된 행이 없습니다")).toBeVisible();
    unmount();

    navigation.searchParams = new URLSearchParams("status=active");
    await renderTable(
      { "/api/admin/rows?page=1&status=active": emptyPage },
      { filters, emptyMessage: "등록된 행이 없습니다" },
    );
    expect(screen.getByText("조건에 맞는 항목이 없습니다")).toBeVisible();
  });

  it("modal 명령을 누르면 행 데이터와 목록 재조회 콜백으로 지정한 모달을 연다", async () => {
    const feature: PremiumFeature = {
      _id: "feature-1",
      code: "GALLERY_LIGHTBOX",
      label: "갤러리 확대",
      description: "사진을 크게 봅니다.",
      additionalPrice: 3000,
      isActive: true,
      createdAt: "2026-09-01T00:00:00.000Z",
    };
    const featurePage = (label: string) => ({
      items: [{ ...feature, label }],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    });
    fetcherMock.mockResolvedValue(featurePage("갱신된 기능"));
    const store = createAppStore();
    await act(async () =>
      render(
        <StoreProvider store={store}>
          <SWRConfig
            value={{
              provider: () => new Map(),
              cacheData: {
                "/api/admin/premium-features?page=1": featurePage(
                  feature.label,
                ),
              },
            }}
          >
            <AdminDataTable<PremiumFeature, "label">
              endpoint="/api/admin/premium-features"
              rowKey="_id"
              columns={[
                {
                  key: "label",
                  label: "기능 이름",
                  sort: "label",
                  cell: { type: "text" },
                },
              ]}
              search={{ label: "기능 검색" }}
              actions={{
                commands: [
                  {
                    kind: "modal",
                    key: "edit",
                    label: "수정",
                    modal: "EDIT-PREMIUMFEATURE",
                  },
                ],
              }}
            />
          </SWRConfig>
        </StoreProvider>,
      ),
    );

    await userEvent.click(screen.getByRole("button", { name: "수정" }));

    const state = store.getState();
    expect(state.adminModalIsOpen).toBe(true);
    expect(state.adminModalType).toBe("EDIT-PREMIUMFEATURE");
    expect(state.props).toMatchObject({ premiumFeature: feature });
    expect(fetcherMock).not.toHaveBeenCalled();

    await act(async () => {
      (state.props as { onRefreshed: () => void }).onRefreshed();
    });

    expect(
      await screen.findByRole("cell", { name: "갱신된 기능" }),
    ).toBeVisible();
    expect(fetcherMock).toHaveBeenCalledExactlyOnceWith(
      "/api/admin/premium-features?page=1",
    );
  });
});
