"use client";

import { useEffect, useId } from "react";
import { Input } from "@/ui/components/ui/input";
import { Label } from "@/ui/components/ui/label";
import { useDebounce } from "@/client/hooks/useDebounce";
import { useSearchInput } from "@/client/hooks/useSearchInput";

type SearchInputTrigger = "onChange" | "enter";

interface SearchInputBarProps {
  label: string;
  query: string;
  onSearch: (query: string) => void;
  placeholder?: string;
  maxLength?: number;
  autoFocus?: boolean;
  options?: {
    trigger: SearchInputTrigger;
  };
}

const SEARCH_DEBOUNCE_MS = 300;

const SearchInputBar = ({
  query,
  onSearch,
  placeholder,
  maxLength,
  autoFocus,
  label,
  options = { trigger: "onChange" },
}: SearchInputBarProps) => {
  const inputId = useId();
  const { trigger } = options;
  const { schedule, cancel, flush } = useDebounce(SEARCH_DEBOUNCE_MS);
  const { inputValue, setInputValue, submitSearch } = useSearchInput({
    query,
    onSearch,
    onInputReset: cancel,
  });

  useEffect(() => {
    if (trigger === "enter") cancel();
  }, [cancel, trigger]);

  return (
    <div className="space-y-2">
      <Label htmlFor={inputId}>{label}</Label>
      <Input
        id={inputId}
        type="search"
        value={inputValue}
        placeholder={placeholder}
        maxLength={maxLength}
        autoFocus={autoFocus}
        onChange={(event) => {
          const nextValue = event.currentTarget.value;
          setInputValue(nextValue);
          if (trigger === "onChange") {
            schedule(() => submitSearch(nextValue));
          }
        }}
        // 입력 직후 링크를 눌러 이동해도 검색어가 먼저 반영되게 한다.
        onBlur={flush}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;

          event.preventDefault();
          if (trigger === "enter") {
            submitSearch(event.currentTarget.value);
          }
        }}
      />
    </div>
  );
};

export { SearchInputBar };
export type { SearchInputBarProps };
