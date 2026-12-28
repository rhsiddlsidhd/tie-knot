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
      {/* Radix의 숨은 select는 form.reset() 뒤 첫 항목으로 돌아가 화면과 다른 값을
          제출한다. name은 reset에 값이 바뀌지 않는 hidden input에 준다. */}
      <input type="hidden" name={name} value={info ?? ""} />
      <BaseSelect
        id={id}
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
