"use client";

import { useOptimistic, useTransition, type ComponentProps } from "react";
import Link from "next/link";
import { toast } from "sonner";

import type { ApiResponse } from "@/domain/error";
import type { OffsetList } from "@/domain/offset";
import type { SortState } from "@/lib/sort-cycle";
import { AppImage } from "@/ui/components/atoms/AppImage";
import {
  BaseSelect,
  type SelectOption,
} from "@/ui/components/atoms/BaseSelect";
import {
  DataTableActions,
  type DataTableAction,
} from "@/ui/components/molecules/DataTableActions";
import {
  DataTableFilterGroup,
  type DataTableFilter,
} from "@/ui/components/molecules/DataTableFilterGroup";
import {
  SearchInputBar,
  type SearchInputBarProps,
} from "@/ui/components/molecules/SearchInputBar";
import { OffsetPagination } from "@/ui/components/molecules/OffsetPagination";
import { TableColumnHeader } from "@/ui/components/molecules/TableColumnHeader";

import { Badge } from "@/ui/components/ui/badge";
import { Checkbox } from "@/ui/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/ui/components/ui/table";
import { Empty, EmptyDescription } from "../ui/empty";
import { RatingStars } from "@/ui/components/molecules/RatingStars";
import { formatKstDate } from "@/lib/date";
import { cn } from "@/lib/cn";

type BadgeVariant = NonNullable<ComponentProps<typeof Badge>["variant"]>;

type DataTableInlineAction<V> = (
  id: string,
  value: V,
) => Promise<ApiResponse<{ message: string }>>;

type DataTableCell<T> =
  | { type: "text"; lineClamp?: boolean }
  | {
      type: "link";
      /** `{id}`는 인코딩한 행 id로 바뀐다. */
      href: string;
      /** 지정하면 이 행 필드 값을 링크 아래 줄에 표시한다. */
      secondaryKey?: Extract<keyof T, string>;
    }
  | { type: "currency" }
  | { type: "date" }
  | { type: "rating"; max: number }
  | {
      type: "status";
      labels: Readonly<Record<string, string>>;
      variants?: Readonly<Record<string, BadgeVariant>>;
    }
  | { type: "image"; altKey: Extract<keyof T, string> }
  | {
      type: "badges";
      items: readonly { key: Extract<keyof T, string>; label: string }[];
    }
  | {
      type: "select";
      options: readonly SelectOption[];
      action: DataTableInlineAction<string>;
    }
  | {
      type: "toggle";
      label: string;
      /** 지정하면 체크박스 이름 앞에 이 행 필드 값을 붙여 행마다 구별한다. */
      labelKey?: Extract<keyof T, string>;
      action: DataTableInlineAction<boolean>;
    };

interface DataTableColumn<S extends string, T> {
  key: keyof T;
  label: string;
  sort: S | null;
  cell: DataTableCell<T>;
}

// 조회·URL 상태는 호출부가 연결한다 — 표는 값과 동작만 받는다.
// 첫 로딩과 오류는 호출부의 Suspense·Error Boundary가 맡는다.
interface DataTableState<T, S extends string> {
  list: OffsetList<T>;
  query: {
    page: number;
    q: string;
    sortState: SortState<S>;
    /** 필터 `param`별 현재 값. 고르지 않았으면 `null`이다. */
    params: Readonly<Record<string, string | null>>;
    /** 검색어나 필터 중 하나라도 적용됐는지 여부 */
    isFiltered: boolean;
  };
  status: { isPending: boolean };
  setPage: (page: number) => void;
  setSearch: (search: string) => void;
  toggleSort: (sortKey: S) => void;
  setParam: (param: string, value: string | null) => void;
  refresh: () => unknown;
}

interface DataTableProps<T extends { id: string }, S extends string> {
  tableState: DataTableState<T, S>;
  columns: readonly DataTableColumn<S, T>[];
  searchField: Omit<SearchInputBarProps, "query" | "onSearch">;
  /** 선택지에 "전체"를 넣지 않는다 — 필터 UI가 붙이고 고르면 URL에서 지운다. */
  filters?: readonly DataTableFilter[] | undefined;
  actions?: readonly DataTableAction<T>[];
}

const FILTERED_EMPTY_MESSAGE = "조건에 맞는 항목이 없습니다";
const EMPTY_MESSAGE = "항목이 없습니다";
const INLINE_CHANGE_ERROR_MESSAGE =
  "작업을 완료하지 못했습니다. 다시 시도해주세요.";

// 평소에는 서버 값을, 요청 중에만 사용자가 고른 값을 보여준다.
// transition이 끝나면 낙관적 값이 사라져 실패 시 서버 값으로, 성공 시 재조회 값으로 돌아간다.
function useInlineChange<V>(
  rowId: string,
  serverValue: V,
  action: DataTableInlineAction<V>,
  onChanged: () => unknown,
) {
  const [value, setOptimisticValue] = useOptimistic(serverValue);
  const [isPending, startTransition] = useTransition();

  const change = (nextValue: V) => {
    startTransition(async () => {
      setOptimisticValue(nextValue);
      try {
        const result = await action(rowId, nextValue);
        if (!result.success) {
          toast.error(result.error.message);
          return;
        }
        toast.success(result.data.message);
        await onChanged();
      } catch {
        toast.error(INLINE_CHANGE_ERROR_MESSAGE);
      }
    });
  };

  return { value, isPending, change };
}

const InlineSelectCell = ({
  rowId,
  label,
  serverValue,
  options,
  action,
  onChanged,
}: {
  rowId: string;
  label: string;
  serverValue: string;
  options: readonly SelectOption[];
  action: DataTableInlineAction<string>;
  onChanged: () => unknown;
}) => {
  const { value, isPending, change } = useInlineChange(
    rowId,
    serverValue,
    action,
    onChanged,
  );

  return (
    <BaseSelect
      aria-label={label}
      className="w-fit"
      options={[...options]}
      value={value}
      disabled={isPending}
      onValueChange={(nextValue) => {
        if (nextValue !== value) change(nextValue);
      }}
    />
  );
};

const InlineToggleCell = ({
  rowId,
  label,
  serverValue,
  action,
  onChanged,
}: {
  rowId: string;
  label: string;
  serverValue: boolean;
  action: DataTableInlineAction<boolean>;
  onChanged: () => unknown;
}) => {
  const { value, isPending, change } = useInlineChange(
    rowId,
    serverValue,
    action,
    onChanged,
  );

  return (
    <Checkbox
      aria-label={label}
      checked={value}
      disabled={isPending}
      onCheckedChange={(checked) => change(checked === true)}
    />
  );
};

function renderCell<T, S extends string>(
  item: T,
  column: DataTableColumn<S, T>,
  rowId: string,
  onChanged: () => unknown,
) {
  const { cell } = column;
  if (cell.type === "badges") {
    return (
      <div className="flex flex-wrap gap-1">
        {cell.items
          .filter(({ key }) => item[key] === true)
          .map(({ key, label }) => (
            <Badge key={key} variant="secondary">
              {label}
            </Badge>
          ))}
      </div>
    );
  }

  const value = item[column.key];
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

    case "status": {
      const variant = cell.variants?.[String(value)] ?? "outline";
      return (
        <Badge variant={variant} data-variant={variant}>
          {cell.labels[String(value)] ?? String(value)}
        </Badge>
      );
    }

    case "image":
      return (
        <div className="relative size-12 overflow-hidden rounded-md">
          <AppImage
            src={String(value)}
            alt={String(item[cell.altKey] ?? "")}
            sizes="48px"
          />
        </div>
      );

    case "select":
      return (
        <InlineSelectCell
          rowId={rowId}
          label={column.label}
          serverValue={String(value)}
          options={cell.options}
          action={cell.action}
          onChanged={onChanged}
        />
      );

    case "toggle":
      return (
        <InlineToggleCell
          rowId={rowId}
          label={
            cell.labelKey
              ? `${String(item[cell.labelKey] ?? "")} ${cell.label}`
              : cell.label
          }
          serverValue={value === true}
          action={cell.action}
          onChanged={onChanged}
        />
      );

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

    case "link":
      return (
        <span className="wrap-break-word whitespace-pre-wrap">
          <Link
            className="underline underline-offset-4"
            href={cell.href.replaceAll("{id}", encodeURIComponent(rowId))}
          >
            {String(value)}
          </Link>
          {cell.secondaryKey !== undefined && (
            <span className="text-muted-foreground block text-xs">
              {String(item[cell.secondaryKey] ?? "")}
            </span>
          )}
        </span>
      );
  }
}

const DataTable = <T extends { id: string }, S extends string>({
  tableState,
  columns,
  searchField,
  filters = [],
  actions = [],
}: DataTableProps<T, S>) => {
  const searchProps: SearchInputBarProps = {
    ...searchField,
    query: tableState.query.q,
    onSearch: tableState.setSearch,
  };
  const { list, query, status } = tableState;
  const { items } = list;
  const { isPending } = status;
  const refresh = () => void tableState.refresh();
  const hasActions = actions.length > 0;
  const columnCount = columns.length + Number(hasActions);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        {filters.length > 0 && (
          <DataTableFilterGroup
            filters={filters}
            values={query.params}
            onFilterChange={tableState.setParam}
          />
        )}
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
                <TableCell key={String(column.key)}>
                  {renderCell(item, column, item.id, tableState.refresh)}
                </TableCell>
              ))}
              {hasActions && (
                <TableCell>
                  <DataTableActions
                    id={item.id}
                    item={item}
                    actions={actions}
                    onChanged={refresh}
                  />
                </TableCell>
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
export type {
  DataTableCell,
  DataTableColumn,
  DataTableInlineAction,
  DataTableState,
  DataTableProps,
};
