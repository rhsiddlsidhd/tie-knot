import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { ProductFilterProvider } from "./ProductFilterProvider";
import { useProductFilter } from "./useProductFilter";
import { initialFilterState } from "./reducer";

it("전달한 검색어로 필터를 초기화한다", () => {
  const { result } = renderHook(useProductFilter, {
    wrapper: ({ children }) => (
      <ProductFilterProvider
        initialValue={{ ...initialFilterState, keyword: "여름" }}
      >
        {children}
      </ProductFilterProvider>
    ),
  });
  expect(result.current[0].keyword).toBe("여름");
});
