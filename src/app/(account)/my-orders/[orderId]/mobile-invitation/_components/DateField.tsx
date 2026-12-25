"use client";

import { useState } from "react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import { Button } from "@/ui/components/ui/button";
import { Calendar } from "@/ui/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/ui/components/ui/popover";
import { Input } from "@/ui/components/ui/input";

import { FieldFrame } from "@/ui/components/molecules/FieldFrame";
import type { ReactNode } from "react";
import type { FieldBase } from "@/domain/field";
import { cn } from "@/lib/cn";

interface DateFieldProps extends Omit<FieldBase, "defaultValue"> {
  children: ReactNode;
  defaultValue?: Date;
  placeholder?: string;
  required?: boolean;
}

const DateField = ({
  id,
  name,
  children,
  defaultValue,
  required = false,
  placeholder = "날짜를 선택하세요",
}: DateFieldProps) => {
  const [date, setDate] = useState<Date | undefined>(defaultValue);
  const [prevDefaultTime, setPrevDefaultTime] = useState(
    defaultValue?.getTime(),
  );

  // defaultValue의 시각이 바뀌면 state 업데이트 (data 로딩 후 반영)
  // Object.is는 NaN끼리 같다고 보므로 Invalid Date에서도 반복되지 않는다.
  if (!Object.is(defaultValue?.getTime(), prevDefaultTime)) {
    setPrevDefaultTime(defaultValue?.getTime());
    setDate(defaultValue);
  }

  return (
    <FieldFrame id={id} label={children}>
      {/* 폼 제출을 위한 hidden input */}
      <Input
        type="hidden"
        name={name}
        value={date ? format(date, "yyyy-MM-dd") : ""}
        required={required}
      />

      <Popover>
        <PopoverTrigger asChild>
          <Button
            id={id}
            variant="outline"
            className={cn(
              "w-full justify-start text-left font-normal",
              !date && "text-muted-foreground",
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {date ? format(date, "PPP", { locale: ko }) : placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            {...(date !== undefined ? { defaultMonth: date } : {})}
            selected={date}
            onSelect={(newDate) => {
              if (newDate) setDate(newDate);
            }}
            autoFocus
          />
        </PopoverContent>
      </Popover>
    </FieldFrame>
  );
};

export { DateField };
