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

it.each([
  { price: "UNDER-10k", expected: [0, 9999] },
  { price: "10k-30k", expected: [10000, 29999] },
  { price: "30k-50k", expected: [30000, 49999] },
  { price: "OVER-50k", expected: [50000] },
] as const)(
  "가격대 $price를 고르면 그 범위의 상품만 보여준다",
  ({ price, expected }) => {
    const pricedProducts = [0, 9999, 10000, 29999, 30000, 49999, 50000].map(
      (value) => ({
        title: `${value}원 상품`,
        price: value,
      }),
    ) as Product[];
    const { result } = renderHook(() =>
      useVisibleProducts({
        state: { ...initialFilterState, price },
        data: pricedProducts,
      }),
    );
    expect(result.current.visibleProducts.map((item) => item.price)).toEqual(
      expected,
    );
  },
);
