"use client";

import {
  DataTableFilterGroup,
  type DataTableFilter,
} from "@/ui/components/molecules/DataTableFilterGroup";
import {
  SearchInputBar,
  type SearchInputBarProps,
} from "@/ui/components/molecules/SearchInputBar";

interface DataTableToolbarProps {
  searchField: Omit<SearchInputBarProps, "query" | "onSearch">;
  searchQuery: string;
  onSearch: (searchQuery: string) => void;
  /** 선택지에 "전체"를 넣지 않는다 — 필터 UI가 붙이고 고르면 URL에서 지운다. */
  filters?: readonly DataTableFilter[] | undefined;
  /** 필터 `param`별 현재 값. 고르지 않았으면 `null`이다. */
  filterValues: Readonly<Record<string, string | null>>;
  onFilterChange: (param: string, value: string | null) => void;
}

// 목록 데이터를 받지 않는다 — 표가 로딩·오류 상태여도 그대로 쓸 수 있다.
const DataTableToolbar = ({
  searchField,
  searchQuery,
  onSearch,
  filters = [],
  filterValues,
  onFilterChange,
}: DataTableToolbarProps) => (
  <div className="flex items-end justify-between gap-4">
    {filters.length > 0 && (
      <DataTableFilterGroup
        filters={filters}
        values={filterValues}
        onFilterChange={onFilterChange}
      />
    )}
    <div className="ml-auto w-full min-w-0 sm:max-w-sm">
      <SearchInputBar
        {...searchField}
        query={searchQuery}
        onSearch={onSearch}
      />
    </div>
  </div>
);

export { DataTableToolbar };
export type { DataTableToolbarProps };
