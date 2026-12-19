"use client";
import { Input } from "@/ui/components/ui/input";
import type { SelectOption } from "@/ui/components/atoms/BaseSelect";
import { BaseSelect } from "@/ui/components/atoms/BaseSelect";
import { FieldFrame } from "@/ui/components/molecules/FieldFrame";
import { useState } from "react";

interface BankAccountInfo {
  bankName: string;
  accountNumber: string;
}

interface BankFieldProps {
  id: string;
  label?: string;
  // 저장된 계좌 정보가 없는 폼은 두 초기값에 undefined를 전달한다.
  defaultBankName?: string | undefined;
  defaultAccountNumber?: string | undefined;
  error?: string;
  required?: boolean;
  options?: SelectOption[];
}

/**
 * 은행 선택과 계좌번호 입력을 하나로 묶은 도메인 전용 필드
 */
const BankField = ({
  id,
  label = "계좌번호",
  defaultBankName = "",
  defaultAccountNumber = "",
  error,
  required,
  options = [],
}: BankFieldProps) => {
  const [info, setInfo] = useState<BankAccountInfo>({
    bankName: defaultBankName,
    accountNumber: defaultAccountNumber,
  });
  const [prevDefaultBankName, setPrevDefaultBankName] =
    useState(defaultBankName);
  const [prevDefaultAccountNumber, setPrevDefaultAccountNumber] =
    useState(defaultAccountNumber);

  // defaultValue 변경 시 state 업데이트 (부모 폼에서 데이터 초기화 시 필요)
  if (
    defaultBankName !== prevDefaultBankName ||
    defaultAccountNumber !== prevDefaultAccountNumber
  ) {
    setPrevDefaultBankName(defaultBankName);
    setPrevDefaultAccountNumber(defaultAccountNumber);
    setInfo({
      bankName: defaultBankName,
      accountNumber: defaultAccountNumber,
    });
  }

  return (
    <FieldFrame id={id} label={label} error={error}>
      <div className="grid grid-cols-[120px_1fr] gap-2 max-sm:grid-cols-1">
        <BaseSelect
          name={`${id}_bank_name`}
          value={info.bankName}
          onValueChange={(value) =>
            setInfo((prev) => ({
              ...prev,
              bankName: value,
            }))
          }
          placeholder="은행 선택"
          options={options}
          {...(required !== undefined ? { required } : {})}
          aria-invalid={!!error}
        />
        <Input
          placeholder="계좌번호"
          name={`${id}_account_number`}
          onChange={(e) =>
            setInfo((prev) => ({
              ...prev,
              accountNumber: e.target.value,
            }))
          }
          value={info.accountNumber}
          required={required}
          aria-invalid={!!error}
        />
      </div>
    </FieldFrame>
  );
};

export { BankField };
