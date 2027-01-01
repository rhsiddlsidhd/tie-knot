import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { SWRConfig } from "swr";
import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";

import type { OffsetList } from "@/domain/offset";

// Next.js가 패치한 history처럼 pushState/replaceState가 useSearchParams를 갱신하게 한다.
// 바뀐 주소는 microtask에서 반영되므로 호출한 쪽의 transition에 포함되지 않는다.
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

import { AdminDataTable, type AdminDataTableProps } from "./AdminDataTable";

interface Row {
  id: string;
  name: string;
}

const columns = [
  {
    key: "name",
    label: "이름",
    sort: "name",
    width: 100,
    cell: { type: "text" },
  },
  { key: "id", label: "번호", sort: null, width: 100, cell: { type: "text" } },
] as const;

const DEFAULT_KEY = "/api/admin/rows?page=1";

const applyUrl = (url: string) => {
  navigation.searchParams = new URLSearchParams(url.split("?")[1] ?? "");
  const searchParams = navigation.searchParams;
  navigation.listeners.forEach((listener) => listener(searchParams));
};

const pushStateSpy = vi
  .spyOn(window.history, "pushState")
  .mockImplementation((_data, _unused, url) =>
    queueMicrotask(() => applyUrl(String(url))),
  );
const replaceStateSpy = vi
  .spyOn(window.history, "replaceState")
  .mockImplementation((_data, _unused, url) =>
    queueMicrotask(() => applyUrl(String(url))),
  );

const buildPage = (overrides: Partial<OffsetList<Row>> = {}) => ({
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

const renderTable = ({
  initialList = buildPage(),
  reactStrictMode = false,
  ...props
}: {
  initialList?: OffsetList<Row>;
  reactStrictMode?: boolean;
  filters?: typeof filters;
  actions?: NonNullable<AdminDataTableProps<Row, "name">["actions"]>;
} = {}) =>
  act(async () =>
    render(
      <SWRConfig
        value={{
          provider: () => new Map(),
          fallback: { [DEFAULT_KEY]: initialList },
        }}
      >
        <AdminDataTable<Row, "name">
          endpoint="/api/admin/rows"
          columns={columns}
          searchField={{ label: "이름 검색" }}
          {...props}
        />
      </SWRConfig>,
      { reactStrictMode },
    ),
  );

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

  it("서버가 첫 목록을 넘긴 URL은 응답을 기다리지 않고 첫 렌더에 행을 표시한다", async () => {
    fetcherMock.mockReturnValue(new Promise(() => undefined));

    await renderTable();

    expect(screen.getByRole("cell", { name: "청첩장" })).toBeVisible();
    expect(screen.getByText("총 25건")).toBeVisible();
  });

  it("서버가 첫 목록을 넘긴 URL은 HTML 문자열 렌더에도 행이 들어간다", () => {
    const html = renderToString(
      <SWRConfig
        value={{
          provider: () => new Map(),
          fallback: { [DEFAULT_KEY]: buildPage() },
        }}
      >
        <AdminDataTable<Row, "name">
          endpoint="/api/admin/rows"
          columns={columns}
          searchField={{ label: "이름 검색" }}
        />
      </SWRConfig>,
    );

    expect(html).toContain("청첩장");
    expect(html).not.toContain("목록 불러오는 중");
  });

  it("정렬할 수 없는 열의 정렬 값은 조회 key에서 뺀다", async () => {
    navigation.searchParams = new URLSearchParams(
      "sort=id&direction=asc&page=2",
    );

    await renderTable();

    expect(await screen.findByRole("cell", { name: "청첩장" })).toBeVisible();
    expect(fetcherMock).toHaveBeenCalledExactlyOnceWith(
      "/api/admin/rows?page=2",
    );
  });

  it("첫 응답 전에는 열 제목을 유지한 채 행 자리에만 로딩을 보여주고 필터와 검색창은 바로 쓸 수 있다", async () => {
    navigation.searchParams = new URLSearchParams("page=2&q=카드");
    fetcherMock.mockReturnValue(new Promise(() => undefined));

    await renderTable({
      filters,
      actions: [
        { key: "run", label: "실행", labelKeys: ["name"], action: vi.fn() },
      ],
    });

    expect(screen.getByLabelText("목록 불러오는 중")).toBeVisible();
    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual(["이름", "번호", "관리"]);
    expect(screen.getByRole("searchbox", { name: "이름 검색" })).toHaveValue(
      "카드",
    );
    expect(screen.getByRole("combobox", { name: "상태" })).toBeEnabled();
  });

  it("목록 응답이 도착해도 입력 중인 검색어를 유지한다", async () => {
    navigation.searchParams = new URLSearchParams("page=2");
    let resolveList!: (list: OffsetList<Row>) => void;
    fetcherMock.mockReturnValue(
      new Promise<OffsetList<Row>>((resolve) => (resolveList = resolve)),
    );
    await renderTable();
    const searchbox = screen.getByRole("searchbox", { name: "이름 검색" });
    fireEvent.change(searchbox, { target: { value: "청" } });

    await act(async () => resolveList(buildPage({ page: 2 })));

    expect(await screen.findByRole("cell", { name: "청첩장" })).toBeVisible();
    expect(screen.getByRole("searchbox", { name: "이름 검색" })).toBe(
      searchbox,
    );
    expect(searchbox).toHaveValue("청");
  });

  it("StrictMode에서 검색어를 입력해 캐시에 없는 목록을 조회해도 console 오류를 남기지 않는다", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    onTestFinished(() => consoleError.mockRestore());
    const searchResult = Promise.withResolvers<OffsetList<Row>>();
    fetcherMock.mockImplementation((key: string) =>
      key === DEFAULT_KEY ? Promise.resolve(buildPage()) : searchResult.promise,
    );
    await renderTable({ reactStrictMode: true });
    const user = userEvent.setup();

    await user.type(
      screen.getByRole("searchbox", { name: "이름 검색" }),
      "card",
    );
    await waitFor(() =>
      expect(fetcherMock).toHaveBeenLastCalledWith(
        "/api/admin/rows?page=1&q=card",
      ),
    );
    await act(async () =>
      searchResult.resolve(
        buildPage({ items: [{ id: "row-2", name: "초대장" }] }),
      ),
    );

    expect(await screen.findByRole("cell", { name: "초대장" })).toBeVisible();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("정렬과 페이지 이동을 URL에 반영한다", async () => {
    await renderTable();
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

  it.each([
    {
      name: "페이지",
      change: () =>
        fireEvent.click(screen.getByRole("button", { name: "2페이지" })),
    },
    {
      name: "정렬",
      change: () =>
        fireEvent.click(screen.getByRole("button", { name: "이름 정렬" })),
    },
    {
      name: "검색어",
      change: async () => {
        fireEvent.change(screen.getByRole("searchbox", { name: "이름 검색" }), {
          target: { value: "카드" },
        });
        await waitFor(() => expect(replaceStateSpy).toHaveBeenCalled());
      },
    },
    {
      name: "필터",
      change: async () => {
        const user = userEvent.setup();
        await user.click(screen.getByRole("combobox", { name: "상태" }));
        await user.click(await screen.findByRole("option", { name: "숨김" }));
      },
    },
  ])(
    "$name 조건을 바꾸면 응답 전까지 이전 행과 페이지 버튼을 유지하고 조회 중임을 알린다",
    async ({ change }) => {
      const nextList = Promise.withResolvers<OffsetList<Row>>();
      fetcherMock.mockImplementation((key: string) =>
        key === DEFAULT_KEY ? Promise.resolve(buildPage()) : nextList.promise,
      );
      await renderTable({ filters });

      await act(async () => change());

      expect(screen.getByRole("cell", { name: "청첩장" })).toBeVisible();
      expect(screen.getByRole("button", { name: "3페이지" })).toBeVisible();
      expect(screen.getByRole("rowgroup", { name: "목록" })).toHaveAttribute(
        "aria-busy",
        "true",
      );

      await act(async () =>
        nextList.resolve(
          buildPage({ items: [{ id: "row-2", name: "초대장" }] }),
        ),
      );

      expect(await screen.findByRole("cell", { name: "초대장" })).toBeVisible();
      expect(
        screen.getByRole("rowgroup", { name: "목록" }),
      ).not.toHaveAttribute("aria-busy");
    },
  );

  it("서버가 넘긴 첫 목록을 재조회하는 동안에는 조회 중으로 표시하지 않는다", async () => {
    fetcherMock.mockReturnValue(new Promise(() => undefined));

    await renderTable();
    await waitFor(() => expect(fetcherMock).toHaveBeenCalledOnce());

    expect(screen.getByRole("rowgroup", { name: "목록" })).not.toHaveAttribute(
      "aria-busy",
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("새 조건의 응답이 이전 목록과 같아도 대기 상태를 푼다", async () => {
    const nextList = Promise.withResolvers<OffsetList<Row>>();
    fetcherMock.mockImplementation((key: string) =>
      key === DEFAULT_KEY ? Promise.resolve(buildPage()) : nextList.promise,
    );
    await renderTable();
    await waitFor(() => expect(fetcherMock).toHaveBeenCalledOnce());
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "이름 정렬" })),
    );
    const body = screen.getByRole("rowgroup", { name: "목록" });
    expect(body).toHaveAttribute("aria-busy", "true");

    await act(async () => nextList.resolve(buildPage()));

    await waitFor(() => expect(body).not.toHaveAttribute("aria-busy"));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("이전 행이 있어도 새 조건의 조회가 실패하면 오류와 다시 시도 버튼을 보여준다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const nextList = Promise.withResolvers<OffsetList<Row>>();
    fetcherMock.mockImplementation((key: string) =>
      key === DEFAULT_KEY ? Promise.resolve(buildPage()) : nextList.promise,
    );
    await renderTable();
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "2페이지" })),
    );
    expect(screen.getByRole("cell", { name: "청첩장" })).toBeVisible();

    await act(async () =>
      nextList.reject({ status: 500, message: "목록을 불러오지 못했습니다." }),
    );

    expect(
      await screen.findByText("목록을 불러오지 못했습니다."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "다시 시도" })).toBeVisible();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("0건인 목록에서 조건을 바꾸면 응답 전에는 빈 목록 문구를 보여주지 않는다", async () => {
    const emptyList = buildPage({ items: [], total: 0, totalPages: 0 });
    const nextList = Promise.withResolvers<OffsetList<Row>>();
    fetcherMock.mockImplementation((key: string) =>
      key === DEFAULT_KEY ? Promise.resolve(emptyList) : nextList.promise,
    );
    await renderTable({ initialList: emptyList });
    expect(screen.getByText("항목이 없습니다")).toBeVisible();

    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "이름 정렬" })),
    );

    expect(screen.queryByText("항목이 없습니다")).not.toBeInTheDocument();
    expect(
      screen.getByRole("status", { name: "목록 불러오는 중" }),
    ).toBeVisible();

    await act(async () => nextList.resolve(emptyList));

    expect(await screen.findByText("항목이 없습니다")).toBeVisible();
  });

  it("범위를 넘은 페이지는 마지막 페이지의 응답이 올 때까지 빈 목록 문구 없이 조회 중으로 표시한다", async () => {
    const lastList = Promise.withResolvers<OffsetList<Row>>();
    fetcherMock.mockImplementation((key: string) => {
      if (key === DEFAULT_KEY) return Promise.resolve(buildPage());
      return key.includes("page=3")
        ? Promise.resolve(buildPage({ items: [], page: 3, totalPages: 2 }))
        : lastList.promise;
    });
    await renderTable();
    // 첫 렌더의 재조회가 뒤로 밀려 마지막 호출이 되지 않게 먼저 끝낸다.
    await waitFor(() => expect(fetcherMock).toHaveBeenCalledOnce());

    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "3페이지" })),
    );

    await waitFor(() =>
      expect(fetcherMock).toHaveBeenLastCalledWith("/api/admin/rows?page=2"),
    );
    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/rows?page=2",
    );
    expect(screen.queryByText("항목이 없습니다")).not.toBeInTheDocument();
    expect(
      screen.getByRole("status", { name: "목록 불러오는 중" }),
    ).toBeVisible();

    await act(async () =>
      lastList.resolve(buildPage({ page: 2, totalPages: 2 })),
    );

    expect(await screen.findByRole("cell", { name: "청첩장" })).toBeVisible();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("조회가 실패하면 fetcher 오류 메시지와 다시 시도 버튼을 보여주고, 다시 시도하면 목록을 표시한다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    navigation.searchParams = new URLSearchParams("page=2");
    fetcherMock.mockRejectedValueOnce({
      status: 500,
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

  it.each([
    { name: "네트워크 오류", error: new TypeError("Failed to fetch") },
    {
      name: "시간 초과",
      error: new DOMException("signal timed out", "TimeoutError"),
    },
  ])(
    "$name는 원문 대신 공통 문구와 다시 시도 버튼을 보여준다",
    async ({ error }) => {
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      navigation.searchParams = new URLSearchParams("page=2");
      fetcherMock.mockRejectedValueOnce(error);
      await renderTable();

      expect(
        await screen.findByText(
          "서버에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.",
        ),
      ).toBeVisible();
      expect(screen.queryByText(error.message)).not.toBeInTheDocument();
      expect(
        screen.queryByLabelText("목록 불러오는 중"),
      ).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "다시 시도" })).toBeVisible();
    },
  );

  it("오류 표시 중 URL이 바뀌면 새 key로 다시 조회한다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    navigation.searchParams = new URLSearchParams("page=2");
    fetcherMock.mockRejectedValueOnce({
      status: 500,
      message: "목록을 불러오지 못했습니다.",
    });
    await renderTable();
    await screen.findByText("목록을 불러오지 못했습니다.");

    await act(async () => applyUrl("/admin/rows?page=3"));

    expect(await screen.findByRole("cell", { name: "청첩장" })).toBeVisible();
    expect(fetcherMock).toHaveBeenLastCalledWith("/api/admin/rows?page=3");
  });

  it("검색창에는 100자를 넘겨 입력할 수 없다", async () => {
    await renderTable();
    const user = userEvent.setup();
    const searchbox = screen.getByRole("searchbox", { name: "이름 검색" });

    await user.type(searchbox, "a".repeat(101));

    expect(searchbox).toHaveValue("a".repeat(100));
  });

  it("검색 조건 검증 오류 화면에서 조건 초기화를 누르면 URL 조건을 모두 지우고 목록을 다시 보여준다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    navigation.searchParams = new URLSearchParams(
      `q=${"a".repeat(101)}&status=hidden&sort=name&direction=asc&page=2`,
    );
    fetcherMock.mockImplementation(async (key: string) => {
      if (key.includes("q=")) {
        throw {
          status: 400,
          message: "요청 값을 확인해주세요.",
          errors: { q: ["검색어는 100자 이하로 입력해주세요."] },
        };
      }
      return buildPage();
    });
    await renderTable({ filters });

    expect(
      await screen.findByText("검색어는 100자 이하로 입력해주세요."),
    ).toBeVisible();
    expect(screen.getByRole("searchbox", { name: "이름 검색" })).toBeVisible();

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
    // 첫 목록은 fallback으로 바로 보이고 재조회는 그 뒤에 실행된다. 실패한 조건은 다시 조회하지 않는다.
    await waitFor(() => expect(fetcherMock).toHaveBeenCalledTimes(2));
    expect(fetcherMock).toHaveBeenLastCalledWith("/api/admin/rows?page=1");
  });

  it("조건 없는 목록은 재조회에 실패해도 서버가 넘긴 첫 목록을 유지한다", async () => {
    fetcherMock.mockRejectedValue({
      status: 500,
      message: "목록을 불러오지 못했습니다.",
    });

    await renderTable();

    await waitFor(() => expect(fetcherMock).toHaveBeenCalled());
    expect(screen.getByRole("cell", { name: "청첩장" })).toBeVisible();
    expect(
      screen.queryByText("목록을 불러오지 못했습니다."),
    ).not.toBeInTheDocument();
  });

  it("filters를 넘기면 필터마다 선택 상자를 표시하고, 고르면 1페이지로 URL과 조회 key에 반영한다", async () => {
    navigation.searchParams = new URLSearchParams("page=2");
    fetcherMock.mockImplementation(async (key: string) =>
      buildPage({
        page: Number(new URL(key, "http://localhost").searchParams.get("page")),
      }),
    );
    await renderTable({ filters });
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
    navigation.searchParams = new URLSearchParams("status=deleted&page=2");

    await renderTable({ filters });

    expect(await screen.findByRole("cell", { name: "청첩장" })).toBeVisible();
    expect(fetcherMock).toHaveBeenCalledExactlyOnceWith(
      "/api/admin/rows?page=2",
    );
  });

  it("빈 목록은 필터가 있으면 조건 결과 없음 문구를, 없으면 기본 문구를 보여준다", async () => {
    const emptyPage = buildPage({ items: [], total: 0, totalPages: 0 });
    fetcherMock.mockResolvedValue(emptyPage);
    const { unmount } = await renderTable({ filters, initialList: emptyPage });
    expect(screen.getByText("항목이 없습니다")).toBeVisible();
    unmount();

    navigation.searchParams = new URLSearchParams("status=active");
    await renderTable({ filters, initialList: emptyPage });
    expect(screen.getByText("조건에 맞는 항목이 없습니다")).toBeVisible();
  });

  it("actions의 Action이 성공하면 바뀐 목록을 다시 조회해 보여준다", async () => {
    // 갱신된 응답은 Action이 실행된 뒤에만 나온다.
    const action = vi.fn(async () => {
      fetcherMock.mockResolvedValue(
        buildPage({ items: [{ id: "row-1", name: "갱신된 청첩장" }] }),
      );
      return { success: true as const, data: { message: "처리했습니다." } };
    });
    await renderTable({
      actions: [{ key: "run", label: "실행", labelKeys: ["name"], action }],
    });

    // 첫 렌더의 재검증이 Action 뒤로 밀려 재조회를 대신하지 않게 먼저 끝낸다.
    await waitFor(() => expect(fetcherMock).toHaveBeenCalledOnce());

    await userEvent.click(screen.getByRole("button", { name: "청첩장 실행" }));

    expect(
      await screen.findByRole("cell", { name: "갱신된 청첩장" }),
    ).toBeVisible();
    expect(action).toHaveBeenCalledExactlyOnceWith("row-1");
  });
});
