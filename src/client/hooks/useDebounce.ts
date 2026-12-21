"use client";

import { useCallback, useEffect, useRef } from "react";

const useDebounce = (delay: number) => {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancel = useCallback(() => {
    if (timerRef.current === null) return;

    clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  const schedule = useCallback(
    (callback: () => void) => {
      cancel();
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        callback();
      }, delay);
    },
    [cancel, delay],
  );

  useEffect(() => cancel, [cancel, delay]);

  return { schedule, cancel };
};

export { useDebounce };
