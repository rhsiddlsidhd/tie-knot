"use client";

import { useId, useState } from "react";

import { useRowAction } from "@/client/hooks/useRowAction";
import type { ApiResponse } from "@/domain/error";
import { ConfirmDialog } from "@/ui/components/molecules/ConfirmDialog";
import { Button } from "@/ui/components/ui/button";
import { Input } from "@/ui/components/ui/input";
import { TableCell } from "@/ui/components/ui/table";

type StringField<T> = {
  [K in keyof T]-?: T[K] extends string ? K : never;
}[keyof T] &
  string;

/** 행에서 바로 실행하는 Server Action과 그 버튼. */
interface DataTableAction<T> {
  key: string;
  label: string;
  /** 버튼 이름 앞에 이 행 필드 값들을 순서대로 붙여 행마다 구별한다. */
  labelKeys: readonly [Extract<keyof T, string>, ...Extract<keyof T, string>[]];
  confirm?: {
    title: string;
    description: string;
    fields?: readonly { key: Extract<keyof T, string>; label: string }[];
    /** 지정하면 이 행 필드 값을 그대로 입력해야 확인 버튼이 열린다. */
    typedField?: { key: StringField<T>; label: string };
  };
  action: (id: string) => Promise<ApiResponse<{ message: string }>>;
}

const DataTableActionsCell = <T extends { id: string }>({
  item,
  actions,
  onChanged,
}: {
  item: T;
  actions: readonly DataTableAction<T>[];
  onChanged: () => unknown;
}) => {
  const inputId = useId();
  const [selectedAction, setSelectedAction] =
    useState<DataTableAction<T> | null>(null);
  const [confirmationText, setConfirmationText] = useState("");
  const { isPending, runAction } = useRowAction(onChanged);

  const run = ({ action }: DataTableAction<T>) =>
    runAction(
      () => action(item.id),
      () => setSelectedAction(null),
    );

  const typedField = selectedAction?.confirm?.typedField;
  const typedValue =
    typedField === undefined ? undefined : String(item[typedField.key]);

  return (
    <TableCell>
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <Button
            key={action.key}
            type="button"
            variant="outline"
            size="sm"
            aria-label={[
              ...action.labelKeys.map((key) => String(item[key] ?? "")),
              action.label,
            ].join(" ")}
            disabled={isPending}
            onClick={() => {
              if (!action.confirm) {
                run(action);
                return;
              }
              setConfirmationText("");
              setSelectedAction(action);
            }}
          >
            {action.label}
          </Button>
        ))}
        {selectedAction?.confirm && (
          <ConfirmDialog
            open
            onOpenChange={(open) => {
              if (!open) setSelectedAction(null);
            }}
            title={selectedAction.confirm.title}
            description={selectedAction.confirm.description}
            confirmLabel={selectedAction.label}
            pendingLabel="처리 중..."
            pending={isPending}
            confirmDisabled={
              typedValue !== undefined && confirmationText !== typedValue
            }
            onConfirm={() => run(selectedAction)}
          >
            {selectedAction.confirm.fields?.length ? (
              <dl className="max-h-[45vh] space-y-3 overflow-y-auto text-sm">
                {selectedAction.confirm.fields.map(({ key, label }) => (
                  <div key={key}>
                    <dt className="font-medium">{label}</dt>
                    <dd className="break-words whitespace-pre-wrap">
                      {String(item[key] ?? "—")}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {typedField !== undefined && (
              <div className="space-y-2">
                <label htmlFor={inputId} className="text-sm font-medium">
                  확인을 위해 {typedField.label} &quot;{typedValue}&quot;을(를)
                  입력하세요
                </label>
                <Input
                  id={inputId}
                  value={confirmationText}
                  disabled={isPending}
                  autoComplete="off"
                  onChange={(event) => setConfirmationText(event.target.value)}
                />
              </div>
            )}
          </ConfirmDialog>
        )}
      </div>
    </TableCell>
  );
};

export { DataTableActionsCell };
export type { DataTableAction };
