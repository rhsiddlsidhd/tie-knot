"use client";

import { useMemo } from "react";

import type { Product } from "@/domain/product";
import type { ProductFilterState } from "@/client/context/product-filter/type";
import { PRODUCT_PRICE_RANGES } from "@/domain/product";
import { getChosung } from "@/lib/hangul";

const useVisibleProducts = ({
  state,
  data,
}: {
  state: ProductFilterState;
  data: Product[];
}) => {
  const keywordChosung = useMemo(
    () => getChosung(state.keyword),
    [state.keyword],
  );

  const visibleProducts = useMemo(() => {
    // 1. Filter
    // subCategory는 여기서 거르지 않는다 — 서버가 이미 subCategory 조건으로 조회해
    // 내려준 데이터라 클라이언트에서 다시 필터링하면 중복이다(ProductFilters.tsx 참고).
    const filtered = data.filter((item) => {
      // Keyword filter
      const keywordMatch = (() => {
        if (!state.keyword) return true;
        const nameChosung = getChosung(item.title);
        return (
          item.title.includes(state.keyword) ||
          nameChosung.includes(keywordChosung)
        );
      })();

      // Price filter
      const { min = 0, max = Infinity } = PRODUCT_PRICE_RANGES[state.price];
      const priceMatch = item.price >= min && item.price < max;

      return keywordMatch && priceMatch;
    });

    // 2. Sort
    const sorted = [...filtered].sort((a, b) => {
      switch (state.sortBy) {
        case "POPULAR":
          return b.likesCount - a.likesCount;
        case "RECOMMENDED":
          if (a.isFeatured !== b.isFeatured) {
            return b.isFeatured ? 1 : -1;
          }
          return b.priority - a.priority;
        case "PRICE_LOW":
          return a.price - b.price;
        case "PRICE_HIGH":
          return b.price - a.price;
        case "LATEST":
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        default:
          return 0;
      }
    });

    return sorted;
  }, [state.keyword, state.price, state.sortBy, keywordChosung, data]);

  return { visibleProducts };
};

export { useVisibleProducts };
