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
  label,
  options = { trigger: "onChange" },
}: SearchInputBarProps) => {
  const inputId = useId();
  const { trigger } = options;
  const { schedule, cancel } = useDebounce(SEARCH_DEBOUNCE_MS);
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
        onChange={(event) => {
          const nextValue = event.currentTarget.value;
          setInputValue(nextValue);
          if (trigger === "onChange") {
            schedule(() => submitSearch(nextValue));
          }
        }}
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
