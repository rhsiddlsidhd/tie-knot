"use client";

import { Suspense } from "react";
import { SWRConfig } from "swr";

import { useOffsetListKey } from "@/client/hooks/useOffsetListKey";
import { useOffsetTableList } from "@/client/hooks/useOffsetTableList";
import type { OffsetList } from "@/domain/offset";
import { SEARCH_TERM_MAX_LENGTH } from "@/domain/search";
import {
  buildOffsetListKey,
  getSortKeys,
  parseOffsetListQuery,
  toParamSpec,
  type OffsetListParamSpec,
} from "@/lib/offset-list-query";
import { DataTableSkeleton } from "@/ui/components/atoms/DataTableSkeleton";
import {
  DataTable,
  type DataTableProps,
} from "@/ui/components/organisms/DataTable";
import { ListErrorBoundary } from "./ListErrorBoundary";

type AdminDataTableProps<T extends { id: string }, S extends string> = Omit<
  DataTableProps<T, S>,
  "tableState"
> & {
  endpoint: string;
  /** 조건 없는 첫 목록. 조건이 있는 URL은 브라우저가 조회한다. */
  initialList: OffsetList<T>;
};

type AdminDataTableContentProps<
  T extends { id: string },
  S extends string,
> = Omit<AdminDataTableProps<T, S>, "initialList">;

const AdminDataTableContent = <T extends { id: string }, S extends string>({
  endpoint,
  columns,
  filters,
  searchField,
  ...props
}: AdminDataTableContentProps<T, S>) => {
  const tableState = useOffsetTableList<T, S, OffsetListParamSpec>({
    endpoint,
    sortKeys: getSortKeys(columns),
    params: toParamSpec(filters),
  });

  return (
    <DataTable<T, S>
      tableState={tableState}
      columns={columns}
      searchField={{ ...searchField, maxLength: SEARCH_TERM_MAX_LENGTH }}
      filters={filters}
      {...props}
    />
  );
};

// 어드민 목록 표에 URL 상태와 SWR 조회를 연결한다.
// 첫 로딩은 Suspense, 조회 오류는 Error Boundary가 맡는다.
const AdminDataTable = <T extends { id: string }, S extends string>({
  initialList,
  ...props
}: AdminDataTableProps<T, S>) => {
  const { endpoint, columns, filters, actions } = props;
  const queryOptions = {
    sortKeys: getSortKeys(columns),
    params: toParamSpec(filters),
  };
  const key = useOffsetListKey({ endpoint, ...queryOptions });
  const defaultKey = buildOffsetListKey(
    endpoint,
    parseOffsetListQuery(new URLSearchParams(), queryOptions),
  );
  const headings = columns.map((column) => column.label);
  if (actions?.length) headings.push("관리");

  return (
    <SWRConfig value={{ fallback: { [defaultKey]: initialList } }}>
      <ListErrorBoundary listKey={key}>
        <Suspense fallback={<DataTableSkeleton headings={headings} />}>
          <AdminDataTableContent<T, S> {...props} />
        </Suspense>
      </ListErrorBoundary>
    </SWRConfig>
  );
};

export { AdminDataTable };
export type { AdminDataTableProps };
