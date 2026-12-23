"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import type { ApiResponse } from "@/domain/error";
import { ConfirmDialog } from "@/ui/components/molecules/ConfirmDialog";
import { Button } from "@/ui/components/ui/button";

interface RowActionCommand<T> {
  key: string;
  label: string;
  confirm?: {
    title: string;
    description: string;
    fields?: readonly { key: Extract<keyof T, string>; label: string }[];
  };
  action: (id: string) => Promise<ApiResponse<{ message: string }>>;
}

type StringField<T> = {
  [K in keyof T]-?: T[K] extends string ? K : never;
}[keyof T] &
  string;

interface DataTableActionsConfig<T> {
  label?: string;
  idKey: StringField<T>;
  commands: readonly RowActionCommand<T>[];
}

const DataTableActions = <T,>({
  id,
  item,
  commands,
  onChanged,
}: {
  id: string;
  item: T;
  commands: readonly RowActionCommand<T>[];
  onChanged: () => void;
}) => {
  const [selectedCommand, setSelectedCommand] =
    useState<RowActionCommand<T> | null>(null);
  const [isPending, startTransition] = useTransition();

  const runCommand = (command: RowActionCommand<T>) => {
    startTransition(async () => {
      try {
        const result = await command.action(id);
        if (!result.success) {
          toast.error(result.error.message);
          return;
        }
        setSelectedCommand(null);
        toast.success(result.data.message);
        onChanged();
      } catch {
        toast.error("작업을 완료하지 못했습니다. 다시 시도해주세요.");
      }
    });
  };

  return (
    <div className="flex flex-wrap gap-2">
      {commands.map((command) => (
        <Button
          key={command.key}
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={() =>
            command.confirm ? setSelectedCommand(command) : runCommand(command)
          }
        >
          {command.label}
        </Button>
      ))}
      {selectedCommand?.confirm && (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) setSelectedCommand(null);
          }}
          title={selectedCommand.confirm.title}
          description={selectedCommand.confirm.description}
          confirmLabel={selectedCommand.label}
          pendingLabel="처리 중..."
          pending={isPending}
          onConfirm={() => runCommand(selectedCommand)}
        >
          {selectedCommand.confirm.fields?.length ? (
            <dl className="max-h-[45vh] space-y-3 overflow-y-auto text-sm">
              {selectedCommand.confirm.fields.map(({ key, label }) => (
                <div key={key}>
                  <dt className="font-medium">{label}</dt>
                  <dd className="break-words whitespace-pre-wrap">
                    {String(item[key] ?? "—")}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </ConfirmDialog>
      )}
    </div>
  );
};

export { DataTableActions };
export type { DataTableActionsConfig };
