import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useSearchInput } from "./useSearchInput";

describe("useSearchInput", () => {
  it("확정할 때만 검색하며 공백을 무시하고 중복 검색을 막는다", () => {
    const onSearch = vi.fn();
    const { result } = renderHook(() =>
      useSearchInput({ query: "", onSearch }),
    );

    act(() => result.current.setInputValue(" 카드 "));
    expect(onSearch).not.toHaveBeenCalled();
    expect(result.current.inputValue).toBe(" 카드 ");
    act(() => result.current.submitSearch(result.current.inputValue));
    act(() => result.current.submitSearch("카드"));
    expect(onSearch).toHaveBeenCalledExactlyOnceWith("카드");
  });

  it("외부 검색어가 입력값을 덮어쓸 때만 onInputReset을 호출한다", () => {
    const onSearch = vi.fn();
    const onInputReset = vi.fn();
    const { result, rerender } = renderHook(
      ({ query }) => useSearchInput({ query, onSearch, onInputReset }),
      { initialProps: { query: "이전 검색" } },
    );

    act(() => result.current.setInputValue("카드"));
    act(() => result.current.submitSearch("카드"));
    act(() => result.current.setInputValue("카드 청첩장"));
    rerender({ query: "카드" });

    expect(result.current.inputValue).toBe("카드 청첩장");
    expect(onInputReset).not.toHaveBeenCalled();

    rerender({ query: "이전 검색" });

    expect(result.current.inputValue).toBe("이전 검색");
    expect(onInputReset).toHaveBeenCalledOnce();
    expect(onSearch).toHaveBeenCalledExactlyOnceWith("카드");
  });
});
