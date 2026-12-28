import { act, renderHook } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import type { CarouselApi } from "@/ui/components/ui/carousel";
import { useCarouselSelectedIndex } from "./useCarouselSelectedIndex";

const createFakeApi = (initialIndex: number) => {
  let index = initialIndex;
  const listeners = new Set<() => void>();
  const api = {
    selectedScrollSnap: () => index,
    on: (event: string, listener: () => void) => {
      if (event === "select") listeners.add(listener);
    },
    off: (event: string, listener: () => void) => {
      if (event === "select") listeners.delete(listener);
    },
  } as unknown as NonNullable<CarouselApi>;

  return {
    api,
    select: (nextIndex: number) => {
      index = nextIndex;
      listeners.forEach((listener) => listener());
    },
  };
};

describe("useCarouselSelectedIndex", () => {
  it("캐러셀이 준비되기 전에는 0이다", () => {
    const { result } = renderHook(() => useCarouselSelectedIndex(undefined));

    expect(result.current).toBe(0);
  });

  it("캐러셀이 준비되면 현재 위치를, 넘어가면 바뀐 위치를 돌려준다", () => {
    const { api, select } = createFakeApi(1);
    const { result } = renderHook(() => useCarouselSelectedIndex(api));

    expect(result.current).toBe(1);

    act(() => select(2));

    expect(result.current).toBe(2);
  });
});
