"use client";

import useSWR from "swr";
import { fetcher } from "@/ui/fetcher";
import type { Product } from "@/core/domain/product";
import type { ErrorPayload } from "@/core/domain/error";

// 검색 결과를 타입 단언 없이 ProductGrid의 Product[] prop으로 전달한다.
const useProductSearch = (query: string) => {
  const trimmed = query.trim();
  const key = trimmed
    ? `/api/products/search?q=${encodeURIComponent(trimmed)}`
    : null;

  const { data, error, isLoading, isValidating } = useSWR<
    Product[],
    ErrorPayload
  >(key, fetcher, {
    keepPreviousData: true,
    revalidateOnFocus: false,
  });

  return {
    products: data,
    error,
    isLoading,
    isValidating,
    isIdle: key === null,
  };
};

export { useProductSearch };
