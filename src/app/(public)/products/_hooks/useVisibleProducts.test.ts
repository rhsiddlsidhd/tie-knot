import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import type { Product } from "@/domain/product";
import { initialFilterState } from "@/client/context/product-filter/reducer";
import { useVisibleProducts } from "./useVisibleProducts";

const data = [
  { title: "봄 초대장", price: 20000 },
  { title: "봄 카드", price: 5000 },
  { title: "겨울 카드", price: 1000 },
] as Product[];

it("초성에 맞는 상품만 가격순으로 보여준다", () => {
  const { result } = renderHook(() =>
    useVisibleProducts({
      state: { ...initialFilterState, keyword: "ㅂ", sortBy: "PRICE_LOW" },
      data,
    }),
  );
  expect(result.current.visibleProducts.map((item) => item.title)).toEqual([
    "봄 카드",
    "봄 초대장",
  ]);
});

it("검색어를 초기화하면 원래 목록 순서로 돌아온다", () => {
  const { result, rerender } = renderHook(
    (keyword: string) =>
      useVisibleProducts({
        state: { ...initialFilterState, keyword },
        data,
      }),
    { initialProps: "여름" },
  );
  expect(result.current.visibleProducts).toEqual([]);
  rerender("");
  expect(result.current.visibleProducts.map((item) => item.title)).toEqual([
    "봄 초대장",
    "봄 카드",
    "겨울 카드",
  ]);
});
