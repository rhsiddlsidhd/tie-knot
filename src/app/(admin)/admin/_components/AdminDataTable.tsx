"use client";

import { Component, Suspense, type ReactNode } from "react";
import { useSWRConfig } from "swr";

import { useOffsetListKey } from "@/client/hooks/useOffsetListKey";
import { useOffsetTableList } from "@/client/hooks/useOffsetTableList";
import {
  getSortKeys,
  type OffsetListParamSpec,
} from "@/lib/offset-list-query";
import { DataTableSkeleton } from "@/ui/components/atoms/DataTableSkeleton";
import { Button } from "@/ui/components/ui/button";
import { Empty, EmptyDescription } from "@/ui/components/ui/empty";
import type { DataTableFilter } from "@/ui/components/molecules/DataTableFilterGroup";
import {
  DataTable,
  type DataTableProps,
} from "@/ui/components/organisms/DataTable";

type AdminDataTableProps<T, S extends string> = Omit<
  DataTableProps<T, S>,
  "list" | "filterGroup"
> & {
  endpoint: string;
  /** 선택지에 "전체"를 넣지 않는다 — 필터 UI가 붙이고 고르면 URL에서 지운다. */
  filters?: readonly DataTableFilter[];
};

// 필터 선택지를 URL 허용값 사양으로 바꾼다.
const toParamSpec = (
  filters: readonly DataTableFilter[] = [],
): OffsetListParamSpec =>
  Object.fromEntries(
    filters.map(({ param, options }) => [
      param,
      options.map(({ value }) => value),
    ]),
  );

interface ListErrorBoundaryProps {
  resetKey: string;
  onRetry: () => void;
  children: ReactNode;
}

const LIST_ERROR_MESSAGE = "목록을 불러오지 못했습니다.";

const getErrorMessage = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "message" in error &&
  typeof error.message === "string"
    ? error.message
    : LIST_ERROR_MESSAGE;

// 조회 오류를 표 자리에 인라인으로 보여주고, 다시 시도하거나 URL이 바뀌면 표를 다시 그린다.
class ListErrorBoundary extends Component<
  ListErrorBoundaryProps,
  { error: unknown; hasError: boolean }
> {
  override state = { error: undefined as unknown, hasError: false };

  static getDerivedStateFromError(error: unknown) {
    return { error, hasError: true };
  }

  override componentDidUpdate(prevProps: ListErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: undefined, hasError: false });
    }
  }

  override render() {
    if (!this.state.hasError) return this.props.children;

    const retry = () => {
      this.props.onRetry();
      this.setState({ error: undefined, hasError: false });
    };
    return (
      <Empty>
        <EmptyDescription>{getErrorMessage(this.state.error)}</EmptyDescription>
        <Button type="button" variant="outline" onClick={retry}>
          다시 시도
        </Button>
      </Empty>
    );
  }
}

const AdminDataTableContent = <T, S extends string>({
  endpoint,
  columns,
  filters,
  ...props
}: AdminDataTableProps<T, S>) => {
  const list = useOffsetTableList<T, S, OffsetListParamSpec>({
    endpoint,
    sortKeys: getSortKeys(columns),
    params: toParamSpec(filters),
  });

  return (
    <DataTable<T, S>
      list={list}
      columns={columns}
      {...(filters?.length
        ? {
            filterGroup: {
              filters,
              values: list.query.params,
              onFilterChange: list.setParam,
            },
          }
        : {})}
      {...props}
    />
  );
};

// 어드민 목록 표에 URL 상태와 SWR 조회를 연결한다.
// 첫 로딩은 Suspense, 조회 오류는 Error Boundary가 맡는다.
const AdminDataTable = <T, S extends string>(
  props: AdminDataTableProps<T, S>,
) => {
  const { endpoint, columns, filters, actions } = props;
  const { mutate } = useSWRConfig();
  // 훅과 같은 key로, 다시 시도할 때 그 key의 오류 캐시만 비운다.
  const key = useOffsetListKey({
    endpoint,
    sortKeys: getSortKeys(columns),
    params: toParamSpec(filters),
  });
  const headings = columns.map((column) => column.label);
  if (actions?.commands.length) headings.push(actions.label ?? "관리");

  return (
    <ListErrorBoundary
      resetKey={key}
      onRetry={() => void mutate(key, undefined, { revalidate: false })}
    >
      <Suspense fallback={<DataTableSkeleton headings={headings} />}>
        <AdminDataTableContent<T, S> {...props} />
      </Suspense>
    </ListErrorBoundary>
  );
};

export { AdminDataTable };
export type { AdminDataTableProps };
