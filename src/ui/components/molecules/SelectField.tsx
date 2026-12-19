"use client";

import type { SelectOption } from "@/ui/components/atoms/BaseSelect";
import { BaseSelect } from "@/ui/components/atoms/BaseSelect";
import { FieldFrame } from "@/ui/components/molecules/FieldFrame";
import { useState } from "react";
import type { ReactNode } from "react";
import type { FieldBase } from "@/domain/field";

type SelectFieldProps = FieldBase & {
  children: ReactNode;
  placeholder: string;
  data: SelectOption[];
  onValueChange?: (value: string) => void;
  // 폼에서 해당 필드의 검증 오류가 없으면 undefined를 전달한다.
  error?: string | undefined;
  required?: boolean; // 필수 여부 타입 추가
};

const SelectField = ({
  id,
  name,
  children,
  placeholder,
  defaultValue,
  data,
  error,
  required = false, // 기본값 false 설정
  onValueChange,
}: SelectFieldProps) => {
  const [info, setInfo] = useState<string | undefined>(defaultValue);
  const [prevDefaultValue, setPrevDefaultValue] = useState(defaultValue);

  if (defaultValue !== prevDefaultValue) {
    setPrevDefaultValue(defaultValue);
    setInfo(defaultValue);
  }

  const handleChange = (value: string) => {
    setInfo(value);
    onValueChange?.(value);
  };

  return (
    <FieldFrame id={id} label={children} error={error}>
      <BaseSelect
        id={id}
        name={name}
        value={info ?? ""}
        onValueChange={handleChange}
        placeholder={placeholder}
        options={data}
        required={required}
        aria-invalid={!!error}
      />
    </FieldFrame>
  );
};

export { SelectField };
