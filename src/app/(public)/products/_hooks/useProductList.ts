"use client";

import { useEffect, useRef } from "react";
import useSWRInfinite from "swr/infinite";
import { fetcher } from "@/client/fetcher";
import type { Product, PublicProductListPage } from "@/domain/product";
import {
  buildProductListUrl,
  type ProductListScope,
} from "../_utils/build-product-list-url";
import type { ProductListUrlQuery } from "../_utils/product-list-query";

/**
 * 분류와 조건에 맞는 상품을 이어서 조회한다. query가 null이면 요청하지 않는다.
 * 더보기는 버튼이 아니라 목록 하단 sentinel의 IntersectionObserver로
 * 트리거한다(LiveGuestbookSection.tsx 패턴).
 */
const useProductList = (
  scope: ProductListScope,
  query: ProductListUrlQuery | null,
) => {
  const buildKey = (cursor?: string) =>
    query && buildProductListUrl({ ...scope, cursor, query });

  const { data, error, size, setSize, isValidating } =
    useSWRInfinite<PublicProductListPage>(
      (pageIndex, previousPage: PublicProductListPage | null) => {
        if (pageIndex === 0) return buildKey();
        return previousPage?.nextCursor
          ? buildKey(previousPage.nextCursor)
          : null;
      },
      fetcher,
      {
        revalidateIfStale: false,
        revalidateFirstPage: false,
        // 실패는 다시 시도 버튼으로 처리한다.
        shouldRetryOnError: false,
      },
    );

  // 이어 읽는 사이 순서가 바뀌면 같은 상품이 두 페이지에 나올 수 있다.
  const productsById = new Map<string, Product>();
  for (const product of data?.flatMap((page) => page.items) ?? []) {
    if (!productsById.has(product.id)) productsById.set(product.id, product);
  }

  const hasMore = Boolean(data?.at(-1)?.nextCursor);
  const hasError = Boolean(error) && !isValidating;
  const canLoadMore = hasMore && !isValidating && !hasError;
  const loadMore = () => void setSize(size + 1);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef(loadMore);
  useEffect(() => {
    loadMoreRef.current = loadMore;
  });

  useEffect(() => {
    const el = sentinelRef.current;
    if (!canLoadMore || !el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) loadMoreRef.current();
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [canLoadMore]);

  return {
    products: [...productsById.values()],
    hasMore,
    isLoading: isValidating,
    hasError,
    sentinelRef,
    loadMore,
    // 실패한 페이지부터 다시 조회한다.
    retry: () => void setSize(size),
  };
};

export { useProductList };
