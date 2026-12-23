"use client";

import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import type { ApiResponse } from "@/domain/error";
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import { ConfirmDialog } from "@/ui/components/molecules/ConfirmDialog";
import { Button } from "@/ui/components/ui/button";
import { Input } from "@/ui/components/ui/input";

type StringField<T> = {
  [K in keyof T]-?: T[K] extends string ? K : never;
}[keyof T] &
  string;

interface DataTableActionCommand<T> {
  kind: "action";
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

interface DataTableLinkCommand {
  kind: "link";
  key: string;
  label: string;
  /** `{id}`는 인코딩한 행 식별자로 바뀐다. */
  href: string;
}

interface DataTableOpenCommand<T> {
  kind: "open";
  key: string;
  label: string;
  /** 대화상자 등 행 밖의 화면을 연다. 목록 갱신은 연 쪽이 맡는다. */
  onOpen: (item: T) => void;
}

type DataTableCommand<T> =
  | DataTableActionCommand<T>
  | DataTableLinkCommand
  | DataTableOpenCommand<T>;

interface DataTableActionsConfig<T> {
  label?: string;
  commands: readonly DataTableCommand<T>[];
}

const DataTableActions = <T,>({
  id,
  item,
  commands,
  onChanged,
}: {
  id: string;
  item: T;
  commands: readonly DataTableCommand<T>[];
  onChanged: () => void;
}) => {
  const inputId = useId();
  const [selectedCommand, setSelectedCommand] =
    useState<DataTableActionCommand<T> | null>(null);
  const [confirmationText, setConfirmationText] = useState("");
  const [isPending, startTransition] = useTransition();

  const runCommand = (command: DataTableActionCommand<T>) => {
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

  const typedField = selectedCommand?.confirm?.typedField;
  const typedValue =
    typedField === undefined ? undefined : String(item[typedField.key]);

  return (
    <div className="flex flex-wrap gap-2">
      {commands.map((command) =>
        command.kind === "link" ? (
          <LinkButton
            key={command.key}
            variant="outline"
            size="sm"
            href={command.href.replaceAll("{id}", encodeURIComponent(id))}
          >
            {command.label}
          </LinkButton>
        ) : command.kind === "open" ? (
          <Button
            key={command.key}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => command.onOpen(item)}
          >
            {command.label}
          </Button>
        ) : (
          <Button
            key={command.key}
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => {
              if (!command.confirm) {
                runCommand(command);
                return;
              }
              setConfirmationText("");
              setSelectedCommand(command);
            }}
          >
            {command.label}
          </Button>
        ),
      )}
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
          confirmDisabled={
            typedValue !== undefined && confirmationText !== typedValue
          }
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
export type {
  DataTableActionCommand,
  DataTableActionsConfig,
  DataTableCommand,
  DataTableLinkCommand,
  DataTableOpenCommand,
  StringField,
};
