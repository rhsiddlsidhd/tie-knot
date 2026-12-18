import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { ProductFilterProvider } from "./ProductFilterProvider";
import { useProductFilter } from "./useProductFilter";
import { initialFilterState } from "./reducer";

it("검색어를 바꾸면 갱신된 필터를 반환한다", () => {
  const { result } = renderHook(useProductFilter, {
    wrapper: ({ children }) => (
      <ProductFilterProvider initialValue={initialFilterState}>
        {children}
      </ProductFilterProvider>
    ),
  });
  act(() => result.current[1]({ type: "CHANGE_KEYWORD", payload: "겨울" }));
  expect(result.current[0].keyword).toBe("겨울");
});
