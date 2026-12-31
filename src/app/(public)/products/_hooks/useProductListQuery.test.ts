import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", async () => ({
  useSearchParams: (await import("@test/support/setup/use-url-search-params"))
    .useUrlSearchParams,
}));

import { useProductListQuery } from "./useProductListQuery";

const openUrl = (url: string) => window.history.replaceState(null, "", url);
const currentUrl = () => window.location.pathname + window.location.search;

describe("useProductListQuery", () => {
  beforeEach(() => openUrl("/products"));

  it("조건이 없으면 기본값을 준다", () => {
    const { result } = renderHook(() => useProductListQuery());

    expect(result.current).toMatchObject({
      query: { q: "", sort: "RECOMMENDED", price: "ALL" },
      isFiltered: false,
    });
  });

  it("주소의 조건을 읽는다", () => {
    openUrl(`/products?q=${encodeURIComponent(" 캔들 ")}&sort=PRICE_LOW`);
    const { result } = renderHook(() => useProductListQuery());

    expect(result.current).toMatchObject({
      query: { q: "캔들", sort: "PRICE_LOW", price: "ALL" },
      isFiltered: true,
    });
  });

  it.each([
    { search: "sort=POPULAR", isFiltered: false },
    { search: "q=a", isFiltered: true },
    { search: "price=10k-30k", isFiltered: true },
  ])(
    "$search 조건이면 isFiltered는 $isFiltered 다",
    ({ search, isFiltered }) => {
      openUrl(`/products?${search}`);
      const { result } = renderHook(() => useProductListQuery());

      expect(result.current.isFiltered).toBe(isFiltered);
    },
  );

  it("주소의 잘못된 값은 기본값으로 다룬다", () => {
    openUrl(`/products?q=${"a".repeat(101)}&sort=ALL&price=FREE`);
    const { result } = renderHook(() => useProductListQuery());

    expect(result.current).toMatchObject({
      query: { q: "", sort: "RECOMMENDED", price: "ALL" },
      isFiltered: false,
    });
  });

  it("바꾼 조건만 주소에 쓰고 subCategory는 남긴다", () => {
    openUrl("/products/favor?subCategory=candle");
    const { result } = renderHook(() => useProductListQuery());

    act(() => result.current.setQuery({ sort: "POPULAR" }));
    act(() => result.current.setQuery({ price: "30k-50k" }));

    expect(currentUrl()).toBe(
      "/products/favor?subCategory=candle&sort=POPULAR&price=30k-50k",
    );
    expect(result.current).toMatchObject({
      query: { sort: "POPULAR", price: "30k-50k" },
    });
  });

  it("기본값으로 되돌린 조건은 주소에서 지운다", () => {
    openUrl("/products?q=a&sort=POPULAR&price=10k-30k");
    const { result } = renderHook(() => useProductListQuery());

    act(() =>
      result.current.setQuery({ q: "", sort: "RECOMMENDED", price: "ALL" }),
    );

    expect(currentUrl()).toBe("/products");
  });

  it("초기화하면 세 조건만 지운다", () => {
    openUrl(
      "/products/favor?subCategory=candle&q=a&sort=POPULAR&price=10k-30k",
    );
    const { result } = renderHook(() => useProductListQuery());

    act(() => result.current.resetQuery());

    expect(currentUrl()).toBe("/products/favor?subCategory=candle");
    expect(result.current.isFiltered).toBe(false);
  });
});
