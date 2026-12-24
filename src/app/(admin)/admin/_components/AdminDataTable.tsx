"use client";

import { Component, Suspense, useTransition, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { SWRConfig, useSWRConfig } from "swr";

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
import { Button } from "@/ui/components/ui/button";
import { Empty, EmptyDescription } from "@/ui/components/ui/empty";
import type { DataTableFilter } from "@/ui/components/molecules/DataTableFilterGroup";
import {
  DataTable,
  type DataTableProps,
} from "@/ui/components/organisms/DataTable";

type AdminDataTableProps<T extends { id: string }, S extends string> = Omit<
  DataTableProps<T, S>,
  "list" | "filterGroup"
> & {
  endpoint: string;
  /** 조건 없는 첫 목록. 조건이 있는 URL은 브라우저가 조회한다. */
  initialList: OffsetList<T>;
  /** 선택지에 "전체"를 넣지 않는다 — 필터 UI가 붙이고 고르면 URL에서 지운다. */
  filters?: readonly DataTableFilter[];
};

type AdminDataTableContentProps<
  T extends { id: string },
  S extends string,
> = Omit<AdminDataTableProps<T, S>, "initialList">;

interface ListErrorBoundaryProps {
  resetKey: string;
  onRetry: () => void;
  /** 있으면 URL의 목록 조건을 지우는 버튼을 함께 보여준다. */
  onReset?: (() => void) | undefined;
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

// 조회 오류를 표 자리에 인라인으로 보여주고, 다시 시도·조건 초기화하거나 URL이 바뀌면 표를 다시 그린다.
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

    const { onRetry, onReset } = this.props;
    const retry = () => {
      onRetry();
      this.setState({ error: undefined, hasError: false });
    };
    const reset =
      onReset &&
      (() => {
        onReset();
        this.setState({ error: undefined, hasError: false });
      });
    return (
      <Empty>
        <EmptyDescription>{getErrorMessage(this.state.error)}</EmptyDescription>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={retry}>
            다시 시도
          </Button>
          {reset && (
            <Button type="button" variant="outline" onClick={reset}>
              조건 초기화
            </Button>
          )}
        </div>
      </Empty>
    );
  }
}

const AdminDataTableContent = <T extends { id: string }, S extends string>({
  endpoint,
  columns,
  filters,
  search,
  ...props
}: AdminDataTableContentProps<T, S>) => {
  const list = useOffsetTableList<T, S, OffsetListParamSpec>({
    endpoint,
    sortKeys: getSortKeys(columns),
    params: toParamSpec(filters),
  });

  return (
    <DataTable<T, S>
      list={list}
      columns={columns}
      search={{ ...search, maxLength: SEARCH_TERM_MAX_LENGTH }}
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
const AdminDataTable = <T extends { id: string }, S extends string>({
  initialList,
  ...props
}: AdminDataTableProps<T, S>) => {
  const { endpoint, columns, filters, actions } = props;
  const { mutate } = useSWRConfig();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  // 훅과 같은 key로, 다시 시도할 때 그 key의 오류 캐시만 비운다.
  const queryOptions = {
    sortKeys: getSortKeys(columns),
    params: toParamSpec(filters),
  };
  const key = useOffsetListKey({ endpoint, ...queryOptions });
  // 검색어·필터·정렬·페이지를 모두 지워 조건 없는 목록으로 돌아간다.
  const resetQuery = () =>
    startTransition(() => window.history.replaceState(null, "", pathname));
  const headings = columns.map((column) => column.label);
  if (actions?.commands.length) headings.push(actions.label ?? "관리");

  const table = (
    <ListErrorBoundary
      resetKey={key}
      onRetry={() => void mutate(key, undefined, { revalidate: false })}
      onReset={searchParams.toString() ? resetQuery : undefined}
    >
      <Suspense fallback={<DataTableSkeleton headings={headings} />}>
        <AdminDataTableContent<T, S> {...props} />
      </Suspense>
    </ListErrorBoundary>
  );

  const defaultKey = buildOffsetListKey(
    endpoint,
    parseOffsetListQuery(new URLSearchParams(), queryOptions),
  );
  return (
    <SWRConfig value={{ fallback: { [defaultKey]: initialList } }}>
      {table}
    </SWRConfig>
  );
};

export { AdminDataTable };
export type { AdminDataTableProps };
