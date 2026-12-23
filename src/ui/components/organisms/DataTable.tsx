"use client";

import type { OffsetPage } from "@/domain/offset";
import type { SortState } from "@/lib/sort-cycle";
import {
  DataTableActions,
  type DataTableActionsConfig,
} from "@/ui/components/molecules/DataTableActions";
import {
  DataTableToolbar,
  type DataTableToolbarProps,
} from "@/ui/components/molecules/DataTableToolbar";
import {
  SearchInputBar,
  type SearchInputBarProps,
} from "@/ui/components/molecules/SearchInputBar";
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
import { RatingStars } from "./RatingStars";
import { formatKstDate } from "@/lib/date";
import { cn } from "@/lib/cn";

type DataTableCell =
  | { type: "text"; lineClamp?: boolean }
  | { type: "currency" }
  | { type: "date" }
  | { type: "rating"; max: number }
  | { type: "status"; labels: Readonly<Record<string, string>> };

interface DataTableColumn<S extends string, T> {
  key: keyof T;
  label: string;
  sort: S | null;
  cell: DataTableCell;
}

// 조회·URL 상태는 호출부가 연결한다 — 표는 값과 동작만 받는다.
// 첫 로딩과 오류는 호출부의 Suspense·Error Boundary가 맡는다.
interface DataTableList<T, S extends string> {
  data: OffsetPage<T>;
  query: { page: number; q: string; sortState: SortState<S> };
  status: { isPending: boolean };
  setPage: (page: number) => void;
  setSearch: (search: string) => void;
  toggleSort: (sortKey: S) => void;
  refresh: () => unknown;
}

interface DataTableProps<T, S extends string> {
  list: DataTableList<T, S>;
  columns: readonly DataTableColumn<S, T>[];
  search: Omit<SearchInputBarProps, "query" | "onSearch">;
  toolbar?: DataTableToolbarProps<string>;
  actions?: DataTableActionsConfig<T>;
}

const FILTERED_EMPTY_DESCRIPTION = "조건에 맞는 결과가 없습니다";

function formatCellValue(value: unknown, cell: DataTableCell) {
  if (value === null || value === undefined) return null;

  switch (cell.type) {
    case "currency":
      return typeof value === "number"
        ? `${value.toLocaleString("ko-KR")}원`
        : String(value);

    case "date":
      return typeof value === "string" || value instanceof Date
        ? formatKstDate(value)
        : String(value);

    case "rating":
      return typeof value === "number" ? (
        <RatingStars max={cell.max} value={value} size="sm" />
      ) : (
        String(value)
      );

    case "status":
      return cell.labels[String(value)] ?? String(value);

    case "text":
      return (
        <span
          className={cn(
            "wrap-break-word whitespace-pre-wrap",
            cell.lineClamp && "line-clamp-2 max-w-xs",
          )}
        >
          {String(value)}
        </span>
      );
  }
}

const DataTable = <T, S extends string>({
  list,
  columns,
  search,
  toolbar,
  actions,
}: DataTableProps<T, S>) => {
  const searchProps: SearchInputBarProps = {
    ...search,
    query: list.query.q,
    onSearch: list.setSearch,
  };
  const { data, query, status } = list;
  const { items } = data;
  const { isPending } = status;
  const refresh = () => void list.refresh();
  const hasActions = Boolean(actions?.commands.length);
  const columnCount = columns.length + Number(hasActions);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        {toolbar && <DataTableToolbar {...toolbar} />}
        <div className="ml-auto w-full min-w-0 sm:max-w-sm">
          <SearchInputBar {...searchProps} />
        </div>
      </div>

      <Table>
        <TableHeader className="bg-muted border-b">
          <TableRow>
            {columns.map((column) => (
              <TableColumnHeader
                key={String(column.key)}
                label={column.label}
                sortKey={column.sort}
                sortState={query.sortState}
                onSort={list.toggleSort}
              />
            ))}
            {hasActions && <TableHead>{actions?.label ?? "관리"}</TableHead>}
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
                    {FILTERED_EMPTY_DESCRIPTION}
                  </EmptyDescription>
                </Empty>
              </TableCell>
            </TableRow>
          )}

          {items.map((item, rowIndex) => {
            const id = actions ? item[actions.idKey] : undefined;
            return (
              <TableRow key={typeof id === "string" ? id : rowIndex}>
                {columns.map((column) => (
                  <TableCell key={String(column.key)}>
                    {formatCellValue(item[column.key], column.cell)}
                  </TableCell>
                ))}
                {hasActions && actions && (
                  <TableCell>
                    {typeof id === "string" && (
                      <DataTableActions
                        id={id}
                        item={item}
                        commands={actions.commands}
                        onChanged={refresh}
                      />
                    )}
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <OffsetPagination
        page={query.page}
        totalPages={data.totalPages}
        total={data.total}
        onPageChange={list.setPage}
      />
    </div>
  );
};

export { DataTable };
export type { DataTableCell, DataTableColumn, DataTableList, DataTableProps };
