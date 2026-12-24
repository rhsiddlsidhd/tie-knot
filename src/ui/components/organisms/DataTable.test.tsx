import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  DataTable,
  type DataTableState,
} from "@/ui/components/organisms/DataTable";
import type { SortState } from "@/lib/sort-cycle";

const toastMocks = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast: toastMocks }));

interface Row {
  id: string;
  name: string;
}

const columns = [
  { key: "name", label: "이름", sort: "name", cell: { type: "text" } },
] as const;

const statusFilters = [
  {
    param: "status",
    label: "상태 필터",
    options: [{ label: "활성", value: "active" }],
  },
];

const buildTableState = (
  overrides: Partial<{
    items: Row[] | undefined;
    pageInfo: { total: number; totalPages: number };
    isPending: boolean;
    q: string;
    isFiltered: boolean;
    sortState: SortState<"name">;
    params: Record<string, string | null>;
  }> = {},
) => ({
  items: [{ id: "1", name: "청첩장" }],
  pageInfo: { total: 1, totalPages: 1 },
  isPending: false,
  mutate: vi.fn(),
  page: 1,
  q: "",
  isFiltered: false,
  sortState: null,
  params: {},
  setPage: vi.fn(),
  setSearch: vi.fn(),
  toggleSort: vi.fn(),
  setParam: vi.fn(),
  ...overrides,
});

const renderTable = ({
  tableState = buildTableState(),
  ...props
}: Partial<
  Omit<ComponentProps<typeof DataTable<Row, "name">>, "tableState">
> & {
  tableState?: ReturnType<typeof buildTableState>;
} = {}) =>
  render(
    <DataTable<Row, "name">
      tableState={{
        list: {
          items: tableState.items ?? [],
          total: tableState.pageInfo.total,
          totalPages: tableState.pageInfo.totalPages,
          page: tableState.page,
          limit: 10,
        },
        query: {
          page: tableState.page,
          q: tableState.q,
          sortState: tableState.sortState,
          params: tableState.params,
          isFiltered: tableState.isFiltered,
        },
        status: { isPending: tableState.isPending },
        refresh: tableState.mutate,
        setPage: tableState.setPage,
        setSearch: tableState.setSearch,
        toggleSort: tableState.toggleSort,
        setParam: tableState.setParam,
      }}
      columns={columns}
      searchField={{ label: "이름 검색", placeholder: "이름" }}
      {...props}
    />,
  );

describe("DataTable", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("컬럼이 지정한 행 필드를 body에 표시한다", () => {
    renderTable();

    expect(screen.getByRole("cell", { name: "청첩장" })).toBeVisible();
    expect(screen.getByRole("rowgroup", { name: "목록" })).not.toHaveAttribute(
      "aria-busy",
    );
  });

  it("갱신 중이면 body를 busy로 알리고 이전 항목을 흐리게 유지한다", () => {
    renderTable({ tableState: buildTableState({ isPending: true }) });

    const body = screen.getByRole("rowgroup", { name: "목록" });
    expect(body).toHaveAttribute("aria-busy", "true");
    expect(body).toHaveClass("opacity-50");
    expect(screen.getByText("청첩장")).toBeVisible();
  });

  it("오류와 로딩 행은 표가 직접 그리지 않는다", () => {
    renderTable();

    expect(
      screen.queryByRole("button", { name: "다시 시도" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("목록 불러오는 중")).not.toBeInTheDocument();
  });

  it("조건 없이 항목이 없으면 기본 빈 목록 문구를 보여준다", () => {
    renderTable({ tableState: buildTableState({ items: [] }) });

    expect(screen.getByText("항목이 없습니다")).toBeVisible();
    expect(
      screen.queryByText("조건에 맞는 항목이 없습니다"),
    ).not.toBeInTheDocument();
  });

  it("조건 없이 항목이 없으면 기본 빈 목록 문구를 보여준다", () => {
    renderTable({
      tableState: buildTableState({ items: [] }),
    });

    expect(screen.getByText("항목이 없습니다")).toBeVisible();
  });

  it("검색어나 필터 조건이 있는데 항목이 없으면 조건 결과 없음 문구를 보여준다", () => {
    renderTable({
      tableState: buildTableState({
        items: [],
        q: "없는 이름",
        isFiltered: true,
      }),
    });

    expect(screen.getByText("조건에 맞는 항목이 없습니다")).toBeVisible();
    expect(screen.queryByText("항목이 없습니다")).not.toBeInTheDocument();
  });

  it("필터 정의마다 현재 값을 고른 선택 상자와 현재 검색어를 표 위에 보여준다", () => {
    renderTable({
      tableState: buildTableState({ q: "청첩", params: { status: "active" } }),
      filters: statusFilters,
    });

    expect(
      screen.getByRole("combobox", { name: "상태 필터" }),
    ).toHaveTextContent("활성");
    expect(screen.getByLabelText("이름 검색")).toHaveValue("청첩");
    expect(screen.getByPlaceholderText("이름")).toBeVisible();
  });

  it("필터 값을 고르면 목록의 해당 조건을 바꾼다", async () => {
    const tableState = buildTableState({ params: { status: null } });
    renderTable({ tableState, filters: statusFilters });
    const user = userEvent.setup();

    await user.click(screen.getByRole("combobox", { name: "상태 필터" }));
    await user.click(await screen.findByRole("option", { name: "활성" }));

    expect(tableState.setParam).toHaveBeenCalledExactlyOnceWith(
      "status",
      "active",
    );
  });

  it.each([{ filters: undefined }, { filters: [] }])(
    "필터 정의가 없으면 선택 상자를 그리지 않는다 ($filters)",
    ({ filters }) => {
      renderTable(filters ? { filters } : {});

      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    },
  );

  it("검색 옵션을 Enter로 지정하면 Enter에서 목록 검색어를 적용한다", async () => {
    const tableState = buildTableState({ q: "청첩" });
    renderTable({
      tableState,
      searchField: { label: "이름 검색", options: { trigger: "enter" } },
    });
    const input = screen.getByRole("searchbox", { name: "이름 검색" });
    const user = userEvent.setup();

    await user.clear(input);
    await user.type(input, "카드");
    expect(tableState.setSearch).not.toHaveBeenCalled();

    await user.keyboard("{Enter}");
    expect(tableState.setSearch).toHaveBeenCalledExactlyOnceWith("카드");
  });

  it("정렬 버튼을 누르면 해당 열의 정렬 키를 전달한다", async () => {
    const tableState = buildTableState();
    renderTable({ tableState });

    await userEvent.click(screen.getByRole("button", { name: "이름 정렬" }));

    expect(tableState.toggleSort).toHaveBeenCalledWith("name");
  });

  it("총 건수와 페이지 이동을 보여주고, 페이지를 누르면 해당 페이지로 이동한다", async () => {
    const tableState = buildTableState({
      pageInfo: { total: 25, totalPages: 3 },
    });
    renderTable({ tableState });

    expect(screen.getByText("총 25건")).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "2페이지" }));

    expect(tableState.setPage).toHaveBeenCalledWith(2);
  });

  it("정렬 키가 null인 열은 정렬 버튼 없이 표시하고 활성 열에 방향을 표시한다", () => {
    renderTable({
      columns: [
        { key: "name", label: "이름", sort: "name", cell: { type: "text" } },
        { key: "id", label: "메모", sort: null, cell: { type: "text" } },
      ],
      tableState: buildTableState({
        sortState: { key: "name", direction: "desc" },
      }),
    });

    expect(screen.getByRole("button", { name: "이름 정렬" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "메모 정렬" }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole("columnheader")[0]).toHaveAttribute(
      "aria-sort",
      "descending",
    );
  });

  it("같은 label의 열이 있어도 각 열을 렌더링한다", () => {
    renderTable({
      columns: [
        { key: "name", label: "관리", sort: null, cell: { type: "text" } },
        { key: "id", label: "관리", sort: null, cell: { type: "text" } },
      ],
    });

    expect(screen.getAllByRole("columnheader", { name: "관리" })).toHaveLength(
      2,
    );
  });

  it("actions를 지정하면 관리 열과 행별 버튼을 보여주고, 누르면 그 행의 id로 실행한다", async () => {
    const action = vi.fn().mockResolvedValue({
      success: true,
      data: { message: "처리했습니다." },
    });
    const tableState = buildTableState();
    renderTable({
      tableState,
      actions: [{ key: "run", label: "실행", action }],
    });

    expect(screen.getByRole("columnheader", { name: "관리" })).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "실행" }));

    await waitFor(() => expect(tableState.mutate).toHaveBeenCalledOnce());
    expect(action).toHaveBeenCalledExactlyOnceWith("1");
  });

  it("actions가 없거나 비어 있으면 관리 열을 만들지 않는다", () => {
    const { unmount } = renderTable();
    expect(screen.getAllByRole("columnheader")).toHaveLength(1);
    unmount();

    renderTable({ actions: [] });
    expect(screen.getAllByRole("columnheader")).toHaveLength(1);
  });

  it("빈 목록 행은 관리 열까지 포함해 가로로 채운다", () => {
    renderTable({
      tableState: buildTableState({ items: [] }),
      actions: [{ key: "run", label: "실행", action: vi.fn() }],
    });

    expect(screen.getByText("항목이 없습니다").closest("td")).toHaveAttribute(
      "colspan",
      "2",
    );
  });

  it("행의 id를 관리 작업의 행 식별자로 쓴다", async () => {
    const action = vi.fn().mockResolvedValue({
      success: true,
      data: { message: "처리했습니다." },
    });
    renderTable({
      actions: [{ key: "run", label: "실행", action }],
    });

    await userEvent.click(screen.getByRole("button", { name: "실행" }));

    await waitFor(() => expect(action).toHaveBeenCalledExactlyOnceWith("1"));
  });

  it("셀에서 값을 바꾸면 그 행의 id로 실행하고 목록을 다시 조회한다", async () => {
    const action = vi.fn().mockResolvedValue({
      success: true,
      data: { message: "변경했습니다." },
    });
    const refresh = vi.fn();
    render(
      <DataTable<{ id: string; attached: boolean }, never>
        tableState={{
          ...buildStaticTableState([{ id: "p-1", attached: false }]),
          refresh,
        }}
        columns={[
          {
            key: "attached",
            label: "연결",
            sort: null,
            cell: { type: "toggle", label: "연결 여부", action },
          },
        ]}
        searchField={{ label: "검색" }}
      />,
    );

    await userEvent.click(screen.getByRole("checkbox", { name: "연결 여부" }));

    await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    expect(action).toHaveBeenCalledExactlyOnceWith("p-1", true);
  });
});

function buildStaticTableState<T>(items: T[]): DataTableState<T, never> {
  return {
    list: { items, total: items.length, totalPages: 1, page: 1, limit: 10 },
    query: { page: 1, q: "", sortState: null, params: {}, isFiltered: false },
    status: { isPending: false },
    refresh: vi.fn(),
    setPage: vi.fn(),
    setSearch: vi.fn(),
    toggleSort: vi.fn(),
    setParam: vi.fn(),
  };
}
