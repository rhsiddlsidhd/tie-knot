"use client";

import { Suspense } from "react";
import { SWRConfig } from "swr";

import { useOffsetListQuery } from "@/client/hooks/useOffsetListQuery";
import {
  useOffsetTableList,
  type UseOffsetTableListOptions,
} from "@/client/hooks/useOffsetTableList";
import type { OffsetList } from "@/domain/offset";
import { SEARCH_TERM_MAX_LENGTH } from "@/domain/search";
import {
  buildOffsetListKey,
  getSortKeys,
  parseOffsetListQuery,
  toParamSpec,
} from "@/lib/offset-list-query";
import {
  DataTable,
  type DataTableProps,
  type DataTableState,
} from "@/ui/components/organisms/DataTable";
import {
  DataTableToolbar,
  type DataTableToolbarProps,
} from "@/ui/components/organisms/DataTableToolbar";
import { Spinner } from "@/ui/components/ui/spinner";
import { ListErrorBoundary } from "./ListErrorBoundary";

type AdminDataTableProps<T extends { id: string }, S extends string> = Omit<
  DataTableProps<T, S>,
  "tableState"
> &
  Pick<DataTableToolbarProps, "searchField" | "filters"> & {
    endpoint: string;
    /** 조건 없는 첫 목록. 조건이 있는 URL은 브라우저가 조회한다. */
    initialList: OffsetList<T>;
  };

type AdminDataTableContentProps<
  T extends { id: string },
  S extends string,
> = Omit<DataTableProps<T, S>, "tableState"> &
  Pick<UseOffsetTableListOptions, "listKey" | "replacePage"> & {
    queryState: Omit<DataTableState<T, S>, "list" | "refresh">;
  };

// 조회가 suspend하므로 Suspense 안쪽 컴포넌트로 둔다.
const AdminDataTableContent = <T extends { id: string }, S extends string>({
  listKey,
  replacePage,
  queryState,
  ...props
}: AdminDataTableContentProps<T, S>) => {
  const { list, refresh } = useOffsetTableList<T>({
    listKey,
    page: queryState.query.page,
    replacePage,
  });

  return (
    <DataTable<T, S> tableState={{ ...queryState, list, refresh }} {...props} />
  );
};

// 어드민 목록 표에 URL 상태와 SWR 조회를 연결한다.
// 표의 첫 로딩은 Suspense, 조회 오류는 Error Boundary가 맡고 필터와 검색창은 그 바깥에 둔다.
const AdminDataTable = <T extends { id: string }, S extends string>({
  endpoint,
  initialList,
  columns,
  searchField,
  filters,
  ...props
}: AdminDataTableProps<T, S>) => {
  const queryOptions = {
    sortKeys: getSortKeys(columns),
    params: toParamSpec(filters),
  };
  const {
    listKey,
    query,
    isPending,
    setPage,
    replacePage,
    setSearch,
    toggleSort,
    setParam,
  } = useOffsetListQuery({ endpoint, ...queryOptions });
  const defaultKey = buildOffsetListKey(
    endpoint,
    parseOffsetListQuery(new URLSearchParams(), queryOptions),
  );

  return (
    <SWRConfig value={{ fallback: { [defaultKey]: initialList } }}>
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
              <div
                role="status"
                aria-label="목록 불러오는 중"
                className="flex h-48 items-center justify-center"
              >
                <Spinner />
              </div>
            }
          >
            <AdminDataTableContent<T, S>
              listKey={listKey}
              replacePage={replacePage}
              queryState={{
                query,
                status: { isPending },
                setPage,
                toggleSort,
              }}
              columns={columns}
              {...props}
            />
          </Suspense>
        </ListErrorBoundary>
      </div>
    </SWRConfig>
  );
};

export { AdminDataTable };
export type { AdminDataTableProps };
