"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface UseSearchInputOptions {
  query: string;
  onSearch: (query: string) => void;
  onInputReset?: () => void;
}

const useSearchInput = ({
  query,
  onSearch,
  onInputReset,
}: UseSearchInputOptions) => {
  const [inputValue, setInputValue] = useState(query);
  const lastSearchValue = useRef(query);
  const callbacksRef = useRef({ onSearch, onInputReset });

  // onSearch는 URL이 바뀔 때마다 새 함수로 올 수 있다 — effect 의존성에 두면
  // debounce가 아직 들고 있는 이전 값으로 검색이 다시 실행된다.
  useEffect(() => {
    callbacksRef.current = { onSearch, onInputReset };
  }, [onInputReset, onSearch]);

  const submitSearch = useCallback((input: string) => {
    const nextValue = input.trim();
    if (nextValue === lastSearchValue.current) return;

    lastSearchValue.current = nextValue;
    callbacksRef.current.onSearch(nextValue);
  }, []);

  useEffect(() => {
    if (query === lastSearchValue.current) return;

    lastSearchValue.current = query;
    setInputValue(query);
    callbacksRef.current.onInputReset?.();
  }, [query]);

  return { inputValue, setInputValue, submitSearch };
};

export { useSearchInput };
