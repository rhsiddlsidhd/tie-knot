"use client";

import { useCallback, useEffect, useRef } from "react";

const useDebounce = (delay: number) => {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const callbackRef = useRef<(() => void) | null>(null);

  const cancel = useCallback(() => {
    if (timerRef.current === null) return;

    clearTimeout(timerRef.current);
    timerRef.current = null;
    callbackRef.current = null;
  }, []);

  /** 예약한 콜백이 있으면 기다리지 않고 바로 실행한다. */
  const flush = useCallback(() => {
    const callback = callbackRef.current;
    cancel();
    callback?.();
  }, [cancel]);

  const schedule = useCallback(
    (callback: () => void) => {
      cancel();
      callbackRef.current = callback;
      timerRef.current = setTimeout(flush, delay);
    },
    [cancel, delay, flush],
  );

  useEffect(() => cancel, [cancel, delay]);

  return { schedule, cancel, flush };
};

export { useDebounce };
