import type { ReactNode } from "react";

import type { SortState } from "@/lib/sort-cycle";
import { TableColumnHeader } from "@/ui/components/molecules/TableColumnHeader";
import {
  Table,
  TableHead,
  TableHeader,
  TableRow,
} from "@/ui/components/ui/table";

interface DataTableHeading<S extends string> {
  key: PropertyKey;
  label: string;
  sort: S | null;
  /** 열의 최소 너비(px). 표에 자리가 남으면 이 값의 비율대로 넓어진다. */
  width: number;
}

interface DataTableFrameProps<S extends string> {
  columns: readonly DataTableHeading<S>[];
  hasActions: boolean;
  sortState: SortState<S>;
  onSort: (sortKey: S) => void;
  children: ReactNode;
}

const ACTIONS_COLUMN_WIDTH = 144;

// 목록과 로딩 화면이 같은 열 너비와 제목을 쓰게 한다. 너비를 고정해 행 내용이 바뀌어도 열이 움직이지 않는다.
const DataTableFrame = <S extends string>({
  columns,
  hasActions,
  sortState,
  onSort,
  children,
}: DataTableFrameProps<S>) => (
  <Table className="table-fixed">
    <colgroup>
      {columns.map(({ key, width }) => (
        <col key={String(key)} style={{ width }} />
      ))}
      {hasActions && <col style={{ width: ACTIONS_COLUMN_WIDTH }} />}
    </colgroup>
    <TableHeader className="bg-muted border-b">
      <TableRow>
        {columns.map((column) => (
          <TableColumnHeader
            key={String(column.key)}
            label={column.label}
            sortKey={column.sort}
            sortState={sortState}
            onSort={onSort}
          />
        ))}
        {hasActions && <TableHead>관리</TableHead>}
      </TableRow>
    </TableHeader>
    {children}
  </Table>
);

export { DataTableFrame };
export type { DataTableFrameProps, DataTableHeading };
