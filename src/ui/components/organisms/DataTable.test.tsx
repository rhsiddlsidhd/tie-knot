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
  {
    key: "name",
    label: "이름",
    sort: "name",
    width: 100,
    cell: { type: "text" },
  },
] as const;

const buildTableState = (
  overrides: Partial<{
    items: Row[] | undefined;
    pageInfo: { total: number; totalPages: number };
    isPending: boolean;
    isFiltered: boolean;
    sortState: SortState<"name">;
  }> = {},
) => ({
  items: [{ id: "1", name: "청첩장" }],
  pageInfo: { total: 1, totalPages: 1 },
  isPending: false,
  mutate: vi.fn(),
  page: 1,
  isFiltered: false,
  sortState: null,
  setPage: vi.fn(),
  toggleSort: vi.fn(),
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
          sortState: tableState.sortState,
          isFiltered: tableState.isFiltered,
        },
        status: { isPending: tableState.isPending },
        refresh: tableState.mutate,
        setPage: tableState.setPage,
        toggleSort: tableState.toggleSort,
      }}
      columns={columns}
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

  it("갱신 중이면 행의 버튼을 막고 열 제목과 페이지 버튼은 계속 쓸 수 있다", async () => {
    const tableState = buildTableState({
      isPending: true,
      pageInfo: { total: 25, totalPages: 3 },
    });
    renderTable({
      tableState,
      actions: [
        { key: "run", label: "실행", labelKeys: ["name"], action: vi.fn() },
      ],
    });

    // jsdom은 inert의 클릭 차단을 구현하지 않으므로 버튼이 inert 영역에 속하는지로 확인한다.
    expect(
      screen.getByRole("button", { name: "청첩장 실행" }).closest("[inert]"),
    ).toBe(screen.getByRole("rowgroup", { name: "목록" }));
    const sortButton = screen.getByRole("button", { name: "이름 정렬" });
    const pageButton = screen.getByRole("button", { name: "2페이지" });
    expect(sortButton.closest("[inert]")).toBeNull();
    expect(pageButton.closest("[inert]")).toBeNull();
    await userEvent.click(sortButton);
    await userEvent.click(pageButton);
    expect(tableState.toggleSort).toHaveBeenCalledWith("name");
    expect(tableState.setPage).toHaveBeenCalledWith(2);
  });

  it("갱신 중이 아니면 행의 버튼을 막지 않는다", () => {
    renderTable({
      actions: [
        { key: "run", label: "실행", labelKeys: ["name"], action: vi.fn() },
      ],
    });

    expect(
      screen.getByRole("button", { name: "청첩장 실행" }).closest("[inert]"),
    ).toBeNull();
  });

  it("갱신 중에는 표 밖에 조회 중 표시를 겹치고 클릭을 가로막지 않는다", () => {
    renderTable({ tableState: buildTableState({ isPending: true }) });

    const status = screen.getByRole("status", { name: "목록 불러오는 중" });
    expect(status).toBeVisible();
    expect(status.closest("[inert]")).toBeNull();
    expect(status.closest('[data-slot="table-container"]')).toBeNull();
    expect(status).toHaveClass("pointer-events-none");
  });

  it.each([{ isFiltered: false }, { isFiltered: true }])(
    "항목이 없는 상태에서 갱신 중이면 빈 목록 문구 대신 조회 중 표시를 보여준다 (조건 적용: $isFiltered)",
    ({ isFiltered }) => {
      renderTable({
        tableState: buildTableState({ items: [], isPending: true, isFiltered }),
      });

      expect(screen.queryByText(/항목이 없습니다/)).not.toBeInTheDocument();
      expect(
        screen.getByRole("status", { name: "목록 불러오는 중" }),
      ).toBeVisible();
    },
  );

  it("갱신 중이 아니면 오류와 조회 중 표시를 그리지 않는다", () => {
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

  it("조회 조건이 있는데 항목이 없으면 조건 결과 없음 문구를 보여준다", () => {
    renderTable({
      tableState: buildTableState({
        items: [],
        isFiltered: true,
      }),
    });

    expect(screen.getByText("조건에 맞는 항목이 없습니다")).toBeVisible();
    expect(screen.queryByText("항목이 없습니다")).not.toBeInTheDocument();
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
        {
          key: "name",
          label: "이름",
          sort: "name",
          width: 100,
          cell: { type: "text" },
        },
        {
          key: "id",
          label: "메모",
          sort: null,
          width: 100,
          cell: { type: "text" },
        },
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
        {
          key: "name",
          label: "관리",
          sort: null,
          width: 100,
          cell: { type: "text" },
        },
        {
          key: "id",
          label: "관리",
          sort: null,
          width: 100,
          cell: { type: "text" },
        },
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
      actions: [{ key: "run", label: "실행", labelKeys: ["name"], action }],
    });

    expect(screen.getByRole("columnheader", { name: "관리" })).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "청첩장 실행" }));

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
      actions: [
        { key: "run", label: "실행", labelKeys: ["name"], action: vi.fn() },
      ],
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
      actions: [{ key: "run", label: "실행", labelKeys: ["name"], action }],
    });

    await userEvent.click(screen.getByRole("button", { name: "청첩장 실행" }));

    await waitFor(() => expect(action).toHaveBeenCalledExactlyOnceWith("1"));
  });

  it("셀에서 값을 바꾸면 그 행의 id로 실행하고 목록을 다시 조회한다", async () => {
    const action = vi.fn().mockResolvedValue({
      success: true,
      data: { message: "변경했습니다." },
    });
    const refresh = vi.fn();
    render(
      <DataTable<{ id: string; status: string }, never>
        tableState={{
          ...buildStaticTableState([{ id: "p-1", status: "active" }]),
          refresh,
        }}
        columns={[
          {
            key: "status",
            label: "판매 상태",
            sort: null,
            width: 100,
            cell: {
              type: "select",
              options: [
                { value: "active", label: "판매중" },
                { value: "inactive", label: "비활성" },
              ],
              action,
            },
          },
        ]}
      />,
    );

    await userEvent.click(screen.getByRole("combobox", { name: "판매 상태" }));
    await userEvent.click(
      await screen.findByRole("option", { name: "비활성" }),
    );

    await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    expect(action).toHaveBeenCalledExactlyOnceWith("p-1", "inactive");
  });
});

function buildStaticTableState<T>(items: T[]): DataTableState<T, never> {
  return {
    list: { items, total: items.length, totalPages: 1, page: 1, limit: 10 },
    query: { page: 1, sortState: null, isFiltered: false },
    status: { isPending: false },
    refresh: vi.fn(),
    setPage: vi.fn(),
    toggleSort: vi.fn(),
  };
}
