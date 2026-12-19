import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useIntervalIndex } from "./useIntervalIndex";

afterEach(() => {
  vi.useRealTimers();
});

it("일시정지 동안 인덱스를 유지하고 재개하면 마지막 항목에서 처음으로 돌아간다", () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(
    (isPaused) => useIntervalIndex({ length: 2, interval: 100, isPaused }),
    { initialProps: false },
  );
  act(() => {
    vi.advanceTimersByTime(100);
  });
  expect(result.current.currentIndex).toBe(1);
  rerender(true);
  act(() => {
    vi.advanceTimersByTime(100);
  });
  expect(result.current.currentIndex).toBe(1);
  rerender(false);
  act(() => {
    vi.advanceTimersByTime(100);
  });
  expect(result.current.currentIndex).toBe(0);
});
