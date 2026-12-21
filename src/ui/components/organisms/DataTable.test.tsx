import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import { TableCell, TableRow } from "@/ui/components/ui/table";
import { DataTable } from "@/ui/components/organisms/DataTable";
import type { DataTableList } from "@/ui/components/organisms/DataTable";

interface Row {
  id: string;
  name: string;
}

const columns = [{ label: "이름", sort: "name" as const }];

const buildList = (
  overrides: Partial<DataTableList<Row, "name">> = {},
): DataTableList<Row, "name"> => ({
  items: [{ id: "1", name: "청첩장" }],
  pageInfo: { total: 1, totalPages: 1 },
  isLoading: false,
  isValidating: false,
  error: undefined,
  mutate: vi.fn(),
  page: 1,
  q: "",
  sortState: null,
  setPage: vi.fn(),
  setSearch: vi.fn(),
  toggleSort: vi.fn(),
  ...overrides,
});

const renderTable = (
  props: Partial<ComponentProps<typeof DataTable<Row, "name">>> = {},
) =>
  render(
    <DataTable<Row, "name">
      list={buildList()}
      columns={columns}
      search={{ label: "이름 검색", placeholder: "이름" }}
      emptyDescription="등록된 항목이 없습니다"
      renderRow={(row) => (
        <TableRow key={row.id}>
          <TableCell>{row.name}</TableCell>
        </TableRow>
      )}
      {...props}
    />,
  );

describe("DataTable", () => {
  it("항목마다 renderRow 결과를 body에 배치한다", () => {
    renderTable();

    expect(screen.getByRole("cell", { name: "청첩장" })).toBeVisible();
    expect(screen.getByRole("rowgroup", { name: "목록" })).not.toHaveAttribute(
      "aria-busy",
    );
  });

  it("첫 로딩 중에는 body를 불러오는 중으로 알린다", () => {
    renderTable({ list: buildList({ items: undefined, isLoading: true }) });

    expect(screen.getByLabelText("목록 불러오는 중")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("오류가 있으면 로딩 중이어도 오류와 다시 시도 버튼을 보여주고, 다시 시도하면 목록을 다시 불러온다", async () => {
    const list = buildList({
      items: undefined,
      isLoading: true,
      error: { message: "목록을 불러오지 못했습니다." },
    });
    renderTable({ list });

    expect(screen.getByText("목록을 불러오지 못했습니다.")).toBeVisible();
    expect(screen.getByRole("rowgroup", { name: "목록" })).not.toHaveAttribute(
      "aria-busy",
    );

    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));

    expect(list.mutate).toHaveBeenCalledOnce();
  });

  it("항목이 있는 상태로 재검증 중이면 body를 busy로 알리고 항목을 유지한다", () => {
    renderTable({ list: buildList({ isValidating: true }) });

    const body = screen.getByRole("rowgroup", { name: "목록" });
    expect(body).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("청첩장")).toBeVisible();
  });

  it("항목이 없는 상태로 재검증 중이면 body를 busy로 알리지 않는다", () => {
    renderTable({ list: buildList({ items: [], isValidating: true }) });

    expect(screen.getByRole("rowgroup", { name: "목록" })).not.toHaveAttribute(
      "aria-busy",
    );
  });

  it("검색어 없이 항목이 없으면 화면별 빈 목록 문구를 보여준다", () => {
    renderTable({ list: buildList({ items: [] }) });

    expect(screen.getByText("등록된 항목이 없습니다")).toBeVisible();
  });

  it("검색어가 있는데 항목이 없으면 조건 결과 없음 문구를 보여준다", () => {
    renderTable({ list: buildList({ items: [], q: "없는 이름" }) });

    expect(screen.getByText("조건에 맞는 결과가 없습니다")).toBeVisible();
  });

  it("필터와 현재 검색어가 채워진 검색 입력을 툴바에 보여준다", () => {
    renderTable({
      list: buildList({ q: "청첩" }),
      filters: <button type="button">상태 필터</button>,
    });

    expect(screen.getByRole("button", { name: "상태 필터" })).toBeVisible();
    expect(screen.getByLabelText("이름 검색")).toHaveValue("청첩");
    expect(screen.getByPlaceholderText("이름")).toBeVisible();
  });

  it("검색 옵션을 Enter로 지정하면 Enter에서 목록 검색어를 적용한다", async () => {
    const list = buildList({ q: "청첩" });
    renderTable({
      list,
      search: { label: "이름 검색", options: { trigger: "enter" } },
    });
    const input = screen.getByRole("searchbox", { name: "이름 검색" });
    const user = userEvent.setup();

    await user.clear(input);
    await user.type(input, "카드");
    expect(list.setSearch).not.toHaveBeenCalled();

    await user.keyboard("{Enter}");
    expect(list.setSearch).toHaveBeenCalledExactlyOnceWith("카드");
  });

  it("정렬 버튼을 누르면 해당 열의 정렬 키를 전달한다", async () => {
    const list = buildList();
    renderTable({ list });

    await userEvent.click(screen.getByRole("button", { name: "이름 정렬" }));

    expect(list.toggleSort).toHaveBeenCalledWith("name");
  });

  it("총 건수와 페이지 이동을 보여주고, 페이지를 누르면 해당 페이지로 이동한다", async () => {
    const list = buildList({ pageInfo: { total: 25, totalPages: 3 } });
    renderTable({ list });

    expect(screen.getByText("총 25건")).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "2페이지" }));

    expect(list.setPage).toHaveBeenCalledWith(2);
  });

  it("건수를 모르거나 오류가 있으면 총 건수를 숨긴다", () => {
    const { unmount } = renderTable({ list: buildList({ pageInfo: null }) });
    expect(screen.queryByText(/^총 /)).not.toBeInTheDocument();
    unmount();

    renderTable({
      list: buildList({
        pageInfo: { total: 0, totalPages: 0 },
        error: { message: "목록을 불러오지 못했습니다." },
      }),
    });
    expect(screen.queryByText(/^총 /)).not.toBeInTheDocument();
  });

  it("정렬 키가 null인 열은 정렬 버튼 없이 표시하고 활성 열에 방향을 표시한다", () => {
    renderTable({
      columns: [
        { label: "이름", sort: "name" },
        { label: "메모", sort: null },
      ],
      list: buildList({ sortState: { key: "name", direction: "desc" } }),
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
        { label: "관리", sort: null },
        { label: "관리", sort: null },
      ],
    });

    expect(screen.getAllByRole("columnheader", { name: "관리" })).toHaveLength(
      2,
    );
  });

  it("필터가 걸린 채 항목이 없으면 조건 결과 없음 문구를 보여준다", () => {
    renderTable({ list: buildList({ items: [] }), isFiltered: true });

    expect(screen.getByText("조건에 맞는 결과가 없습니다")).toBeVisible();
  });

  it("검색어와 필터가 함께 있으면 조건 결과 없음 문구를 보여준다", () => {
    renderTable({
      list: buildList({ items: [], q: "없는 이름" }),
      isFiltered: true,
    });

    expect(screen.getByText("조건에 맞는 결과가 없습니다")).toBeVisible();
  });
});
