"use client";

import useSWRInfinite from "swr/infinite";
import { fetcher } from "@/client/fetcher";
import type { Product, PublicProductListPage } from "@/domain/product";
import {
  buildProductListUrl,
  type ProductListScope,
} from "../_utils/build-product-list-url";
import { useProductListQuery } from "./useProductListQuery";

/** 분류와 주소의 조건에 맞는 상품을 이어서 조회한다. */
const useProductList = (scope: ProductListScope) => {
  const { query } = useProductListQuery();

  const buildKey = (cursor?: string) =>
    buildProductListUrl({ ...scope, cursor, query });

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

  return {
    products: [...productsById.values()],
    hasMore: Boolean(data?.at(-1)?.nextCursor),
    isLoading: isValidating,
    hasError: Boolean(error) && !isValidating,
    loadMore: () => void setSize(size + 1),
    // 실패한 페이지부터 다시 조회한다.
    retry: () => void setSize(size),
  };
};

export { useProductList };
