"use client";

import type { ReactNode } from "react";

import type { SortState } from "@/lib/sort-cycle";

import { OffsetPagination } from "@/ui/components/molecules/OffsetPagination";
import { SearchInputBar } from "@/ui/components/molecules/SearchInputBar";
import { TableColumnHeader } from "@/ui/components/molecules/TableColumnHeader";
import { TableQueryState } from "@/ui/components/molecules/TableQueryState";
import {
  Table,
  TableBody,
  TableHeader,
  TableRow,
} from "@/ui/components/ui/table";

interface DataTableColumn<S extends string> {
  label: string;
  sort: S | null;
  className?: string;
}

// 서버 페이지네이션 목록의 controlled state다. useOffsetList의 반환값을 그대로 넘길 수 있게
// 필요한 필드만 구조적으로 정의한다 — 골격은 이 값이 URL이나 SWR에서 왔는지 모른다.
interface DataTableList<T, S extends string> {
  // SWR에서 아직 받지 않은 목록과 발생하지 않은 오류는 undefined다.
  items?: readonly T[] | undefined;
  pageInfo: { total: number; totalPages: number } | null;
  isLoading: boolean;
  isValidating: boolean;
  error?: { message: string } | undefined;
  mutate: () => unknown;
  page: number;
  q: string;
  sortState: SortState<S>;
  setPage: (page: number) => void;
  setSearch: (q: string) => void;
  toggleSort: (key: S) => void;
}

interface DataTableSearch {
  label: string;
  placeholder?: string;
}

interface DataTableProps<T, S extends string> {
  list: DataTableList<T, S>;
  columns: readonly DataTableColumn<S>[];
  filters?: ReactNode;
  search: DataTableSearch;
  emptyDescription: string;
  // 검색어 없이 필터만 걸린 빈 목록을 "데이터 없음"과 구분하기 위한 값이다.
  isFiltered?: boolean;
  renderRow: (item: T) => ReactNode;
}

const FILTERED_EMPTY_DESCRIPTION = "조건에 맞는 결과가 없습니다";

const DataTable = <T, S extends string>({
  list,
  columns,
  filters,
  search,
  emptyDescription,
  isFiltered = false,
  renderRow,
}: DataTableProps<T, S>) => {
  const items = list.items ?? [];
  const hasItems = items.length > 0;
  // 오류를 로딩·재검증보다 먼저 판정한다. TableQueryState도 오류를 먼저 보므로 같은 값을 넘긴다.
  const isLoading = !list.error && list.isLoading;
  const isRefreshing = !list.error && list.isValidating && hasItems;
  // 첫 로딩·오류 중에는 건수를 모른다 — "총 0건"으로 보이지 않게 숨긴다.
  const pageInfo = list.error ? null : list.pageInfo;
  const refresh = () => {
    void list.mutate();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-wrap gap-4">{filters}</div>
        <div className="w-full sm:max-w-sm">
          <SearchInputBar
            value={list.q}
            onSearch={list.setSearch}
            label={search.label}
            {...(search.placeholder !== undefined
              ? { placeholder: search.placeholder }
              : {})}
          />
        </div>
      </div>

      <Table>
        <TableHeader className="bg-muted border-b">
          <TableRow>
            {columns.map((column, index) => (
              <TableColumnHeader
                key={index}
                label={column.label}
                sortKey={column.sort}
                sortState={list.sortState}
                onSort={list.toggleSort}
                {...(column.className !== undefined
                  ? { className: column.className }
                  : {})}
              />
            ))}
          </TableRow>
        </TableHeader>

        <TableBody
          aria-label={isLoading ? "목록 불러오는 중" : "목록"}
          aria-busy={isLoading || isRefreshing ? "true" : undefined}
          className={isRefreshing ? "opacity-50" : undefined}
        >
          <TableQueryState
            columnsCount={columns.length}
            {...(list.error !== undefined ? { error: list.error } : {})}
            isLoading={isLoading}
            hasItems={hasItems}
            emptyDescription={
              list.q || isFiltered
                ? FILTERED_EMPTY_DESCRIPTION
                : emptyDescription
            }
            onRetry={refresh}
          >
            {items.map(renderRow)}
          </TableQueryState>
        </TableBody>
      </Table>

      {pageInfo && (
        <OffsetPagination
          page={list.page}
          totalPages={pageInfo.totalPages}
          total={pageInfo.total}
          onPageChange={list.setPage}
        />
      )}
    </div>
  );
};

export { DataTable };
export type { DataTableColumn, DataTableList, DataTableProps, DataTableSearch };
