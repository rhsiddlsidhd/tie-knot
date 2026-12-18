"use client";

import { Input } from "@/ui/components/ui/input";
import { FieldFrame } from "@/ui/components/molecules/FieldFrame";
import { InputField } from "@/ui/components/molecules/InputField";
import { useState } from "react";

interface AddressFieldProps {
  address: string;
  onSearch: () => void;
  name: string;
  label?: string;
  error?: string;
  addressDetailError?: string;
  required?: boolean;
  defaultValue?: string;
  addressDetailDefaultValue?: string;
}

const AddressField = ({
  address,
  onSearch,
  name,
  label = "주소",
  error,
  addressDetailError,
  required = false,
  defaultValue = "",
  addressDetailDefaultValue = "",
}: AddressFieldProps) => {
  const [displayedAddress, setDisplayedAddress] = useState(
    address || defaultValue,
  );
  const [prevAddress, setPrevAddress] = useState(address);
  const [prevDefaultValue, setPrevDefaultValue] = useState(defaultValue);

  if (address !== prevAddress) {
    setPrevAddress(address);
    if (address) {
      setDisplayedAddress(address);
    }
  }

  if (defaultValue !== prevDefaultValue) {
    setPrevDefaultValue(defaultValue);
    setDisplayedAddress(defaultValue);
  }

  const fieldId = `${name}_address`;

  return (
    <FieldFrame id={fieldId} label={label} error={error}>
      <Input
        id={fieldId}
        name={fieldId}
        value={displayedAddress}
        placeholder={`${label}를 검색하세요`}
        required={required}
        readOnly
        onClick={onSearch}
        aria-invalid={!!error}
      />

      <InputField
        id={`${name}AddressDetail`}
        name={`${name}_address_detail`}
        label="상세 주소"
        type="text"
        placeholder="예: 3층 그랜드볼룸"
        required={required}
        defaultValue={addressDetailDefaultValue}
        error={addressDetailError}
      />
    </FieldFrame>
  );
};

export { AddressField };
