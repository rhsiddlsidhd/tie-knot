import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useDebounce } from "./useDebounce";

afterEach(() => vi.useRealTimers());

describe("useDebounce", () => {
  it("마지막에 예약한 콜백만 지정된 시간 뒤 실행한다", () => {
    vi.useFakeTimers();
    const first = vi.fn();
    const last = vi.fn();
    const { result } = renderHook(() => useDebounce(100));

    act(() => result.current.schedule(first));
    act(() => vi.advanceTimersByTime(50));
    act(() => result.current.schedule(last));
    act(() => vi.advanceTimersByTime(99));
    expect(first).not.toHaveBeenCalled();
    expect(last).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));
    expect(last).toHaveBeenCalledOnce();
  });

  it("flush는 예약한 콜백을 바로 한 번 실행하고 예약이 없으면 아무것도 하지 않는다", () => {
    vi.useFakeTimers();
    const callback = vi.fn();
    const { result } = renderHook(() => useDebounce(100));

    act(() => result.current.flush());
    act(() => result.current.schedule(callback));
    act(() => result.current.flush());
    expect(callback).toHaveBeenCalledOnce();

    act(() => vi.advanceTimersByTime(100));
    act(() => result.current.flush());
    expect(callback).toHaveBeenCalledOnce();
  });

  it("취소한 예약은 flush해도 실행하지 않는다", () => {
    vi.useFakeTimers();
    const callback = vi.fn();
    const { result } = renderHook(() => useDebounce(100));

    act(() => result.current.schedule(callback));
    act(() => result.current.cancel());
    act(() => result.current.flush());

    expect(callback).not.toHaveBeenCalled();
  });

  it("취소하거나 언마운트하면 예약을 실행하지 않는다", () => {
    vi.useFakeTimers();
    const callback = vi.fn();
    const { result, unmount } = renderHook(() => useDebounce(100));

    act(() => result.current.schedule(callback));
    act(() => result.current.cancel());
    act(() => vi.advanceTimersByTime(100));
    expect(callback).not.toHaveBeenCalled();

    act(() => result.current.schedule(callback));
    unmount();
    act(() => vi.advanceTimersByTime(100));
    expect(callback).not.toHaveBeenCalled();
  });
});
