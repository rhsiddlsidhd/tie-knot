"use client";

import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import type { ApiResponse } from "@/domain/error";
import { ConfirmDialog } from "@/ui/components/molecules/ConfirmDialog";
import { Button } from "@/ui/components/ui/button";
import { Input } from "@/ui/components/ui/input";

type StringField<T> = {
  [K in keyof T]-?: T[K] extends string ? K : never;
}[keyof T] &
  string;

/** 행에서 바로 실행하는 Server Action과 그 버튼. */
interface DataTableAction<T> {
  key: string;
  label: string;
  confirm?: {
    title: string;
    description: string;
    fields?: readonly { key: Extract<keyof T, string>; label: string }[];
    /** 지정하면 이 행 필드 값을 그대로 입력해야 확인 버튼이 열린다. */
    typedField?: { key: StringField<T>; label: string };
  };
  action: (id: string) => Promise<ApiResponse<{ message: string }>>;
}

const DataTableActions = <T,>({
  id,
  item,
  actions,
  onChanged,
}: {
  id: string;
  item: T;
  actions: readonly DataTableAction<T>[];
  onChanged: () => void;
}) => {
  const inputId = useId();
  const [selectedAction, setSelectedAction] =
    useState<DataTableAction<T> | null>(null);
  const [confirmationText, setConfirmationText] = useState("");
  const [isPending, startTransition] = useTransition();

  const runAction = ({ action }: DataTableAction<T>) => {
    startTransition(async () => {
      try {
        const result = await action(id);
        if (!result.success) {
          toast.error(result.error.message);
          return;
        }
        setSelectedAction(null);
        toast.success(result.data.message);
        onChanged();
      } catch {
        toast.error("작업을 완료하지 못했습니다. 다시 시도해주세요.");
      }
    });
  };

  const typedField = selectedAction?.confirm?.typedField;
  const typedValue =
    typedField === undefined ? undefined : String(item[typedField.key]);

  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action) => (
        <Button
          key={action.key}
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={() => {
            if (!action.confirm) {
              runAction(action);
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
          onConfirm={() => runAction(selectedAction)}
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
  );
};

export { DataTableActions };
export type { DataTableAction };
