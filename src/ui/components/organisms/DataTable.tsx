"use client";

import type { OffsetList } from "@/domain/offset";
import type { SortState } from "@/lib/sort-cycle";
import {
  DataTableActionsCell,
  type DataTableAction,
} from "@/ui/components/molecules/DataTableActionsCell";
import {
  DataTableCell,
  type DataTableCellDefinition,
} from "@/ui/components/molecules/DataTableCell";
import {
  DataTableFrame,
  type DataTableHeading,
} from "@/ui/components/molecules/DataTableFrame";
import { OffsetPagination } from "@/ui/components/molecules/OffsetPagination";

import { Spinner } from "@/ui/components/ui/spinner";
import { TableBody, TableCell, TableRow } from "@/ui/components/ui/table";
import { Empty, EmptyDescription } from "../ui/empty";

interface DataTableColumn<S extends string, T> extends DataTableHeading<S> {
  key: keyof T;
  cell: DataTableCellDefinition<T>;
}

// 조회·URL 상태는 호출부가 연결한다 — 표는 값과 동작만 받는다.
// 보여줄 목록이 없는 로딩과 오류는 호출부의 Suspense·Error Boundary가 맡는다.
interface DataTableState<T, S extends string> {
  list: OffsetList<T>;
  query: {
    page: number;
    sortState: SortState<S>;
    /** 검색어나 필터 중 하나라도 적용됐는지 여부 */
    isFiltered: boolean;
  };
  /** isPending이면 list는 이전 조건의 목록이거나 보정할 페이지의 목록이다. */
  status: { isPending: boolean };
  setPage: (page: number) => void;
  toggleSort: (sortKey: S) => void;
  refresh: () => unknown;
}

interface DataTableProps<T extends { id: string }, S extends string> {
  tableState: DataTableState<T, S>;
  columns: readonly DataTableColumn<S, T>[];
  actions?: readonly DataTableAction<T>[];
}

const FILTERED_EMPTY_MESSAGE = "조건에 맞는 항목이 없습니다";
const EMPTY_MESSAGE = "항목이 없습니다";

const DataTable = <T extends { id: string }, S extends string>({
  tableState,
  columns,
  actions = [],
}: DataTableProps<T, S>) => {
  const { list, query, status } = tableState;
  const { items } = list;
  const { isPending } = status;
  const hasActions = actions.length > 0;
  const emptyMessage = query.isFiltered
    ? FILTERED_EMPTY_MESSAGE
    : EMPTY_MESSAGE;
  const columnCount = columns.length + Number(hasActions);

  return (
    <div className="space-y-4">
      <div className="relative">
        <DataTableFrame
          columns={columns}
          hasActions={hasActions}
          sortState={query.sortState}
          onSort={tableState.toggleSort}
        >
          <TableBody
            aria-label="목록"
            aria-busy={isPending ? "true" : undefined}
            // 응답이 오면 행이 바뀌므로 다른 항목에 실행되지 않게 행의 조작을 막는다.
            inert={isPending}
            className={isPending ? "opacity-50" : undefined}
          >
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={columnCount}>
                  <Empty>
                    <EmptyDescription>
                      {isPending ? "\u00a0" : emptyMessage}
                    </EmptyDescription>
                  </Empty>
                </TableCell>
              </TableRow>
            )}

            {items.map((item) => (
              <TableRow key={item.id}>
                {columns.map((column) => (
                  <DataTableCell
                    key={String(column.key)}
                    item={item}
                    fieldKey={column.key}
                    label={column.label}
                    cell={column.cell}
                    onChanged={tableState.refresh}
                  />
                ))}
                {hasActions && (
                  <DataTableActionsCell
                    item={item}
                    actions={actions}
                    onChanged={tableState.refresh}
                  />
                )}
              </TableRow>
            ))}
          </TableBody>
        </DataTableFrame>
        {/* inert인 tbody는 스크린 리더가 읽지 않으므로 표 밖에서 알린다. top-10은 열 제목의 높이다. */}
        {isPending && (
          <div
            role="status"
            aria-label="목록 불러오는 중"
            className="pointer-events-none absolute inset-x-0 top-10 bottom-0 flex items-center justify-center"
          >
            <Spinner />
          </div>
        )}
      </div>

      <OffsetPagination
        page={query.page}
        totalPages={list.totalPages}
        total={list.total}
        onPageChange={tableState.setPage}
      />
    </div>
  );
};

export { DataTable };
export type { DataTableColumn, DataTableState, DataTableProps };
