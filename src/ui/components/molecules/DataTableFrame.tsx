"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { flushSync } from "react-dom";

import type { SortState } from "@/lib/sort-cycle";
import { TableColumnHeader } from "@/ui/components/molecules/TableColumnHeader";
import { Button } from "@/ui/components/ui/button";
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
// 옮기기 전에 보던 열이 조금 남아 위치를 놓치지 않게 한다.
const SCROLL_STEP_RATIO = 0.8;
// 소수점 오차 때문에 끝에서 버튼이 남지 않게 한다.
const SCROLL_END_TOLERANCE_PX = 1;

// 목록과 로딩 화면이 같은 열 너비와 제목을 쓰게 한다. 너비를 고정해 행 내용이 바뀌어도 열이 움직이지 않는다.
const DataTableFrame = <S extends string>({
  columns,
  hasActions,
  sortState,
  onSort,
  children,
}: DataTableFrameProps<S>) => {
  const tableRef = useRef<HTMLTableElement>(null);
  const leftButtonRef = useRef<HTMLButtonElement>(null);
  const rightButtonRef = useRef<HTMLButtonElement>(null);
  const [hasHiddenLeft, setHasHiddenLeft] = useState(false);
  const [hasHiddenRight, setHasHiddenRight] = useState(false);

  useEffect(() => {
    const table = tableRef.current;
    // 스크롤 영역은 Table 안에 있어 ref로 직접 받을 수 없다.
    const scrollArea = table?.parentElement;
    if (!table || !scrollArea) return;

    const updateHiddenSides = () => {
      const { scrollLeft, clientWidth, scrollWidth } = scrollArea;
      const wasLeftFocused = document.activeElement === leftButtonRef.current;
      const wasRightFocused = document.activeElement === rightButtonRef.current;

      // 버튼이 사라진 뒤에 포커스를 옮겨야 하므로 화면에 바로 반영한다.
      flushSync(() => {
        setHasHiddenLeft(scrollLeft > SCROLL_END_TOLERANCE_PX);
        setHasHiddenRight(
          scrollWidth - clientWidth - scrollLeft > SCROLL_END_TOLERANCE_PX,
        );
      });

      // 그대로 두면 포커스가 문서 처음으로 돌아간다.
      if (wasLeftFocused && !leftButtonRef.current)
        rightButtonRef.current?.focus();
      if (wasRightFocused && !rightButtonRef.current)
        leftButtonRef.current?.focus();
    };

    // 관찰을 시작할 때도 한 번 알려주므로 처음 상태를 따로 판정하지 않는다.
    const resizeObserver = new ResizeObserver(updateHiddenSides);
    resizeObserver.observe(scrollArea);
    resizeObserver.observe(table);
    scrollArea.addEventListener("scroll", updateHiddenSides);
    return () => {
      resizeObserver.disconnect();
      scrollArea.removeEventListener("scroll", updateHiddenSides);
    };
  }, []);

  const scrollColumns = (direction: -1 | 1) => {
    const scrollArea = tableRef.current?.parentElement;
    scrollArea?.scrollBy({
      left: direction * scrollArea.clientWidth * SCROLL_STEP_RATIO,
    });
  };

  return (
    <div className="relative isolate">
      {/* 키보드로 행을 모두 지나지 않고 닿도록 버튼을 표 앞에 둔다. */}
      {hasHiddenLeft && (
        <>
          <div
            aria-hidden="true"
            className="from-foreground/15 pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-linear-to-r to-transparent"
          />
          <Button
            ref={leftButtonRef}
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="왼쪽 열 보기"
            className="absolute top-1 left-1 z-10"
            onClick={() => scrollColumns(-1)}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
        </>
      )}
      {hasHiddenRight && (
        <>
          <div
            aria-hidden="true"
            className="from-foreground/15 pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-linear-to-l to-transparent"
          />
          <Button
            ref={rightButtonRef}
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="오른쪽 열 보기"
            className="absolute top-1 right-1 z-10"
            onClick={() => scrollColumns(1)}
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </>
      )}
      <Table ref={tableRef} className="table-fixed">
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
    </div>
  );
};

export { DataTableFrame };
export type { DataTableFrameProps, DataTableHeading };
