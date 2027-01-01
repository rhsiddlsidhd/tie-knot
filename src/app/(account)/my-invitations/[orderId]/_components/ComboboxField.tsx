"use client";

import { AutoCompleteList } from "@/ui/components/atoms/AutoCompleteList";
import { FieldFrame } from "@/ui/components/molecules/FieldFrame";
import { Command, CommandInput } from "@/ui/components/ui/command";
import type { ReactNode } from "react";
import type { FieldBase } from "@/domain/field";
import { useMemo, useState } from "react";

interface ComboboxOption {
  value: string;
  label: string;
}

type ComboboxFieldProps = FieldBase & {
  children: ReactNode;
  placeholder: string;
  options: ComboboxOption[];
  error?: string;
  required?: boolean;
};

/**
 * 타이핑으로 후보를 좁히되, 목록에서 직접 선택해야만 값이 확정되는 필드 —
 * 자유 텍스트 그대로 제출되지 않는다(선택 전까진 hidden input이 비어있음).
 */
const ComboboxField = ({
  id,
  name,
  children,
  placeholder,
  defaultValue,
  options,
  error,
  required = false,
}: ComboboxFieldProps) => {
  const defaultLabel =
    options.find((o) => o.value === defaultValue)?.label ?? "";
  // undefined는 입력 전 상태다. 이때는 표시값과 제출 값 모두 현재 defaultValue를 따른다.
  const [inputValue, setInputValue] = useState<string>();
  const displayValue = inputValue ?? defaultLabel;
  const [selectedValue, setSelectedValue] = useState<string>();
  const submittedValue =
    inputValue === undefined ? defaultValue : selectedValue;
  const [isOpen, setIsOpen] = useState(false);

  const suggestions = useMemo(() => {
    if (!displayValue) return [];
    return options
      .filter((option) => option.label.includes(displayValue))
      .slice(0, 8);
  }, [displayValue, options]);

  const handleSelect = (label: string) => {
    const matched = options.find((option) => option.label === label);
    if (!matched) return;

    setSelectedValue(matched.value);
    setInputValue(matched.label);
    setIsOpen(false);
  };

  return (
    <FieldFrame id={id} label={children} error={error}>
      <input
        type="hidden"
        name={name}
        value={submittedValue ?? ""}
        required={required}
      />
      <Command
        shouldFilter={false}
        className="relative overflow-visible rounded-md border"
      >
        <CommandInput
          id={id}
          value={displayValue}
          placeholder={placeholder}
          onValueChange={(value) => {
            setInputValue(value);
            setSelectedValue(undefined);
            setIsOpen(true);
          }}
        />
        <AutoCompleteList
          suggestions={suggestions.map((option) => option.label)}
          isOpen={isOpen}
          onSelect={handleSelect}
        />
      </Command>
    </FieldFrame>
  );
};

export { ComboboxField };
