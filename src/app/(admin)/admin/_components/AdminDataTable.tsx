"use client";

import { Suspense } from "react";

import { useOffsetListQuery } from "@/client/hooks/useOffsetListQuery";
import {
  useOffsetTableList,
  type UseOffsetTableListOptions,
} from "@/client/hooks/useOffsetTableList";
import { SEARCH_TERM_MAX_LENGTH } from "@/domain/search";
import { getSortKeys, toParamSpec } from "@/lib/offset-list-query";
import { DataTableSpinner } from "@/ui/components/molecules/DataTableSpinner";
import {
  DataTable,
  type DataTableProps,
  type DataTableState,
} from "@/ui/components/organisms/DataTable";
import {
  DataTableToolbar,
  type DataTableToolbarProps,
} from "@/ui/components/organisms/DataTableToolbar";
import { ListErrorBoundary } from "./ListErrorBoundary";

type AdminDataTableProps<T extends { id: string }, S extends string> = Omit<
  DataTableProps<T, S>,
  "tableState"
> &
  Pick<DataTableToolbarProps, "searchField" | "filters"> & {
    endpoint: string;
  };

type AdminDataTableContentProps<
  T extends { id: string },
  S extends string,
> = Omit<DataTableProps<T, S>, "tableState"> &
  Pick<UseOffsetTableListOptions, "listKey" | "replacePage"> & {
    queryState: Omit<DataTableState<T, S>, "list" | "status" | "refresh">;
  };

// 조회가 suspend하므로 Suspense 안쪽 컴포넌트로 둔다.
const AdminDataTableContent = <T extends { id: string }, S extends string>({
  listKey,
  replacePage,
  queryState,
  ...props
}: AdminDataTableContentProps<T, S>) => {
  const { list, isPending, refresh } = useOffsetTableList<T>({
    listKey,
    page: queryState.query.page,
    replacePage,
  });

  return (
    <DataTable<T, S>
      tableState={{ ...queryState, list, status: { isPending }, refresh }}
      {...props}
    />
  );
};

// 어드민 목록 표에 URL 상태와 SWR 조회를 연결한다. 첫 목록은 page의 SWRConfig fallback에서 받는다.
// 보여줄 목록이 없는 조회는 Suspense, 조회 오류는 Error Boundary가 맡고 필터와 검색창은 그 바깥에 둔다.
// 조건을 바꿀 때는 suspend하지 않고 DataTable이 이전 행 위에 조회 중임을 표시한다.
const AdminDataTable = <T extends { id: string }, S extends string>({
  endpoint,
  columns,
  searchField,
  filters,
  ...props
}: AdminDataTableProps<T, S>) => {
  const {
    listKey,
    query,
    setPage,
    replacePage,
    setSearch,
    toggleSort,
    setParam,
  } = useOffsetListQuery({
    endpoint,
    sortKeys: getSortKeys(columns),
    params: toParamSpec(filters),
  });

  return (
    <div className="space-y-4">
      <DataTableToolbar
        searchField={{ ...searchField, maxLength: SEARCH_TERM_MAX_LENGTH }}
        searchQuery={query.q}
        onSearch={setSearch}
        filters={filters}
        filterValues={query.params}
        onFilterChange={setParam}
      />
      <ListErrorBoundary listKey={listKey}>
        <Suspense
          fallback={
            <DataTableSpinner
              columns={columns}
              hasActions={Boolean(props.actions?.length)}
              sortState={query.sortState}
              onSort={toggleSort}
            />
          }
        >
          <AdminDataTableContent<T, S>
            listKey={listKey}
            replacePage={replacePage}
            queryState={{
              query,
              setPage,
              toggleSort,
            }}
            columns={columns}
            {...props}
          />
        </Suspense>
      </ListErrorBoundary>
    </div>
  );
};

export { AdminDataTable };
export type { AdminDataTableProps };
