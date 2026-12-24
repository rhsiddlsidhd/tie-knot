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
import { OffsetPagination } from "@/ui/components/molecules/OffsetPagination";
import { TableColumnHeader } from "@/ui/components/molecules/TableColumnHeader";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/ui/components/ui/table";
import { Empty, EmptyDescription } from "../ui/empty";

interface DataTableColumn<S extends string, T> {
  key: keyof T;
  label: string;
  sort: S | null;
  cell: DataTableCellDefinition<T>;
}

// 조회·URL 상태는 호출부가 연결한다 — 표는 값과 동작만 받는다.
// 첫 로딩과 오류는 호출부의 Suspense·Error Boundary가 맡는다.
interface DataTableState<T, S extends string> {
  list: OffsetList<T>;
  query: {
    page: number;
    sortState: SortState<S>;
    /** 검색어나 필터 중 하나라도 적용됐는지 여부 */
    isFiltered: boolean;
  };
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
  const columnCount = columns.length + Number(hasActions);

  return (
    <div className="space-y-4">
      <Table>
        <TableHeader className="bg-muted border-b">
          <TableRow>
            {columns.map((column) => (
              <TableColumnHeader
                key={String(column.key)}
                label={column.label}
                sortKey={column.sort}
                sortState={query.sortState}
                onSort={tableState.toggleSort}
              />
            ))}
            {hasActions && <TableHead>관리</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody
          aria-label="목록"
          aria-busy={isPending ? "true" : undefined}
          className={isPending ? "opacity-50" : undefined}
        >
          {items.length === 0 && (
            <TableRow>
              <TableCell colSpan={columnCount}>
                <Empty>
                  <EmptyDescription>
                    {query.isFiltered ? FILTERED_EMPTY_MESSAGE : EMPTY_MESSAGE}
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
      </Table>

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
