import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ApiResponse } from "@/domain/error";
import {
  DataTable,
  type DataTableColumn,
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

  it("셀 타입에 맞게 금액·날짜·평점·상태 값을 표시한다", () => {
    interface TypedRow {
      id: string;
      price: number;
      createdAt: string;
      rating: number;
      status: string;
    }
    render(
      <DataTable<TypedRow, "price">
        tableState={{
          list: {
            items: [
              {
                id: "1",
                price: 12000,
                createdAt: "2026-09-01T00:00:00.000Z",
                rating: 4,
                status: "PAID",
              },
            ],
            total: 1,
            totalPages: 1,
            page: 1,
            limit: 10,
          },
          query: {
            page: 1,
            q: "",
            sortState: null,
            params: {},
            isFiltered: false,
          },
          status: { isPending: false },
          refresh: vi.fn(),
          setPage: vi.fn(),
          setSearch: vi.fn(),
          toggleSort: vi.fn(),
          setParam: vi.fn(),
        }}
        columns={[
          {
            key: "price",
            label: "금액",
            sort: null,
            cell: { type: "currency" },
          },
          {
            key: "createdAt",
            label: "작성일",
            sort: null,
            cell: { type: "date" },
          },
          {
            key: "rating",
            label: "평점",
            sort: null,
            cell: { type: "rating", max: 5 },
          },
          {
            key: "status",
            label: "상태",
            sort: null,
            cell: { type: "status", labels: { PAID: "결제 완료" } },
          },
        ]}
        searchField={{ label: "검색" }}
      />,
    );

    expect(screen.getByRole("cell", { name: "12,000원" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "2026.9.1" })).toBeVisible();
    expect(screen.getByLabelText("평점 4점")).toBeVisible();
    expect(screen.getByRole("cell", { name: "결제 완료" })).toBeVisible();
    expect(screen.getByText("결제 완료")).toHaveAttribute("data-slot", "badge");
  });

  it("status 셀에 variants가 있으면 값에 맞는 배지 모양을, 없으면 outline을 쓴다", () => {
    render(
      <DataTable<{ id: string; status: string }, string>
        tableState={{
          list: {
            items: [
              { id: "1", status: "PAID" },
              { id: "2", status: "CANCELLED" },
              { id: "3", status: "REFUNDED" },
            ],
            total: 3,
            totalPages: 1,
            page: 1,
            limit: 10,
          },
          query: {
            page: 1,
            q: "",
            sortState: null,
            params: {},
            isFiltered: false,
          },
          status: { isPending: false },
          refresh: vi.fn(),
          setPage: vi.fn(),
          setSearch: vi.fn(),
          toggleSort: vi.fn(),
          setParam: vi.fn(),
        }}
        columns={[
          {
            key: "status",
            label: "상태",
            sort: null,
            cell: {
              type: "status",
              labels: {
                PAID: "결제 완료",
                CANCELLED: "취소",
                REFUNDED: "환불",
              },
              variants: { PAID: "default", CANCELLED: "destructive" },
            },
          },
        ]}
        searchField={{ label: "검색" }}
      />,
    );

    expect(screen.getByText("결제 완료")).toHaveAttribute(
      "data-variant",
      "default",
    );
    expect(screen.getByText("취소")).toHaveAttribute(
      "data-variant",
      "destructive",
    );
    expect(screen.getByText("환불")).toHaveAttribute("data-variant", "outline");
  });

  it("상태 라벨에 없는 값은 원래 값을 그대로 표시한다", () => {
    render(
      <DataTable<{ id: string; status: string }, string>
        tableState={{
          list: {
            items: [{ id: "4", status: "UNKNOWN" }],
            total: 1,
            totalPages: 1,
            page: 1,
            limit: 10,
          },
          query: {
            page: 1,
            q: "",
            sortState: null,
            params: {},
            isFiltered: false,
          },
          status: { isPending: false },
          refresh: vi.fn(),
          setPage: vi.fn(),
          setSearch: vi.fn(),
          toggleSort: vi.fn(),
          setParam: vi.fn(),
        }}
        columns={[
          {
            key: "status",
            label: "상태",
            sort: null,
            cell: { type: "status", labels: { PAID: "결제 완료" } },
          },
        ]}
        searchField={{ label: "검색" }}
      />,
    );

    expect(screen.getByRole("cell", { name: "UNKNOWN" })).toBeVisible();
  });

  it("값이 없는 셀은 비워 둔다", () => {
    renderTable({
      tableState: buildTableState({
        items: [{ id: "1", name: undefined as never }],
      }),
    });

    expect(screen.getAllByRole("cell")[0]).toBeEmptyDOMElement();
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

  it("상태 셀은 불리언 값을 문자열 키로 찾아 표시한다", () => {
    render(
      <DataTable<{ id: string; isActive: boolean }, never>
        tableState={buildStaticTableState([
          { id: "1", isActive: true },
          { id: "2", isActive: false },
        ])}
        columns={[
          {
            key: "isActive",
            label: "등록 상태",
            sort: null,
            cell: {
              type: "status",
              labels: { true: "등록 가능", false: "등록 중단" },
            },
          },
        ]}
        searchField={{ label: "검색" }}
      />,
    );

    expect(screen.getByRole("cell", { name: "등록 가능" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "등록 중단" })).toBeVisible();
  });

  it("link 셀은 href의 {id}를 인코딩한 행 id로 바꾼 링크로 값을 표시한다", () => {
    render(
      <DataTable<Row, never>
        tableState={buildStaticTableState([
          { id: "a b/1", name: "봄빛 청첩장" },
        ])}
        columns={[
          {
            key: "name",
            label: "이름",
            sort: null,
            cell: { type: "link", href: "/items/{id}/edit" },
          },
        ]}
        searchField={{ label: "검색" }}
      />,
    );

    expect(screen.getByRole("link", { name: "봄빛 청첩장" })).toHaveAttribute(
      "href",
      "/items/a%20b%2F1/edit",
    );
  });

  it("link 셀에 secondaryKey가 있으면 같은 행의 다른 필드를 링크 밖 아래 줄에 표시한다", () => {
    render(
      <DataTable<{ id: string; title: string; description: string }, never>
        tableState={buildStaticTableState([
          { id: "1", title: "봄빛 청첩장", description: "꽃 무늬 카드" },
        ])}
        columns={[
          {
            key: "title",
            label: "상품명",
            sort: null,
            cell: {
              type: "link",
              href: "/items/{id}",
              secondaryKey: "description",
            },
          },
        ]}
        searchField={{ label: "검색" }}
      />,
    );

    const description = screen.getByText("꽃 무늬 카드");
    expect(description).toHaveClass("text-muted-foreground");
    expect(description.closest("a")).toBeNull();
    expect(screen.getByRole("link", { name: "봄빛 청첩장" })).toBeVisible();
  });

  it("image 셀은 altKey 필드 값을 대체 텍스트로 쓴 썸네일을 표시한다", () => {
    render(
      <DataTable<{ id: string; thumbnail: string; title: string }, never>
        tableState={buildStaticTableState([
          { id: "1", thumbnail: "/product.jpg", title: "봄빛 청첩장" },
        ])}
        columns={[
          {
            key: "thumbnail",
            label: "썸네일",
            sort: null,
            cell: { type: "image", altKey: "title" },
          },
        ]}
        searchField={{ label: "검색" }}
      />,
    );

    const image = screen.getByRole("img", { name: "봄빛 청첩장" });
    expect(decodeURIComponent(image.getAttribute("src") ?? "")).toContain(
      "/product.jpg",
    );
  });

  it("badges 셀은 값이 true인 불리언 필드의 라벨만 표시한다", () => {
    render(
      <DataTable<{ id: string; isPremium: boolean; isFeatured: boolean }, never>
        tableState={buildStaticTableState([
          { id: "1", isPremium: true, isFeatured: false },
        ])}
        columns={[
          {
            key: "isPremium",
            label: "표시",
            sort: null,
            cell: {
              type: "badges",
              items: [
                { key: "isPremium", label: "프리미엄" },
                { key: "isFeatured", label: "추천" },
              ],
            },
          },
        ]}
        searchField={{ label: "검색" }}
      />,
    );

    expect(screen.getByText("프리미엄")).toBeVisible();
    expect(screen.queryByText("추천")).not.toBeInTheDocument();
  });

  describe("인라인 변경 셀", () => {
    interface InlineRow {
      id: string;
      status: string;
      attached: boolean;
    }
    type InlineAction<V> = (
      id: string,
      value: V,
    ) => Promise<ApiResponse<{ message: string }>>;

    const success: ApiResponse<{ message: string }> = {
      success: true,
      data: { message: "변경했습니다." },
    };
    const failure: ApiResponse<{ message: string }> = {
      success: false,
      error: { category: "FORBIDDEN", message: "권한이 없습니다." },
    };

    const buildInlineTable = (
      items: InlineRow[],
      {
        selectAction = vi.fn(),
        toggleAction = vi.fn(),
        refresh = vi.fn(),
      }: {
        selectAction?: InlineAction<string>;
        toggleAction?: InlineAction<boolean>;
        refresh?: () => unknown;
      } = {},
    ) => {
      const columns: readonly DataTableColumn<never, InlineRow>[] = [
        {
          key: "attached",
          label: "연결",
          sort: null,
          cell: { type: "toggle", label: "연결 여부", action: toggleAction },
        },
        {
          key: "status",
          label: "판매 상태",
          sort: null,
          cell: {
            type: "select",
            options: [
              { value: "active", label: "판매중" },
              { value: "inactive", label: "비활성" },
            ],
            action: selectAction,
          },
        },
      ];
      return (
        <DataTable<InlineRow, never>
          tableState={{ ...buildStaticTableState(items), refresh }}
          columns={columns}
          searchField={{ label: "검색" }}
        />
      );
    };

    const deferred = () => {
      let resolve!: (value: ApiResponse<{ message: string }>) => void;
      let reject!: (error: unknown) => void;
      const promise = new Promise<ApiResponse<{ message: string }>>(
        (resolvePromise, rejectPromise) => {
          resolve = resolvePromise;
          reject = rejectPromise;
        },
      );
      return { promise, resolve, reject };
    };

    const row: InlineRow = { id: "p-1", status: "active", attached: false };

    it("서버 값을 표시하고, 요청 중에는 고른 값을 보여주며 입력을 막는다", async () => {
      const request = deferred();
      const selectAction = vi.fn().mockReturnValue(request.promise);
      const user = userEvent.setup();
      render(buildInlineTable([row], { selectAction }));

      const select = screen.getByRole("combobox", { name: "판매 상태" });
      expect(select).toHaveTextContent("판매중");

      await user.click(select);
      await user.click(await screen.findByRole("option", { name: "비활성" }));

      expect(selectAction).toHaveBeenCalledExactlyOnceWith("p-1", "inactive");
      expect(select).toHaveTextContent("비활성");
      expect(select).toBeDisabled();

      await act(async () => request.resolve(success));
    });

    it("성공하면 메시지를 알리고 목록을 다시 조회한다", async () => {
      const toggleAction = vi.fn().mockResolvedValue(success);
      const refresh = vi.fn();
      const user = userEvent.setup();
      render(buildInlineTable([row], { toggleAction, refresh }));

      await user.click(screen.getByRole("checkbox", { name: "연결 여부" }));

      await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
      expect(toggleAction).toHaveBeenCalledExactlyOnceWith("p-1", true);
      expect(toastMocks.success).toHaveBeenCalledWith("변경했습니다.");
    });

    it("실패 응답이면 오류를 알리고 서버 값으로 돌아간다", async () => {
      const toggleAction = vi.fn().mockResolvedValue(failure);
      const refresh = vi.fn();
      const user = userEvent.setup();
      render(buildInlineTable([row], { toggleAction, refresh }));
      const checkbox = screen.getByRole("checkbox", { name: "연결 여부" });

      await user.click(checkbox);

      await waitFor(() =>
        expect(toastMocks.error).toHaveBeenCalledWith("권한이 없습니다."),
      );
      await waitFor(() => expect(checkbox).not.toBeChecked());
      expect(checkbox).toBeEnabled();
      expect(refresh).not.toHaveBeenCalled();
    });

    it("요청이 예외로 끝나면 일반 오류를 알리고 서버 값으로 돌아간다", async () => {
      const request = deferred();
      const selectAction = vi.fn().mockReturnValue(request.promise);
      const user = userEvent.setup();
      render(buildInlineTable([row], { selectAction }));
      const select = screen.getByRole("combobox", { name: "판매 상태" });

      await user.click(select);
      await user.click(await screen.findByRole("option", { name: "비활성" }));
      await act(async () => request.reject(new Error("network")));

      await waitFor(() =>
        expect(toastMocks.error).toHaveBeenCalledWith(
          "작업을 완료하지 못했습니다. 다시 시도해주세요.",
        ),
      );
      expect(select).toHaveTextContent("판매중");
      expect(select).toBeEnabled();
    });

    it("같은 행의 새 응답을 받으면 새 서버 값을 표시한다", () => {
      const { rerender } = render(buildInlineTable([row]));

      rerender(
        buildInlineTable([{ ...row, status: "inactive", attached: true }]),
      );

      expect(
        screen.getByRole("combobox", { name: "판매 상태" }),
      ).toHaveTextContent("비활성");
      expect(screen.getByRole("checkbox", { name: "연결 여부" })).toBeChecked();
    });

    it("toggle 셀에 labelKey가 있으면 행 값을 앞에 붙여 체크박스 이름을 짓는다", () => {
      const columns: readonly DataTableColumn<
        never,
        { id: string; title: string; attached: boolean }
      >[] = [
        {
          key: "attached",
          label: "연결",
          sort: null,
          cell: {
            type: "toggle",
            label: "연결",
            labelKey: "title",
            action: vi.fn(),
          },
        },
      ];

      render(
        <DataTable
          tableState={buildStaticTableState([
            { id: "p-1", title: "봄 청첩장", attached: true },
            { id: "p-2", title: "겨울 청첩장", attached: false },
          ])}
          columns={columns}
          searchField={{ label: "검색", placeholder: "검색" }}
        />,
      );

      expect(
        screen.getByRole("checkbox", { name: "봄 청첩장 연결" }),
      ).toBeChecked();
      expect(
        screen.getByRole("checkbox", { name: "겨울 청첩장 연결" }),
      ).not.toBeChecked();
    });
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
