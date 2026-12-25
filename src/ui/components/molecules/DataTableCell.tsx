"use client";

import { useOptimistic, type ComponentProps } from "react";
import Link from "next/link";

import { useRowAction } from "@/client/hooks/useRowAction";
import type { ApiResponse } from "@/domain/error";
import { cn } from "@/lib/cn";
import { formatKstDate } from "@/lib/date";
import { AppImage } from "@/ui/components/atoms/AppImage";
import {
  BaseSelect,
  type SelectOption,
} from "@/ui/components/atoms/BaseSelect";
import { RatingStars } from "@/ui/components/molecules/RatingStars";
import { Badge } from "@/ui/components/ui/badge";
import { Checkbox } from "@/ui/components/ui/checkbox";
import { TableCell } from "@/ui/components/ui/table";

type BadgeVariant = NonNullable<ComponentProps<typeof Badge>["variant"]>;

type DataTableInlineAction<V> = (
  id: string,
  value: V,
) => Promise<ApiResponse<{ message: string }>>;

type DataTableCellDefinition<T> =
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
      /** 지정하면 선택 상자 이름 앞에 이 행 필드 값을 붙여 행마다 구별한다. */
      labelKey?: Extract<keyof T, string>;
      action: DataTableInlineAction<string>;
    }
  | {
      type: "toggle";
      label: string;
      /** 지정하면 체크박스 이름 앞에 이 행 필드 값을 붙여 행마다 구별한다. */
      labelKey?: Extract<keyof T, string>;
      action: DataTableInlineAction<boolean>;
    };

interface DataTableCellProps<T extends { id: string }> {
  item: T;
  fieldKey: keyof T;
  label: string;
  cell: DataTableCellDefinition<T>;
  /** 셀에서 값을 바꾼 뒤 실행한다. */
  onChanged: () => unknown;
}

// 평소에는 서버 값을, 요청 중에만 사용자가 고른 값을 보여준다.
// transition이 끝나면 낙관적 값이 사라져 실패 시 서버 값으로, 성공 시 재조회 값으로 돌아간다.
function useInlineChange<V>(
  rowId: string,
  serverValue: V,
  action: DataTableInlineAction<V>,
  onChanged: () => unknown,
) {
  const [value, setOptimisticValue] = useOptimistic(serverValue);
  const { isPending, runAction } = useRowAction(onChanged);

  const change = (nextValue: V) =>
    runAction(() => {
      setOptimisticValue(nextValue);
      return action(rowId, nextValue);
    });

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

// 행마다 반복되는 컨트롤을 구별하도록 행 필드 값을 이름 앞에 붙인다.
const buildControlLabel = <T,>(
  item: T,
  label: string,
  labelKey: keyof T | undefined,
) =>
  labelKey === undefined ? label : `${String(item[labelKey] ?? "")} ${label}`;

const DataTableCellContent = <T extends { id: string }>({
  item,
  fieldKey,
  label,
  cell,
  onChanged,
}: DataTableCellProps<T>) => {
  if (cell.type === "badges") {
    return (
      <div className="flex flex-wrap gap-1">
        {cell.items
          .filter(({ key }) => item[key] === true)
          .map((badge) => (
            <Badge key={badge.key} variant="secondary">
              {badge.label}
            </Badge>
          ))}
      </div>
    );
  }

  const value = item[fieldKey];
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
          rowId={item.id}
          label={buildControlLabel(item, label, cell.labelKey)}
          serverValue={String(value)}
          options={cell.options}
          action={cell.action}
          onChanged={onChanged}
        />
      );

    case "toggle":
      return (
        <InlineToggleCell
          rowId={item.id}
          label={buildControlLabel(item, cell.label, cell.labelKey)}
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
            href={cell.href.replaceAll("{id}", encodeURIComponent(item.id))}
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
};

const DataTableCell = <T extends { id: string }>(
  props: DataTableCellProps<T>,
) => (
  <TableCell>
    <DataTableCellContent {...props} />
  </TableCell>
);

export { DataTableCell };
export type { DataTableCellDefinition };
